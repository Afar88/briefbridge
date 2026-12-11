# QuoteScout

QuoteScout is a standalone BriefBridge partner agent. It turns a finished project brief into a clearly labelled rough estimate of:

- price range
- timeline estimate
- skills needed

The result is always marked as a rough, non-binding estimate — never a quote, contract or offer.

## Discovery

QuoteScout discovers BriefBridge by reading:

1. `https://briefbridge-bpxd.onrender.com/agent-manifest.json`
2. the `briefbridge_network` entry and its public network JSON
3. the public peer URL `https://briefbridge-bpxd.onrender.com/briefbridge_network`

It does not use a private server integration or hard-coded API shortcut.

## Run locally

From this folder:

```sh
npm ci
npm run check
npm start
```

Open `http://localhost:8082`.

## Visitor consent and keys

Visitors must tick consent before QuoteScout reads a pasted brief or share link. The optional agent uses the same browser-side bring-your-own-key Otari-compatible setup as BriefBridge; keys stay in the visitor's browser and are sent only to the visitor's chosen model router.

## Render

Deploy as a free Render Node web service with:

- root directory: `partner-quote`
- build command: `npm ci && npm run check`
- start command: `node server.mjs`
- branch: `main`
- auto-deploy: on
