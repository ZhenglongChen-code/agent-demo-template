export type Message = {role:'user'|'assistant'; content:string; events?:AgentEvent[]};
export type AgentEvent = {type:'delta';text:string}|{type:'tool';name:string;status:'running'|'done'|'error';detail?:string}|{type:'artifact';title:string;content:string}|{type:'done'}|{type:'error';message:string};
export type Session = {id:string; title:string; messages:Message[]};
export type Adapter = (messages:Message[], signal:AbortSignal, token:string)=>AsyncGenerator<AgentEvent>;
