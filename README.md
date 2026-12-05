# ORION — Orbital Intelligence

A browser-based personal assistant interface with a live particle-orb, automatic processing states, local utilities, chat history and a secure OmniRoute API bridge.

## Features
- 1,500 animated particles, orbital rings, scan effect and responsive UI
- Chat panel with automatic IDLE → THINKING → RESPONDING transitions
- Browser-local chat history and notes
- Local commands: `help`, `time`, `date`, `calc 12*(4+3)`, `note your text`, `notes`, `clear notes`, `status`
- Export chat as a text file
- Server-side OmniRoute proxy in `api/chat.js`; API key is never sent to browser JavaScript
- Voice remains disabled

## Hosting limitation
GitHub Pages only hosts static files and cannot execute `api/chat.js`. The visual UI and local commands work on GitHub Pages, but AI chat requires deploying this same repository to **Vercel** (or another Node serverless host that supports the `api/chat.js` function).

## Enable AI chat on Vercel
1. Import `zaynxnova/orion-ai` into a Vercel project and deploy.
2. In **Project → Settings → Environment Variables**, add:
   - `OMNIROUTE_BASE_URL` = the HTTPS base URL of your reachable OmniRoute server, without a trailing slash and without `/v1`
   - `OMNIROUTE_API_KEY` = the API key created in OmniRoute → Endpoints
   - `OMNIROUTE_MODEL` = `auto` (or a model ID returned by your OmniRoute server)
3. Redeploy after adding the variables.

The OmniRoute server must be reachable from Vercel over HTTPS. A local-only address such as `http://localhost:20128` will NOT work from Vercel. Do not expose an unauthenticated OmniRoute server to the public internet. Keep all API keys in server-side environment variables; never put them in `index.html`, commit history, or chat messages.

## GitHub Pages
The existing workflow continues publishing the static interface to https://zaynxnova.github.io/orion-ai/. On that host, use local commands and notes; for AI chat, open the Vercel deployment URL after completing the secure backend setup.
