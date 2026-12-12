# BriefBridge — Devpost submission draft

> **Clarity before the work begins.** Turn scattered project requests into clear, reviewable briefs — then share them, estimate them, and prove real use without exposing visitors.

## Inspiration

Small businesses lose work to unclear requests: a client says “I need a website” and weeks of back-and-forth follow before anyone knows the scope. We wanted an agentic web where one website can clarify the work, another can pick that brief up, and a third can help estimate it — without a central platform owning the visitor’s data or AI key.

## What it does

BriefBridge is a browser-first open agentic website. A visitor describes a project in plain words; a coordinator agent and a brief-architecture specialist run in the visitor’s browser and produce a structured brief: project, goal, audience, scope, deliverables, timeline, budget, assumptions and open questions.

- Briefs save only after explicit confirmation — nothing is saved silently.
- Saved briefs can be exported as Markdown or JSON and imported again for review.
- Every saved brief can create a read-only share link with a random, unguessable ID. The owner can switch that link off from the browser that created it.
- ShopStart, a second independently styled agentic website, discovers BriefBridge through the public manifest, asks permission to contact it, and can hand a brief across sites.
- QuoteScout, a third agentic website, discovers the same public network and turns a finished brief or BriefBridge share link into a clearly labelled rough estimate: price range, timeline and skills needed. It is explicitly non-binding — not a quote, contract or offer.
- The public `/proof` page separates honest evidence into two sections: Real use and Team tests. Real visitor saves count anonymously by default; brief text appears publicly only when a visitor explicitly opts in. Team tests are badged and never added to Real use.
- Briefs created through ShopStart also count anonymously under Real use, marked as coming from ShopStart.
- Every AI run ends with a receipt line: model used, time taken, tokens and the Otari request ID — only real values Otari returns.

## How we built it

- The Cognizant AI Lab reference runtime executes the agent network in the visitor’s browser — there is no server-side agent making hidden decisions.
- Mozilla Otari provides the LLM gateway through BYOK: visitors paste their own key, the site reads the live model catalog and picks a published chat model. The key is not embedded in the repository or public manifests.
- BriefBridge publishes `agent-manifest.json`, `.well-known` discovery resources, network JSON and `links.json`. ShopStart and QuoteScout use those public discovery resources rather than hard-coded shortcuts.
- Share links and proof counting use a small free Render Node service backed by free Neon Postgres. The service never stores AI keys.
- Three independently styled sites — BriefBridge, ShopStart and QuoteScout — communicate through public manifests and explicit visitor consent.

## Challenges

- Otari retires published models, so no model could be hard-coded — the sites filter the live catalog to chat-suitable models and refuse anything else with a plain-language note.
- Peer calls between sites needed explicit approval cards and a compact, peer-safe brief format that survives heading variations.
- Share links had to be useful without becoming public-by-default: the IDs are random, pages are read-only, and owner tokens remain in the creating browser.
- Public proof had to avoid fake traction. Counting is anonymous by default, public text is opt-in, and team tests are labelled separately instead of being presented as users.
- ShopStart-originated briefs needed a handoff reference so the same brief is not counted twice if the visitor opens it in BriefBridge and saves it there.
- Mobile navigation had to remain visible and tappable on narrow phones while preserving the desktop layout.

## Accomplishments

- Three live agentic websites — BriefBridge, ShopStart and QuoteScout — discover and work with each other through open web manifests.
- A genuine BYOK story: the same sites work with a visitor’s own Otari-compatible key and published chat model.
- Read-only, revocable brief sharing without accounts.
- A proof page that starts Real use at zero, counts real visitor activity anonymously by default, and keeps the team’s own tests visibly separate.
- A working cross-site path from rough request → structured brief → share link → rough estimate.
- Responsive navigation verified at phone widths as well as desktop.

## What we learned

The agentic web works when trust is explicit: BYOK for credentials, approval cards for peer calls, confirmation before saves, revocable sharing, and honest separation of real use from team tests. Browsers are a real runtime for multi-agent work when discovery and consent are part of the design.

## What's next

- More partner sites joining the network over the public manifests.
- Richer handoffs — attachments, revisions and estimate feedback between peers.
- Stronger anonymization and retention controls for the proof service.
- More local-language and accessibility improvements for small-business users.

## Using Mozilla Otari

Otari account email: destinymomobu@gmail.com

A problem we faced with Otari and how it could improve: Otari's published TTS model (`alibaba/qwen3-tts`) returned server errors on our key, so Read aloud falls back to a working TTS model and then the device voice. Clearer per-model availability information in the catalog — or errors that say whether a model is retired, unavailable or misconfigured — would have saved real debugging time.

## Try it out

- BriefBridge: https://briefbridge-bpxd.onrender.com
- ShopStart: https://shopstart-c1sc.onrender.com
- QuoteScout: https://briefbridge-quotescout.onrender.com
- Public proof: https://briefbridge-bpxd.onrender.com/proof
- Source code: https://github.com/Afar88/briefbridge

## Privacy and responsible behaviour

- Drafts remain in the visitor’s browser until the visitor chooses to save or share.
- Saved briefs count anonymously on the public proof page by default; anonymous counts do not show brief text, names or contact details.
- A brief’s words appear publicly only if the visitor ticks **Show this brief on the public proof page**. That opt-in is off by default.
- Shared pages are read-only and show only the brief the owner chose to share.
- Messages and page context sent to an assistant are processed by the model provider selected by the visitor.
- API credentials are not embedded in the repository or public agent manifests.
- QuoteScout estimates are rough and non-binding; BriefBridge does not provide legal advice, contracts, payments or guaranteed delivery dates.

## Built with

`agentic` `api` `cognizant` `css3` `html5` `javascript` `mozilla` `neuro-san` `open` `otari` `postgresql` `render` `rest` `web`
