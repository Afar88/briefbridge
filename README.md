# How to test in 2 minutes

1. Open **BriefBridge**: https://briefbridge-bpxd.onrender.com
2. Fill the brief builder (or use **Load a sample**) and press **Save brief**.
3. In **Saved briefs**, press **Share**, copy the read-only link, then open it in a signed-out/private window.
4. Open **QuoteScout**: https://briefbridge-quotescout.onrender.com
5. Paste the share link, tick the consent box, and press **Get estimate**. The result must show a price range, timeline estimate and skills needed, all clearly labelled as a rough non-binding estimate.
6. Open **Proof**: https://briefbridge-bpxd.onrender.com/proof and confirm **Real use** and **Team tests** are separate sections. Real visitor saves count anonymously by default; brief text only appears when the visitor explicitly opts in.
7. Optional AI agent test: open **AI model settings** on BriefBridge, ShopStart or QuoteScout, paste your own Otari-compatible key, and run the assistant. The key stays in your browser.

# BriefBridge

BriefBridge turns rough project requests into clear, reviewable briefs. It is an open agentic website using the browser-side Open Agentic Web runtime and Mozilla Otari-compatible bring-your-own-key model routing.

**Architecture:** BriefBridge, ShopStart and QuoteScout talk through each site's public `agent-manifest.json`, network JSON and `links.json`/network URLs; no partner needs a server-side API key.

Live sites:

- BriefBridge: https://briefbridge-bpxd.onrender.com
- ShopStart: https://shopstart-c1sc.onrender.com
- QuoteScout: https://briefbridge-quotescout.onrender.com
- Public proof: https://briefbridge-bpxd.onrender.com/proof
- Demo video with entrant voiceover: https://youtu.be/ZLPqPIKuycQ

## What it does

- Guides a visitor from rough notes to a structured project brief.
- Saves briefs in the visitor's browser library.
- Creates read-only share links with random unguessable IDs.
- Lets the owner switch a share link off from the same browser that created it.
- Exports Markdown/JSON and imports validated JSON briefs.
- Publishes a callable `briefbridge_network` for partner agents.
- QuoteScout discovers BriefBridge through BriefBridge's public manifest and network JSON, then returns clearly labelled rough estimates.
- `/proof` separates real use from team tests.

## Share links

Every saved brief has a **Share** button. Sharing copies only that brief into the proof service and returns a random read-only `/share/<id>` link. The owner token stays in the browser that created the link and is required to switch it off. A shared page shows only the brief the owner chose to share; it is read-only and does not expose the owner token.

## Public proof page

`/proof` has two deliberately separate sections:

1. **Real use** counts only non-test visitor activity: briefs made, shared, and sent to partner agents. Every real visitor save is counted anonymously by default; no brief text, name or contact details are shown for that count. Individual briefs appear only when the visitor ticks **Show this brief on the public proof page**. That opt-in is off by default, and the builder links directly to **See public proof**. Briefs created through ShopStart also count anonymously under Real use, marked as coming from ShopStart. This section starts at zero and never uses seed, demo or team test data.
2. **Team tests** shows briefs created with the internal `team_test` testing flag. They carry a **Team test** badge and are counted separately, never added to Real use.

The proof service is a small free Render Node service using Postgres when `DATABASE_URL` is configured. It never stores AI keys. ShopStart-created drafts are registered with `source=shopstart` and a random handoff reference; if the visitor opens the handoff in BriefBridge and saves it there, the same reference deduplicates the proof count instead of counting the brief twice.

## Local checks

Requires Node.js 20+.

```sh
git clone https://github.com/Afar88/briefbridge.git
cd briefbridge
npm ci
npm --prefix api ci
npm --prefix partner-demo ci
npm --prefix partner-quote ci
npm run check
npm run serve
```

Open http://localhost:8080. For a local proof API, run:

```sh
npm --prefix api run start
```

Without `DATABASE_URL`, that API uses in-memory storage for local development only.

## Partner agents

- `partner-demo/` is ShopStart, a website-planning partner that calls BriefBridge as a peer.
- `partner-quote/` is QuoteScout. It discovers BriefBridge through `agent-manifest.json` and the public `briefbridge_network`, accepts a finished brief or share link with consent, and returns a rough estimate of price range, timeline and skills.

Both partners use the same browser-side BYOK/Otari-compatible setup as BriefBridge. No AI key is committed or sent to BriefBridge's web server.

## Render deployment

`render.yaml` describes the free services:

- `briefbridge` static site on `main` with auto-deploy.
- `briefbridge-proof-api` free Node web service on `main` with auto-deploy.
- `briefbridge-quotescout` free Node web service on `main` with auto-deploy.

No paid plan is required.
