import type {Adapter,AgentEvent} from './types';
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
export const demo:Adapter=async function*(messages,signal){
 yield {type:'tool',name:'Plan task (simulated)',status:'running'};
 await sleep(400); if(signal.aborted)return;
 yield {type:'tool',name:'Plan task (simulated)',status:'done',detail:'Demo plan prepared'};
 const text='**Demo mode** — no model or external tool is called.\n\nI received your request. A connected agent could plan the task, run tools, and stream its findings here.\n\n- Inspect tool events below.\n- Switch to Live to connect your backend.\n\nExample formula: $E=mc^2$.';
 for(const word of text.match(/\S+\s*|\s+/g)||[]){if(signal.aborted)return;yield {type:'delta',text:word};await sleep(30);}
 yield {type:'artifact',title:'Example output',content:JSON.stringify({mode:'demo',request:messages.at(-1)?.content},null,2)};
 yield {type:'done'};
};
export const live:Adapter=async function*(messages,signal,token){
 const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({messages:messages.map(({role,content})=>({role,content}))}),signal});
 if(!response.ok||!response.body)throw new Error('Request failed: '+response.status);
 const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
 try{while(true){const {value,done}=await reader.read();buffer+=decoder.decode(value,{stream:!done});const lines=buffer.split('\n');buffer=lines.pop()||'';for(const line of lines){if(line.trim())yield JSON.parse(line) as AgentEvent;}if(done){if(buffer.trim())yield JSON.parse(buffer) as AgentEvent;break;}}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
};
