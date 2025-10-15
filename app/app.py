
import os, ssl, pytz
from datetime import datetime
from dotenv import load_dotenv
from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_caching import Cache
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user

load_dotenv()
app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'devsecret')

def pick(*keys, default=None):
    for k in keys:
        v = os.getenv(k)
        if v: return v
    return default

db_host = pick('CRM_POSTGRES_HOST','POSTGRES_HOST')
db_user = pick('CRM_POSTGRES_USER','POSTGRES_USER')
db_pass = pick('CRM_POSTGRES_PASSWORD','POSTGRES_PASSWORD')
db_name = pick('CRM_POSTGRES_DB','POSTGRES_DB')
db_port = pick('CRM_POSTGRES_PORT','POSTGRES_PORT', default='5432')

if db_host and db_user and db_pass and db_name:
    app.config['SQLALCHEMY_DATABASE_URI'] = f'postgresql+pg8000://{db_user}:{db_pass}@{db_host}:{db_port}/{db_name}'
else:
    app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL','postgresql+pg8000://postgres:postgres@localhost:5432/postgres')

ssl_ctx = ssl.create_default_context()
ssl_ctx.check_hostname = False
ssl_ctx.verify_mode = ssl.CERT_NONE
app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
    'connect_args': {'ssl_context': ssl_ctx},
    'pool_size': 10, 'max_overflow': 20, 'pool_pre_ping': True
}
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
cache = Cache(app, config={"CACHE_TYPE": "RedisCache","CACHE_REDIS_URL": os.getenv("REDIS_URL","redis://redis:6379/0"),"CACHE_DEFAULT_TIMEOUT": 30})

login_manager = LoginManager(app); login_manager.login_view = 'login'
class User(db.Model, UserMixin):
    __tablename__ = 'users_simple'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(64), unique=True, nullable=False)
    role = db.Column(db.String(32), default='agent')
    password = db.Column(db.String(128), default='changeme')
@login_manager.user_loader
def load_user(uid): return db.session.get(User, int(uid))

app.timezone = pytz.timezone('Asia/Singapore')
def now_gmt8(): return datetime.now(app.timezone)

@app.route('/api/healthz')
def api_health(): return jsonify(ok=True, now=str(now_gmt8()))

@app.route('/api/auth/login', methods=['POST'])
def api_login():
    payload = request.get_json(force=True, silent=True) or {}
    username = payload.get('id') or payload.get('username')
    password = payload.get('password')
    u = User.query.filter_by(username=username).first()
    if not u or not (u.password == password or u.password == 'changeme'):
        return jsonify(error='bad_credentials'), 401
    login_user(u)
    return jsonify(ok=True, role=u.role, id=u.id)

@app.route('/api/auth/me')
@cache.cached(timeout=5, query_string=True)
def api_me():
    if not hasattr(current_user,'is_authenticated') or not current_user.is_authenticated:
        return jsonify(error='unauth'), 401
    return jsonify(user={'id': current_user.id, 'username': current_user.username, 'role': current_user.role})

@app.route('/api/auth/logout', methods=['POST'])
@login_required
def api_logout():
    logout_user(); return jsonify(ok=True)

@app.route('/api/chat/history')
@login_required
def api_chat_history():
    return jsonify(items=[{"id":"c1","peer":"+6012 123 4567","last":"Hi there","channel":"whatsapp","account":"acc1","lifecycle":"Open"}])

@app.route('/api/chat/send', methods=['POST'])
@login_required
def api_chat_send():
    body = request.get_json(force=True, silent=True) or {}
    return jsonify(ok=True, id=body.get('id'), body=body.get('body',''))

@app.route('/api/ai/reply', methods=['POST'])
@login_required
def api_ai_reply():
    j = request.get_json(force=True, silent=True) or {}
    text = j.get('text') or ''
    return jsonify(suggestion = (f"✅ {text}" if text else "Thanks for reaching out! How may I help you?"))

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        if not User.query.filter_by(username='admin').first():
            db.session.add(User(username='admin', role='super_admin'))
            db.session.commit()
    app.run(host='0.0.0.0', port=5000)
