# Open Agentic Web Challenge submission checklist

**Submission deadline:** January 11, 2027, 8:00 a.m. Pacific Time (16:00 UTC). Keep the public project available free of charge through the judging period, which ends January 18, 2027, at 5:00 p.m. Pacific Time.

## Technical

Current live services:

- BriefBridge: https://briefbridge-bpxd.onrender.com
- ShopStart: https://shopstart-c1sc.onrender.com
- QuoteScout: https://briefbridge-quotescout.onrender.com
- Public proof: https://briefbridge-bpxd.onrender.com/proof
- Proof API: https://briefbridge-proof-api.onrender.com

Render auto-deploys these services from `main`; verify deploy commit SHAs after each merge. The proof API uses free Neon Postgres; the old Render Postgres is rollback-only and expires January 10, 2027.

- [x] Public HTTPS homepage is live and opens without a login.
- [x] `/agent-manifest.json` returns valid JSON.
- [x] `/briefbridge_network.network.json` returns valid JSON and matches the manifest's network entry.
- [x] `/runtime/index.js` is publicly accessible.
- [x] `/briefbridge_network` resolves the published network.
- [x] ShopStart discovers BriefBridge through the public manifest/network resources.
- [x] QuoteScout discovers BriefBridge through the public manifest/network resources.
- [x] QuoteScout returns a clearly labelled rough price range, timeline estimate and skills list from a shared brief.
- [x] Share links open signed out as read-only pages.
- [x] Share links can be disabled with the owner token.
- [x] Saved real visitor briefs count anonymously by default; public brief text remains opt-in and off by default.
- [x] `/proof` separates Real use from Team tests and does not add team tests to Real use.
- [x] ShopStart-created briefs count anonymously under Real use and are marked as coming from ShopStart.
- [x] ShopStart-created briefs use a handoff reference to avoid duplicate proof counting when saved in BriefBridge.
- [x] Mobile navigation links are visible and tappable at 360px and 390px widths.
- [x] Agent-driven save and delete actions are guarded by browser confirmation in application code.
- [x] Public CORS response headers are present on discovery resources.
- [x] `npm run check` passes on the scanned merge branch: 82 tests passed, 0 failed.
- [x] Production live smoke test passed after the mobile/proof merge: 17 checks passed, 0 failures, 0 warnings.
- [x] Fresh-clone scan passed after the mobile/proof merge: audits 0 high/0 critical, no committed secrets found, and 0 new SkillSpector findings versus `main`.
- [ ] Re-verify an authenticated Otari browser run with a visitor-owned key before final submission.
- [ ] Re-check all live services and proof counts immediately before final submission.

## Submission materials

- [x] Draft project description is prepared in `docs/DEVPOST_DRAFT.md`.
- [x] Demo narration plan is prepared in `docs/DEMO_SCRIPT.md`.
- [x] Responsive screenshots exist for 360px, 390px and 1440px widths.
- [x] Five live team-test briefs are documented in `docs/TEAM_TESTS.md` and badged as Team tests.
- [x] Public Devpost page updated with QuoteScout, share links, anonymous proof separation, current source archive, current screenshot and new gallery images.
- [x] YouTube demo replaced with the QuoteScout/share/proof version: https://youtu.be/GuyYgfCFYAg (public, 1:54).
- [ ] Confirm the final video uses the entrant's own voice. The currently uploaded replacement is under two minutes but uses synthetic narration; re-record with the entrant's voice if strict compliance is required.
- [x] Public Devpost page links to BriefBridge, ShopStart, QuoteScout, `/proof`, and the GitHub repository.
- [x] Project is open source and the upstream runtime license is included.

## Otari-specific fields

If submitting with Otari, the Devpost page asks for the email on the Otari account so the organizers can match usage. Add it directly to Devpost; do not commit it to this repository.

The submission also asks for a short note describing an issue encountered with Otari and how it could improve. The current honest note is documented in `docs/DEVPOST_DRAFT.md`: the published `alibaba/qwen3-tts` model returned server errors, and clearer availability/error reporting would have helped.

## Live endpoint smoke test

Run `SITE_URL=https://briefbridge-bpxd.onrender.com npm run smoke` from a Node 20+ environment to check the homepage, published manifest/network JSON, alias route, bridge/runtime assets, CORS response headers and worker CSP. Also verify ShopStart, QuoteScout, a read-only share link, and `/proof` manually in a browser before final submission.
