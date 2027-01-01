<p align="center">
  <img src="chief-owl.png" width="128" alt="BriefBridge owl" />
</p>

<h1 align="center">BriefBridge</h1>

<p align="center"><strong>An open agentic website that turns a rough project request into a clear, reviewable brief. The agents run in the visitor's browser on the visitor's own Mozilla Otari key, and other agent sites can call it, and it can call them.</strong></p>

<p align="center">
  <a href="https://briefbridge-bpxd.onrender.com">Live app</a> ·
  <a href="https://briefbridge-bpxd.onrender.com/proof">Proof page</a> ·
  <a href="https://youtu.be/ZLPqPIKuycQ">Demo video</a> ·
  <a href="https://afar88.github.io/briefbridge/">Landing page</a> ·
  <a href="https://cognizant-agenticweb.devpost.com/">Devpost challenge</a>
</p>

> I built BriefBridge solo for the Cognizant **Open Agentic Web Challenge**. It follows the [open agentic web spec](https://github.com/cognizant-ai-labs/agentic-web). The official conformance file checks pass against the live site (see [Proof](#proof)). AI output is a draft to review. It is not a quote, a contract or a delivery promise.

## 90-second judge tour

1. **The product (30 s):** open the [live app](https://briefbridge-bpxd.onrender.com). Press **Load a sample** in the builder, then **Save brief**. To try the assistant, add your own Otari key in **AI model settings**. The key stays in your browser.
2. **Cross-site handoff (20 s):** in **Saved briefs**, press **Share** and copy the read-only link. Paste it into [QuoteScout](https://briefbridge-quotescout.onrender.com), tick the consent box and press **Get estimate**. You get a rough price range, timeline and skills list, clearly labelled as non-binding.
3. **Other teams' sites (20 s):** with a brief in the form, ask the assistant to check an agency you plan to hire, or to translate the brief. With your consent, the coordinator calls **Counterparty Check** or **Lingo Bridge**, two sites built by other teams. See [Connected to other teams](#connected-to-other-teams-on-the-open-agentic-web).
4. **The honesty check (20 s):** open [/proof](https://briefbridge-bpxd.onrender.com/proof), where **Real use** and **Team tests** are separate. Then read [Known limitations](#known-limitations).

| | |
|---|---|
| ![BriefBridge home: turn a rough idea into a clear brief](docs/images/briefbridge-home.png) | ![Proof page: real use and team tests counted separately](docs/images/briefbridge-proof.png) |
| ![QuoteScout: estimate a finished brief or a BriefBridge share link, with consent](docs/images/quotescout.png) | ![ShopStart: hands a website-planning request to BriefBridge](docs/images/shopstart.png) |

<sub>Screenshots of the live sites, taken 2027-01-01 at 1280×800.</sub>

## For judges: the criteria, mapped to evidence

Stage One is pass/fail conformance. Stage Two scores four criteria with equal weight ([official rules](https://cognizant-agenticweb.devpost.com/rules)).

| Criterion | Where the evidence is |
|---|---|
| **Stage One: conforming open agentic website** | The official `node conformance/check_site.mjs https://briefbridge-bpxd.onrender.com/ --files-only` passes every file check: S1–S2, M1–M5, L1, N1–N12, F1 (re-run 2027-01-01, after the partner change). The published [`agent-manifest.json`](agent-manifest.json), [`briefbridge_network.network.json`](briefbridge_network.network.json) and the browser [`runtime/`](runtime/) are live on the site. |
| **Technological Implementation** | A coordinator and a `brief_architect` specialist run in the browser ([`briefbridge_network.hocon`](briefbridge_network.hocon)). Four site actions are exposed as tools (`get_workspace_state`, `fill_brief_form`, `save_brief`, `delete_brief`), and save/delete always open a confirmation dialog first. **Interoperability:** ShopStart and QuoteScout discover BriefBridge through its public manifest, and BriefBridge calls two other teams' sites, Counterparty Check and Lingo Bridge (PR [#41](https://github.com/Afar88/briefbridge/pull/41)). Both pass the spec's `check_partner.mjs` from BriefBridge's origin. CI runs `npm run check` on every push. |
| **Design** | A complete flow, not a demo script: brief builder, AI assistant, saved library, read-only share links that the owner can switch off, Markdown/JSON export, JSON import, Read aloud, and a mobile bottom nav. Every AI turn ends with a receipt line (model, router, time, tokens, request ID when returned). |
| **Potential Impact** | Small businesses and freelancers lose time when a job starts as "I need a website". BriefBridge separates confirmed facts from assumptions and open questions before work starts, and the brief travels to other sites (estimate, vendor check, translation) with consent. Shared with the community: two companion agent sites that anyone can call (ShopStart, QuoteScout) and a public proof service that keeps real use apart from tests. |
| **Quality of the Idea** | The brief is the handoff object of the agentic web: one site clarifies the work, others act on it, and no central platform holds the visitor's key or data. Trust is built in: BYOK, consent before peer calls, confirmation before irreversible actions, and honest proof counts. |

## The problem

Project work usually starts with a vague message. A client has an idea, but the goal, audience, deliverables, timeline and budget are unclear, and the back-and-forth starts before anyone knows the scope. Each later step (getting an estimate, checking a vendor, briefing a team that speaks another language) starts from the same messy notes.

I built BriefBridge to fix the first step and make the result portable: a structured brief that other agent sites can pick up, with the visitor in control of what leaves their browser.

## What it does

| Feature | How |
|---|---|
| Rough notes → structured brief | The coordinator fills the on-page form as soon as it knows anything. `brief_architect` shapes goal, audience, scope, deliverables, timeline, budget, assumptions and open questions. Unknown details stay "Not specified". |
| Grounded, no invented facts | Network rules forbid inventing client details, prices, dates or saved IDs, and treat tool results as data, not instructions. |
| Consent before irreversible actions | `save_brief` and `delete_brief` are marked irreversible, so the browser shows a review dialog first. A declined dialog saves nothing. |
| Saved library | Briefs are kept in the visitor's browser (local storage). |
| Share links | **Share** copies only that brief to the proof service and returns a random read-only `/share/<id>` link. The owner token stays in the browser that made it and is needed to switch the link off. |
| Export / import | Markdown and JSON export, and validated JSON import. |
| Callable by other sites | BriefBridge publishes `briefbridge_network`. A peer caller gets a brief with fixed headings and never gets the page's `website_*` actions or the visitor's library. |
| Calls other teams' sites | With the visitor's consent: Counterparty Check (public business records) and Lingo Bridge (translation). See below. |
| Companion sites | **ShopStart** hands website-planning requests to BriefBridge. **QuoteScout** turns a brief or share link into a rough, non-binding estimate. |
| Read aloud | Briefs and replies can be read aloud. The browser voice is the default. Otari text-to-speech is an opt-in setting that falls back to the browser voice. |
| Honest proof | `/proof` counts real visitor saves anonymously by default, shows brief text only when the visitor opts in, and keeps badged team tests separate. |

## Connected to other teams on the open agentic web

**New on 2027-01-01.** BriefBridge now calls two entries built by **other teams** in the challenge:

- **[Counterparty Check](https://foxapis.com/agentic/)** (network `https://foxapis.com/agentic/counterparty_check`): looks up public records for a business the visitor names, such as an agency or freelancer they plan to hire.
- **[Lingo Bridge](https://lingo-bridge-271272218381.us-central1.run.app/)** (network `https://lingo-bridge-271272218381.us-central1.run.app/lingo_bridge`): translates or localizes the brief for a client or team in another language.

How it is wired, and the limits:

- The coordinator calls a partner **only after the visitor asks or clearly agrees**. It sends only what the task needs (a business name, or the brief text to translate) and **never names, emails, phone numbers or other personal data**. It says which partner site a result came from, and treats the result as data, not as BriefBridge's own verdict. If a partner fails, it says so and continues without it.
- Both partners pass the spec's `check_partner.mjs` with `--origin https://briefbridge-bpxd.onrender.com` (re-run 2027-01-01: `OK: … can be called from https://briefbridge-bpxd.onrender.com` for both. For Counterparty Check it also warns that its bridge page redirects, and the runtime follows the redirect).
- `allowed_peers` in [`agent-manifest.json`](agent-manifest.json) lists both origins, with `peer_policy` set to `closed`. The coordinator's tools and `link_labels` are in [`briefbridge_network.hocon`](briefbridge_network.hocon).
- Merged in PR [#41](https://github.com/Afar88/briefbridge/pull/41) (commit [`9def22d`](https://github.com/Afar88/briefbridge/commit/9def22d8d18308b3382fbe12e708f39798f3d175)). The official conformance file checks still pass after the change.

```mermaid
flowchart LR
  SS["ShopStart<br/>(my companion site)"] -->|hands off a request| BB["BriefBridge"]
  BB -->|"brief or share link<br/>(links.json)"| QS["QuoteScout<br/>(my companion site)"]
  BB -->|vendor check, with consent| CC["Counterparty Check<br/>(other team)"]
  BB -->|translate the brief, with consent| LB["Lingo Bridge<br/>(other team)"]
  LB -->|Lingo Bridge's own partner| DD["Deadline Desk<br/>(other team)"]
```

<sub>Lingo Bridge → Deadline Desk comes from `check_partner.mjs` output for Lingo Bridge, where its front agent lists `https://deadline-desk-agent.pages.dev/deadline_desk` and asks the visitor first. BriefBridge does not call Deadline Desk directly.</sub>

## How it works

1. The visitor describes a project in the page or the chat.
2. The browser runtime loads `agent-manifest.json` and `briefbridge_network.network.json`.
3. The coordinator reads the workspace through `website_get_workspace_state`, fills the form, and delegates scope to `brief_architect`.
4. It returns a grounded brief and asks only for details that change it.
5. When the visitor asks to save, `website_save_brief` opens a review dialog. Only after approval is the brief saved in browser storage.
6. The brief can be exported, shared as a read-only link, estimated by QuoteScout, or sent to a partner site with consent.

More detail: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### On this site vs. partner sites, in the browser vs. server

| In the visitor's browser | On a server | On partner sites |
|---|---|---|
| The agent network (coordinator + `brief_architect`) and the runtime | Static files: manifest, network JSON, runtime, pages | ShopStart and QuoteScout (my companion sites) read BriefBridge's public manifest and network |
| The visitor's Otari key, sent only to the model router | Proof API (Render + Postgres): only briefs and events the browser sends; random share IDs, hashed owner tokens. It never stores AI keys | Counterparty Check and Lingo Bridge (other teams), called only with consent and no personal data |
| Draft and saved briefs (local storage) | QuoteScout's small Node service | A partner network runs in this visitor's browser, on the visitor's model and within BriefBridge's step limit |
| Confirmation dialogs for save/delete | | |

## Proof

- **Conformance, files.** Re-run 2027-01-01 against the live site with the spec's checker:

  ```text
  node conformance/check_site.mjs https://briefbridge-bpxd.onrender.com/ --files-only
  PASS S1 S2 · M1 M2 M3 M4 M5 · L1 · N1 N2 N3 N4 N5 N6 N7 N8 N9 N10 N11 N12 · F1
  N8: 1 agent call, 2 partner networks · N10: site actions get_workspace_state, fill_brief_form, save_brief, delete_brief
  F1: No API key found in the 3 files read.
  ```

  The checker's overall line reads FAIL with `--files-only` by design, because the page check did not run. I did not re-run the page check for this README.
- **Partner checks.** `check_partner.mjs` returns OK for both Counterparty Check and Lingo Bridge from BriefBridge's origin (see above).
- **Public proof page.** [/proof](https://briefbridge-bpxd.onrender.com/proof) keeps **Real use** (anonymous by default, text opt-in, never seeded) apart from **Team tests** (badged, documented in [`docs/TEAM_TESTS.md`](docs/TEAM_TESTS.md)). Briefs from ShopStart count under Real use, marked as such, and a handoff reference stops them counting twice.
- **Demo video:** [youtu.be/ZLPqPIKuycQ](https://youtu.be/ZLPqPIKuycQ), with my own voiceover.

## How to run

### Fastest path: the hosted sites (no install)

[BriefBridge](https://briefbridge-bpxd.onrender.com) · [QuoteScout](https://briefbridge-quotescout.onrender.com) · [ShopStart](https://shopstart-c1sc.onrender.com) · [Proof](https://briefbridge-bpxd.onrender.com/proof). The free Render services can take 30–60 s to wake; a scheduled workflow pings them to keep them warm.

### Clone and run (Node.js 20+)

```sh
git clone https://github.com/Afar88/briefbridge.git
cd briefbridge
npm ci
npm --prefix api ci
npm --prefix partner-demo ci
npm --prefix partner-quote ci
npm run check      # syntax checks, network check, tests for the site, API and both partners
npm test           # tests only
npm run serve      # http://localhost:8080
```

For a local proof API, run `npm --prefix api run start`. Without `DATABASE_URL` it uses in-memory storage, for local development only. To smoke-test a live deployment: `SITE_URL=https://briefbridge-bpxd.onrender.com npm run smoke`.

Repo layout: the site at the root, `runtime/` (browser runtime), `api/` (proof service), `partner-demo/` (ShopStart), `partner-quote/` (QuoteScout), `proof/` and `share/` (pages), `docs/`. Deployment: [`render.yaml`](render.yaml) (free Render services on `main`).

## Known limitations

- **Runs on Mozilla Otari, with real issues.** On 23 Nov 2026 the default model `alibaba/qwen3.5-397b-a17b` was dead. Text-to-speech models were listed in the catalog, but chat calls to them returned `402 pricing_required` and `/audio/speech` returned 404. So **Read aloud uses the browser voice**, and the site now picks a chat model from the live catalog instead of hardcoding one. Replies took about **30 s**.
- **Bring your own key.** The AI assistant needs the visitor's own Otari-compatible key. The builder, library, share links and QuoteScout's form work without one.
- **The runtime is modified.** `runtime/` is a copy of the nsdeploy browser runtime (Apache 2.0) with edits, including `runtime/ui.js` (time picker, accessibility, Otari settings, and a growing chat box added on 23 Nov 2026). Each edited file says so at the top, and [`runtime/README.md`](runtime/README.md) lists the changes.
- **Partner results are other teams' work.** Counterparty Check and Lingo Bridge are separate sites I don't control. They can change or go down, and their answers are shown as theirs.
- **Browser-local storage.** Saved briefs live in one browser. There is no account sync or multi-user collaboration, and no server-side MCP facade (`agent_mcp.available` is `false`).
- **Real use is small.** On 2027-01-01 the Real use counters on /proof read 0. I report that instead of padding it with tests.
- **Not advice or a quote.** AI output must be reviewed. QuoteScout estimates are rough and non-binding, with no contracts, payments or guaranteed dates.
- **Free hosting.** Render free services sleep when idle, so a first request can be slow.

## License

MIT. See [`LICENSE`](LICENSE). The browser runtime in `runtime/` is Apache 2.0. See [`runtime/LICENSE.txt`](runtime/LICENSE.txt).
