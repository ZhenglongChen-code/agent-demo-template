import React,{useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import './styles.css';
import {config} from './config';
import {demo,live} from './adapter';
import type {Session,Message,AgentEvent} from './types';
const fresh=():Session=>({id:crypto.randomUUID(),title:'New session',messages:[]});
function restore():Session[]{try{const s=JSON.parse(localStorage.getItem('agent-studio-sessions')||'[]');return Array.isArray(s)&&s.length?s:[fresh()];}catch{return [fresh()];}}
function App(){
 const [sessions,setSessions]=useState(restore),[active,setActive]=useState(sessions[0].id),[draft,setDraft]=useState(''),[mode,setMode]=useState<'demo'|'live'>('demo'),[token,setToken]=useState(''),[busy,setBusy]=useState(false),[dark,setDark]=useState(false),[notice,setNotice]=useState('');
 const controller=useRef<AbortController|null>(null),bottom=useRef<HTMLDivElement>(null);
 const session=sessions.find(s=>s.id===active)||sessions[0];
 useEffect(()=>{try{localStorage.setItem('agent-studio-sessions',JSON.stringify(sessions));}catch{}},[sessions]);
 useEffect(()=>{bottom.current?.scrollIntoView({block:'nearest'});},[session.messages]);
 function add(){if(busy)return;const s=fresh();setSessions(old=>[s,...old]);setActive(s.id);setDraft('');setNotice('');}
 function clear(){if(busy)return;const s=fresh();setSessions([s]);setActive(s.id);setDraft('');setNotice('');}
 async function send(value:string){
 const text=value.trim();if(!text||controller.current)return;if(mode==='live'&&!token){setNotice('Enter your demo access token first.');return;}
 const id=session.id,history:Message[]=[...session.messages,{role:'user',content:text}],result:Message={role:'assistant',content:'',events:[]};
 const ctl=new AbortController();controller.current=ctl;setBusy(true);setDraft('');setNotice('');
 const update=()=>setSessions(old=>old.map(s=>s.id===id?{...s,title:s.messages.length<=2?text.slice(0,40):s.title,messages:[...history,{...result,events:[...(result.events||[])]}]}:s));
 update();
 try{for await(const event of (mode==='demo'?demo:live)(history,ctl.signal,token)){if(event.type==='delta')result.content+=event.text;else if(event.type==='error')throw new Error(event.message);else if(event.type!=='done')result.events!.push(event);update();}}catch(e){if(!ctl.signal.aborted)setNotice(e instanceof Error?e.message:'Agent request failed');}finally{controller.current=null;setBusy(false);}
 }
 function events(items:AgentEvent[]){return items.map((e,i)=>e.type==='tool'?<details key={i}><summary>{e.name} · {e.status}</summary><pre>{e.detail||e.status}</pre></details>:e.type==='artifact'?<details key={i}><summary>Artifact · {e.title}</summary><pre>{e.content}</pre><button onClick={()=>{const url=URL.createObjectURL(new Blob([e.content],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='artifact.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Download</button></details>:null);}
 return <div className={'app '+(dark?'dark':'')}><a className="skip" href="#composer">Skip to composer</a><aside><div className="brand">✳ {config.title}</div><button className="new" disabled={busy} onClick={add}>＋ New session</button><p className="eyebrow">Recent sessions</p><nav aria-label="Sessions">{sessions.map(s=><button key={s.id} disabled={busy} className={s.id===active?'selected':''} onClick={()=>{setActive(s.id);setNotice('');}}>{s.title}</button>)}</nav><div className="settings"><label>Mode<select value={mode} disabled={busy} onChange={e=>setMode(e.target.value as 'demo'|'live')}><option value="demo">Demo (offline)</option><option value="live">Live agent</option></select></label>{mode==='live'&&<label>Access token<input type="password" value={token} onChange={e=>setToken(e.target.value)} autoComplete="off"/></label>}<button onClick={()=>setDark(!dark)}>{dark?'Light':'Dark'} appearance</button><button disabled={busy} onClick={()=>{if(confirm('Delete all local sessions?'))clear();}}>Clear local sessions</button></div></aside><main><header><strong>{config.agent}</strong><span className="status">{busy?'Working':mode==='demo'?'Demo mode':'Live mode'}</span></header><section className="conversation" aria-label="Conversation">{!session.messages.length?<div className="welcome"><div className="symbol">✳</div><h1>{config.headline}</h1><p>{config.subtitle}</p><div className="prompts">{config.prompts.map(p=><button key={p} onClick={()=>setDraft(p)}>{p}</button>)}</div></div>:<div className="thread">{session.messages.map((m,i)=><article key={i} className={m.role}><div className="speaker">{m.role==='user'?'You':config.agent}</div><Markdown remarkPlugins={[remarkGfm,remarkMath]} rehypePlugins={[rehypeKatex]}>{m.content}</Markdown>{events(m.events||[])}</article>)}<div ref={bottom}/></div>}</section><footer><form id="composer" onSubmit={e=>{e.preventDefault();void send(draft);}}><textarea aria-label="Message" placeholder="Ask anything, or start a task…" value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send(draft);}}}/><div className="controls"><span>{mode==='demo'?'Simulated agent':'Connected agent'}</span>{busy?<button type="button" className="primary" onClick={()=>controller.current?.abort()}>Stop</button>:<button className="primary" disabled={!draft.trim()}>Send ↑</button>}</div></form>{notice&&<p role="alert" className="error">{notice}</p>}<small>Built with Agent Studio · Sessions stored on this device</small></footer></main></div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
