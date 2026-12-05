# ORION — Orbital Intelligence

A standalone, browser-based particle-orbital interface. No Python, Node.js, build step, or install is required.

## Run locally
Open [index.html](./index.html) in any modern browser.

## Publish with GitHub Pages
1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. The workflow at `.github/workflows/pages.yml` publishes the site on pushes to `main`.
4. The site URL will be https://zaynxnova.github.io/orion-ai/ once the first deployment succeeds.

## Current interface
- 1,500 animated particles forming a rotating sphere
- Multiple orbital rings, glow effects, and scan line
- Interactive IDLE, THINKING, RESPONDING, and RESET states
- Responsive layout for desktop and mobile

## Scope
This is the visual/interface layer only. AI chat/API integration and voice are not enabled yet. Keep private API keys out of browser-side code.