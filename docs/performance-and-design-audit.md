# Progressive loading and mobile-first — first project-wide pass

## Scope and honest limits

This pass changes shared loading/navigation behavior throughout the app, plus
the catalog and the four shared StudioClient routes. It is **not** a claim that
every route, third-party game, database query or device is fully optimized.
No Supabase/Vercel operation, schema change or production deployment was made.
Build/test environment uses dummy Supabase public config and webpack. Browser
requests to external hosts are blocked in the new tests; authenticated write
flows are not exercised against live services.

## Measured local homepage baseline → changed build

Measurement: HTTP GET of the production Next server at 127.0.0.1:3015; UTF-8 HTML
bytes, rendered game-card markup and sum of referenced external JS file bytes
from the matching `.next/static` tree. No network/CPU throttling. These are
**uncompressed sizes**, not measured transfer bytes, LCP, INP, CLS or Lighthouse.

| Metric | Before | After |
|---|---:|---:|
| HTML bytes | 106,563 | 58,320 |
| Initially rendered game cards | 468 | 168 |
| Referenced script bytes | 1,551,385 | 895,876 |

HTML is about 45% smaller; referenced initial JS about 42% smaller in this build.
Chunk hashes and sizes can vary. Use `node scripts/measure-initial-route.js
http://127.0.0.1:3015/` after a matching local build/server to repeat the changed
measurement. This script excludes images, CSS, async chunks, navigation RSC,
inline runtime data and cache effects; do not sum it into an invented CWV score.
The remaining ~0.90 MB of referenced JS is still a weakness, not a solved budget.

## Implemented

- Shared `app/loading.js`: localized meaningful segment fallback with stable
  static shapes. Ready shared layouts are not hidden by an app-wide spinner.
- `ProgressiveStatus`: twelve languages; scoped errors/retry for optional data.
- Catalog descriptions are separate dynamic locale-data imports, only requested
  when a game is selected. Independent multilingual/provenance datasets load
  concurrently. Late completions after selection/locale/lifetime changes are
  ignored. Dialog title, play and dismissal do not wait for translations; a
  missing-translation notice is not shown before loading actually completes.
- Homepage carousels initially mount at most twelve cards per category rather
  than the entire category. Existing show-all category links, search and grid
  pagination retain access to the full local catalog. Image dimensions and async
  decoding are explicit. This is presentation bounding, not catalog deletion.
- Footer and brand links stop speculative route prefetch. Navigation still works;
  this trades some future-navigation warmth for less background mobile work.
- Account, Studio, Funding and Admin render their static header/hero before the
  browser/session-heavy workspace chunk. Shared StudioClient implementation and
  its authorization/write/uncertainty/navigation guards remain unchanged. No
  lazy-load fallback is an authorization boundary. Optional chunk recovery may
  require refresh after deployment/network errors; no write is auto-retried.
- Mobile catalog gutters and primary search/category/arrow/pagination touch
  target sizing improved. Skeletons do not shimmer; reduced-motion disables
  smooth catalog scrolling/card transitions.

## Verification evidence

New browser tests delay optional catalog JS: title/play/dismiss remain usable
and description eventually appears. A failed chunk shows a scoped error/retry
control and still permits dismissal/focus return. Blocking account JS leaves
its server-rendered heading and workspace placeholder visible until release.
Phone widths 320/360/390/430 with Arabic RTL and reduced motion have no document
horizontal overflow in the tested catalog/default and no-match states; tested
catalog controls are >=44 CSS px tall. The tests do not prove Safari, touch,
real assistive-device behavior, authenticated workflows or external-game quality.

## Quality scoring and warnings

Three project-wide skills are linked from root AGENTS.md:
`.agents/skills/progressive-loading`, `mobile-first`, `design-quality`.
The latter defines a 0–100 quality scale, weakness = 100 − quality, evidence
requirements, warning bands and blockers. Upstream design reference reviewed:
https://github.com/khanhlx6/hallmark-designai at
`eaa83522efda82377d7f0ecb89be01269bbcda97`. This pass used principles only;
no upstream scripts, MCP setup or external instructions were executed/adopted.

**Overall design score: unassessed / 100, not 100/100.** Automated route/layout
checks are evidence, not a professional visual/accessibility rating. Assigning
an overall score without inspecting all five rubric dimensions would be fake.
The skill requires future UI work to record scored dimensions and explicit
unknowns, prioritize weaknesses and improve before claiming a polished release.

Remaining warnings: large catalog client data; dense below-fold homepage;
whitepaper/about long-document bundles not decomposed; other data-heavy panels
not individually streamed/audited; authenticated/mobile Safari behavior and real
CWV not measured. Next pass: profile real device/network critical paths, split
only measured heavy sections with stable accessible/error boundaries, consider
server-rendered catalog data and smaller locale payloads without breaking full
search or provenance checks. Do not defer security reads or remove content just
to inflate a score. No unreviewed redesign of the whole product is claimed.

## Follow-up: source-first, failure isolation and mobile regression fixes

- The original description remains readable while optional translation imports
  are delayed or fail. A loading/error notice supplements it rather than replacing
  ready content. Absence-of-translation notices still wait for loaded evidence.
- Description state is bound to selection object and locale; promises from old
  selections/locales cannot paint stale results. Vietnamese fallback again loads
  English provenance concurrently, preserving explicit `lang=en` when source
  metadata validates it (rather than inferring language from text).
- Workspace import rejection resolves to a small localized error/reload panel.
  The static heading/header survive. Only the import rejection is caught; errors
  in an already mounted editor are not reset by this mechanism. No automatic
  reload, retry of writes or clearing of pending-write fences was introduced.
- An actual emulated bounding-box check found 104×154-pixel catalog images at
  360px viewport width after adding intrinsic dimensions. `height:auto` fixes the
  regression; phone-width tests now require square rendered images, not merely
  a declared CSS aspect ratio. Dialog artwork also keeps its responsive ratio.
- Explicit JavaScript carousel scrolling now honors reduced-motion (instant),
  which a CSS override alone could not ensure. Short portrait dialogs scroll
  content with a sticky play action, while keeping close reachable. Header locale
  and dialog close controls meet a 44px height at <=600px widths.

Verification of this follow-up: webpack production build passed
(`/tmp/progressive-resilience-build.log`); targeted tests **13 passed, 0 failed**
(`/tmp/progressive-resilience-targeted.log`). This includes synthetic import
concurrency/provenance/failure tests, actual delayed/failed browser chunks,
source/locale races, selection changes, preserved focus and reduced-motion calls.

An earlier full run was **not clean**: 1348 passed, 155 skipped, 3 failed. Its
late-loaded tests had been edited for this follow-up while its preview still
served the earlier build: the three failures asserted the newly fixed square
artwork, workspace failure panel and instant scrolling. Do not report that run
as passing. All three passed against the matching rebuilt preview in the
13-test targeted run. A fresh frozen full run logs to
`/tmp/progressive-resilience-full.log`; its final outcome must be recorded
separately after completion. No code/test/build mutation during that run.

### Scoped design review — local catalog, not a whole-product certificate

Manual review of local production screenshots at 360×800 (home), 360×640
(dialog), 640×360 (Arabic dialog), and 1440×900 (home), plus browser assertions.
External artwork requests were deliberately blocked, so image quality and real
provider availability remain unassessed. Screenshots are scratch evidence under
`.cache/design-audit/`, not committed assets or user deliverables.

| Dimension | Scoped quality | Evidence / deductions |
|---|---:|---|
| Mobile usability | 22/25 | Square art, responsive gutters, 320–430px RTL no overflow, reachable short-dialog actions; dense home and untested physical touch/Safari |
| Accessibility | 15/20 | Labeled controls, status announcements, focus restore, reduced-motion behavior; no full screen-reader/contrast audit and backdrop is not inert |
| Loading/resilience | 14/20 | Measured smaller initial payload, source-first enrichment, failure isolation; ~0.90MB referenced JS and no real-device CWV |
| Hierarchy/task completion | 18/20 | Search/category discovery, explicit play, full catalog reachable; long home remains dense |
| Visual consistency | 12/15 | Existing tokens/typography retained, square card geometry and stable image allocation; provider-error artwork treatment still rough, real art unassessed |
| **Local catalog review total** | **81/100** | **Weakness: 19/100. Warning: improve before calling polished.** |

This is a human-readable rubric judgment over the stated local/emulated scope,
not a Lighthouse score, accessibility certification, safety claim or measured
phone performance. Overall project design score remains unassessed. Priority
follow-ups: graceful unavailable artwork, stronger modal background isolation,
real mobile/Safari/assistive-technology checks, and further catalog payload work.

Final frozen follow-up regression result: **1354 passed, 155 skipped, 0 failed**
(1509 tests, 743,585ms), exit 0 in `/tmp/progressive-resilience-full.log`.
This includes the new browser/data tests against the matching production build.
Skipped tests remain unverified, including separate synthetic/deployment-specific
fixtures. Final local homepage measurement: 58,320 HTML bytes, 168 game cards,
896,926 referenced external script bytes; the small increase from 895,876 bytes
is the added failure/reload copy and recovery logic, not a new performance win.
