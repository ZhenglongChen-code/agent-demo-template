# Agent Demo Template

A reusable, minimal Agent Studio interface for research demos. React + TypeScript + Vite, with a Cloudflare Worker adapter.

## Quick start
Node 20.19+ or 22.12+:
```sh
npm install
npm run dev
```
The default demo adapter runs locally without credentials. Switch to Live in the sidebar to use a deployed /api/chat endpoint.

## Deploy
```sh
npm run build
npx wrangler secret put API_KEY
npx wrangler deploy
```
Set API_BASE_URL and MODEL in wrangler.toml. Protect the deployment with Cloudflare Access **before enabling live mode for other users**; the sample Worker also requires DEMO_TOKEN (set with wrangler secret put DEMO_TOKEN). Enter that token in Live settings; never put provider keys in frontend code. The token is held only in memory. Add per-user rate limits and spending limits before public access. The sample endpoint is an OpenAI-compatible chat adapter, not a complete agent runtime.

## Integrate your agent
Implement the async generator in src/adapter.ts or replace the Worker backend. Events are text deltas, tool status/results, artifacts and completion, encoded as newline-delimited JSON. See src/types.ts. Send POST /api/chat with {messages:[{role,content}]} and an Authorization: Bearer token. AbortSignal cancels client consumption; upstream cancellation depends on your backend.
Customize title and starter prompts in src/config.ts. Demo tool events are simulated, not real tool calls.
Sessions are stored in browser localStorage; avoid sensitive data on shared devices. Live token is never persisted.
No deployment or live API test is included in this initial commit.
