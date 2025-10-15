'use client';
import { useEffect, useMemo, useState } from 'react';
type Thread = { id:string; peer:string; last:string; channel:string; account:string; lifecycle:string };
export default function ChatPage(){
  const [threads,setThreads]=useState<Thread[]>([]);
  const [query,setQuery]=useState('');
  const [selected,setSelected]=useState<Thread|null>(null);
  const [draft,setDraft]=useState('');
  useEffect(()=>{ fetch((process.env.NEXT_PUBLIC_API_BASE||'/api') + '/chat/history').then(r=>r.json()).then(d=>setThreads(d.items||[])); },[]);
  const filtered = useMemo(()=> threads.filter(t=> t.peer.includes(query)),[threads,query]);
  async function suggest(){
    const r = await fetch((process.env.NEXT_PUBLIC_API_BASE||'/api') + '/ai/reply',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ conversationId:selected?.id, text:draft })});
    const j = await r.json(); setDraft(j.suggestion||draft);
  }
  async function send(){
    if(!selected) return; const body = draft; setDraft('');
    await fetch((process.env.NEXT_PUBLIC_API_BASE||'/api') + '/chat/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ id:selected.id, body })});
  }
  return (<div style={{display:'grid',gridTemplateColumns:'320px 1fr', height:'100vh'}}>
    <aside style={{borderRight:'1px solid #eee',padding:12}}>
      <input placeholder="Search…" value={query} onChange={e=>setQuery(e.target.value)} style={{width:'100%',border:'1px solid #ddd',borderRadius:8,padding:8,marginBottom:8}} />
      <div style={{overflow:'auto',height:'calc(100vh - 80px)'}}>
        {filtered.map(t=> (<button key={t.id} onClick={()=>setSelected(t)} style={{display:'block',width:'100%',textAlign:'left',padding:8, borderRadius:8, background: selected?.id===t.id?'#f3f4f6':'transparent'}}>
            <div style={{fontSize:14,fontWeight:600}}>{t.peer} · {t.channel}/{t.account}</div>
            <div style={{fontSize:12,color:'#6b7280'}}>{t.last}</div>
        </button>))}
      </div>
    </aside>
    <main style={{display:'flex',flexDirection:'column'}}>
      <div style={{flex:1,padding:16,overflow:'auto'}}>{selected? <div style={{fontSize:12,color:'#6b7280'}}>Thread #{selected.id} (Lifecycle: {selected.lifecycle})</div> : <div style={{padding:32,color:'#9ca3af'}}>Select a thread</div>}</div>
      <div style={{borderTop:'1px solid #eee',padding:12,display:'flex',gap:8}}>
        <textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Type a message…" style={{flex:1,border:'1px solid #ddd',borderRadius:8,padding:8}} />
        <button onClick={suggest} style={{border:'1px solid #ddd',borderRadius:8,padding:'0 12px'}}>AIA</button>
        <button onClick={send} style={{border:'1px solid #ddd',borderRadius:8,padding:'0 12px'}}>Send</button>
      </div>
    </main>
  </div>);
}
