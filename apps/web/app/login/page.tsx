'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage(){
  const [id,setId]=useState('admin');
  const [password,setPassword]=useState('changeme');
  const [loading,setLoading]=useState(false);
  const [err,setErr]=useState('');
  const r = useRouter();
  async function onSubmit(e:any){ e.preventDefault(); setLoading(true); setErr('');
    const res = await fetch((process.env.NEXT_PUBLIC_API_BASE||'/api') + '/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,password})});
    if(res.ok){ r.replace('/chat'); } else { setErr('Invalid'); }
    setLoading(false);
  }
  return (<div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'#f7f7f7'}}>
    <form onSubmit={onSubmit} style={{width:360,background:'#fff',padding:24,borderRadius:16,boxShadow:'0 8px 24px rgba(0,0,0,.06)'}}>
      <h1 style={{margin:'0 0 12px'}}>Login</h1>
      <label>Email or ID</label>
      <input value={id} onChange={e=>setId(e.target.value)} style={{width:'100%',padding:8,margin:'8px 0',border:'1px solid #ddd',borderRadius:8}} />
      <label>Password</label>
      <input type="password" value={password} onChange={e=>setPassword(e.target.value)} style={{width:'100%',padding:8,margin:'8px 0',border:'1px solid #ddd',borderRadius:8}} />
      {err && <p style={{color:'#d00',fontSize:12}}>{err}</p>}
      <button disabled={loading} style={{width:'100%',padding:10,borderRadius:10,border:'1px solid #ccc',background:'#fff'}}>{loading?'…':'Sign in'}</button>
      <p style={{color:'#888',fontSize:12,marginTop:8}}>默认页为登录，无品牌显示</p>
    </form></div>);
}
