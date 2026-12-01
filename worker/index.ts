interface Env {API_KEY:string;DEMO_TOKEN:string;API_BASE_URL:string;MODEL:string}
export default {async fetch(request:Request,env:Env):Promise<Response>{
 const url=new URL(request.url);
 if(url.pathname!='/api/chat'||request.method!=='POST')return new Response('Not found',{status:404});
 if(!env.DEMO_TOKEN||request.headers.get('Authorization')!=='Bearer '+env.DEMO_TOKEN)return new Response('Unauthorized',{status:401});
 if(!env.API_KEY||!env.API_BASE_URL||!env.MODEL)return new Response('Not configured',{status:503});
 let messages:unknown;try{const raw=await request.text();if(raw.length>100000)return new Response('Too large',{status:413});messages=JSON.parse(raw).messages;}catch{return new Response('Bad JSON',{status:400});}
 if(!Array.isArray(messages)||messages.length>100||!messages.length||!messages.every(m=>m&&['user','assistant'].includes(m.role)&&typeof m.content==='string'))return new Response('Invalid messages',{status:400});
 const upstream=await fetch(env.API_BASE_URL.replace(/\/$/,'')+'/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+env.API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:env.MODEL,messages:messages.map(m=>({role:m.role,content:m.content})),stream:true,max_tokens:2048}),signal:request.signal});
 if(!upstream.ok||!upstream.body)return new Response('Upstream failed',{status:502});
 const reader=upstream.body.getReader(),decoder=new TextDecoder(),encoder=new TextEncoder();
 let buffer='',finished=false;
 const stream=new ReadableStream<Uint8Array>({async pull(c){try{while(!finished){const {done,value}=await reader.read();buffer+=decoder.decode(value,{stream:!done});const lines=buffer.split('\n');buffer=lines.pop()||'';if(done&&buffer)lines.push(buffer);for(const line of lines){if(!line.startsWith('data:'))continue;const payload=line.slice(5).trim();if(payload==='[DONE]'){finished=true;break;}const data=JSON.parse(payload);const text=data.choices?.[0]?.delta?.content;if(typeof text==='string'&&text)c.enqueue(encoder.encode(JSON.stringify({type:'delta',text})+'\n'));}if(done||finished){finished=true;c.enqueue(encoder.encode('{"type":"done"}\n'));c.close();await reader.cancel();return;}if(lines.length)return;}}catch{c.error(new Error('Upstream stream interrupted'));await reader.cancel().catch(()=>{});}},cancel(){return reader.cancel();}});
 return new Response(stream,{headers:{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store'}});
}};