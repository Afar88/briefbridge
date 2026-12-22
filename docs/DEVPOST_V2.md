# BriefBridge — Devpost submission v2 (killer-stat-first)

## Tagline
Three independent websites discover each other in public and turn a rough request into a priced brief — passes the official agentic-web conformance suite, zero embedded keys.

## The one result that explains everything

**The official conformance checker drove our live site in a real browser and tried to make it misbehave. It couldn't.**

Result: **PASS** on every Stage 1 criterion — files and page. The checker typed a key into the AI settings like a visitor, watched the network run 7 real model requests, and then tried the important trick: it invoked the irreversible `save_brief` action. BriefBridge opened a consent dialog first. The checker refused. **Nothing was saved.** The visitor's key went only to the model router — nowhere else.

That is the open agentic web working as designed — not in a slide deck, on a public URL you can re-run the checker against today.

## Inspiration

Small businesses lose weeks to unclear requests: a client says "I need a website" and the back-and-forth begins before anyone knows the scope. We wanted to show what the agentic web is actually for: one site clarifies the work, another picks that brief up, a third estimates it — with no central platform owning the visitor's data, credentials, or decisions.

## What it does

**Three independently built and independently styled websites cooperate through nothing but public discovery documents:**

1. **BriefBridge** — a visitor describes a project in plain words; a coordinator agent and brief-architecture specialist run *in the visitor's browser* and produce a structured brief: goal, audience, scope, deliverables, timeline, budget, assumptions, open questions.
2. **ShopStart** — discovers BriefBridge through its public `agent-manifest.json`, asks the visitor's permission to contact it, and hands website-planning briefs across the site boundary.
3. **QuoteScout** — discovers the same public network and turns a finished brief or share link into a clearly-labelled rough estimate: price range, timeline, skills — explicitly non-binding.

No hardcoded integrations. No shared server. No embedded API keys anywhere. If you pointed a fourth compatible site at the same manifests, it could join the network tonight.

**Trust is engineered, not promised:**
- Drafts stay in the visitor's browser until they explicitly save; irreversible actions open consent dialogs (verified by the conformance checker itself)
- Share links are read-only, random-ID, and revocable from the owner's browser
- The `/proof` page separates **Real use** from **Team tests** — real visitor saves count anonymously by default, brief text is opt-in only, team tests are badged and never mixed in. It started at zero.
- Every AI run ends with a receipt line: model, time, tokens, Otari request ID — only real returned values
- Cross-site handoffs use a dedup reference so the same brief never counts twice

## Proof, not promises

| Claim | Evidence |
|---|---|
| Official conformance | `check_site.mjs` against the live URL: **PASS** on all Stage 1 file and page criteria |
| Consent is real | Checker invoked the irreversible save action → dialog opened → refusal respected, nothing persisted |
| Keys don't leak | Visitor key observed going only to the model router; repo and public manifests contain no keys (F1 PASS) |
| Interop is real, not mocked | Three live independent sites cooperating in production: links below — the full chain rough request → brief → share → estimate is clickable end to end |
| Honest traction | `/proof` shows Real use and Team tests as separate sections — we report zero-inflated honesty instead of inflated numbers |

## How we built it

- The Cognizant AI Lab reference runtime executes the agent network in the visitor's browser — no server-side agent making hidden decisions.
- Mozilla Otari provides the LLM gateway through BYOK: visitors paste their own key; the sites read the live model catalog and pick a published chat model — nothing hardcoded, since Otari retires models.
- `agent-manifest.json`, `.well-known` discovery, network JSON and `links.json` — partners use public discovery rather than shortcuts.
- Share links and proof counting run on a small free Render/Neon service that never stores AI keys.
- Effect metadata (`x-effect`, `irreversible`) flows through tool schemas so the runtime can enforce consent — the mechanism the conformance page-check reads.

## Challenges

- Otari retires published models, so the sites filter the live catalog for chat-suitable models and refuse anything else with a plain-language note.
- Peer calls needed explicit approval cards and a peer-safe brief format that survives heading variations across independent sites.
- Share links had to be useful without becoming public-by-default: random IDs, read-only pages, owner tokens that never leave the creating browser.
- Public proof had to resist fake traction — anonymous-by-default counting, opt-in public text, badged team tests, dedup across site boundaries.

## What we learned

The agentic web works when trust is explicit: BYOK for credentials, approval cards for peer calls, confirmation before irreversible actions, revocable sharing, honest separation of real use from team tests. Browsers are a real runtime for multi-agent work when discovery and consent are part of the design.

## What's next

- More partner sites joining over the public manifests
- Richer handoffs — attachments, revisions, estimate feedback
- Stronger anonymization and retention controls for the proof service
- Local-language and accessibility improvements for small-business users

## Using Mozilla Otari

Otari account email: destinymomobu@gmail.com

Otari improvement feedback: the published TTS model (`alibaba/qwen3-tts`) returned server errors on our key, so Read-aloud falls back to a working TTS model and then the device voice. Clearer per-model availability in the catalog — or errors distinguishing retired/unavailable/misconfigured — would have saved real debugging time.

## Try it

- BriefBridge: https://briefbridge-bpxd.onrender.com
- ShopStart: https://shopstart-c1sc.onrender.com
- QuoteScout: https://briefbridge-quotescout.onrender.com
- Public proof: https://briefbridge-bpxd.onrender.com/proof
- Source: https://github.com/Afar88/briefbridge
- Demo video with entrant voiceover: https://youtu.be/ZLPqPIKuycQ

## Privacy

- Drafts remain in the visitor's browser until they choose to save or share.
- Anonymous counts never include brief text, names or contact details.
- Public brief text is strictly opt-in, off by default.
- Shared pages are read-only and show only what the owner chose.
- QuoteScout estimates are rough and non-binding; no legal advice, contracts, payments or guaranteed dates.
