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

## Follow-up: unavailable artwork and modal background isolation

### Changes

`GameArtwork` is a small shared catalog artwork component. Its decorative local
vector appears only after failure (or for absent src); it does not manufacture a
game cover or replace the provider with another service. Cards/dialog retain their
square reserved artwork, visible game name and play action. Hidden broken images
keep their geometry, avoiding broken-image chrome. There is no retry loop or extra
fallback URL. A mount-time complete/naturalWidth check handles errors that finish
before hydration attaches onError; successful images stay visible. Component
identity is keyed by src, so state does not leak between artwork sources.

The catalog now uses a native `<dialog>` opened with showModal. The browser's
modal top layer makes the rest of the page inert, including header/footer, not
just visually covered. The close control remains at least 44px in short landscape
as well as portrait. Native cancellation is connected to React state and existing
body scroll state is restored. A small Tab-boundary handler wraps the dialog's
current controls while the browser handles nested iframe focus navigation.
Backdrop dismissal requires both pointer start and click outside the panel; a
drag starting in the panel does not accidentally close it. Cleanup restores the
actual opener DOM node when still connected, even when play has inserted a recent
row above it. No auth/write/navigation guard implementation changed.

### Evidence and limitations

Production webpack build passed (`/tmp/catalog-artwork-modal-build.log`).
**38 targeted tests passed, 0 failed, 0 skipped**
(`/tmp/catalog-artwork-modal-targeted.log`). Five new browser cases cover:

- blocked provider images, stable square fallback, accessible adjacent names and
  lack of retry/substitution traffic;
- header/footer programmatic-focus rejection while modal is open, keyboard wrap,
  Escape/scroll/focus restoration, backdrop click and drag behavior;
- no iframe before explicit Play, mocked cross-origin game focus, keyboard return
  to close, and focus returning to the original card after a recent row appears;
- Arabic RTL at 320×568, 360×640 and 640×360, close/play sizes and visibility;
- successful image loads (local PNG fixture) do not show a false failure state.

Cross-origin game Escape handling is **not guaranteed**. In the tested browser,
Escape inside the iframe did not close the parent dialog; Shift+Tab returns to
close, then Escape/explicit Close works. The test was corrected to assert this
realistic path, not to claim the parent can intercept arbitrary provider keys.
Native dialog requires a supporting modern browser. Chromium emulation is not
Safari/Firefox/real-touch/screen-reader verification. The provider fixture tests
focus boundaries, not the behavior or security of any real external game.

Manual screenshots reviewed at 360×800 home, 360×640 dialog, and previous
landscape/desktop layouts with provider requests blocked. The fallback removes
broken-image indicators and preserves the existing dark/lime visual system.
Scratch images remain under ignored `.cache/design-audit/`.

### Measured trade-off, not a fabricated speed gain

Local production homepage after this change: **71,424 HTML bytes**, **897,429
referenced external JS bytes**, **168 cards**. Previous follow-up: 58,320 HTML
bytes and 896,926 JS bytes. HTML increases by 13,104 bytes (~22.5%) because each
card now has an artwork wrapper/title class; JS increases by 503 bytes. Failure
SVGs are not repeated in initial successful SSR markup. Versus the original
106,563 HTML / 1,551,385 JS baseline, both are still smaller, but this change is a
resilience/accessibility trade-off, **not another loading-speed improvement**.
No LCP/INP/CLS/CPU or compressed-transfer claim is made.

### Updated scoped design review

Same local catalog rubric, not overall product quality:

| Dimension | Quality | Change / remaining weaknesses |
|---|---:|---|
| Mobile usability | 23/25 | Stable fallback and 44px short-landscape close; physical touch/Safari still untested |
| Accessibility | 17/20 | Native background isolation, opener-node restoration and keyboard tests; real assistive-tech/contrast audit pending, provider-key behavior outside our control |
| Loading/resilience | 14/20 | Graceful artwork errors, no retry waterfall; initial JS remains large and HTML now higher |
| Hierarchy/task completion | 18/20 | Search, full catalog, explicit play and titles preserved; dense home remains |
| Visual consistency | 14/15 | Local decorative fallback replaces broken-image chrome; real provider art/availability not assessed |
| **Scoped local quality** | **86/100** | **Weakness 14/100; warning: not yet a polished-release certification** |

Overall project score remains unassessed. Highest remaining priorities: measured
catalog payload reductions, real-device and assistive-technology checks, provider
art availability and discovery density. No external library/source import was
needed for these changes; no dependency or backend migration was introduced.
A frozen full regression run is in `/tmp/catalog-artwork-modal-full.log`; record
its actual outcome only after completion. Build/code/tests remain unchanged while
it runs. Six pre-existing untracked Studio draft files remain untouched.

Final frozen artwork/modal regression result: **1359 passed, 155 skipped,
0 failed** (1514 tests, 744,567ms), exit 0,
`/tmp/catalog-artwork-modal-full.log`. The five additional browser cases passed
against the matching production build. Skipped deployment/synthetic-fixture tests
remain unverified; this is not a production deployment or a real-device audit.

## Post-merge semantic accessibility and tracing follow-up (PR 506)

Reproducible issues fixed without backend changes:
- Category shelves and the profile preview's pressed-button selector now have
  named `group` semantics instead of labels on generic containers. No extra
  region landmarks or incomplete tab widget were introduced.
- The modal description is keyboard-focusable so long, scrollable text can be
  read without pointer input; existing focus wrapping/restoration is preserved.
- Star ratings expose an image role with their numeric accessible name across
  the profile, review, visitor and game preview surfaces.
- The demo page reads the homepage and category files through separate, fixed
  filesystem prefixes. Its former dynamic project-root join triggered a Vercel
  Turbopack whole-project tracing warning. A local default Turbopack production
  build now passes without that warning; no suppression directive was added.

Validation on matching frozen source/build:
- Production build: passed with dummy Supabase public configuration, 27 static
  pages generated. This does not exercise production credentials or migrations.
- Full serial regression: **1364 passed, 155 skipped, 0 failed**, 1519 tests,
  735,430ms, exit 0 (`/tmp/postmerge-accessibility-full.log`). Includes four new
  semantic/keyboard browser cases and one filesystem-scope regression case.
- Isolated axe-core 4.14.1 scan at 360×800 Chromium, external requests blocked:
  home, game dialog, account, profile demo and about had zero automatic WCAG
  2A/AA/2.1AA violations. The previous generic-container ARIA-name incompletes
  disappeared. Contrast remains **incomplete**, not passed: home 126 nodes,
  profile 10, about 14. Dialog/account had no incomplete rules in this scan.
  Results are local ignored artifacts in `.cache/accessibility-audit/`;
  axe is not a project dependency.

No new overall design score: prior 86/100 remains a historical scoped assessment,
not a rating of the entire product. Real assistive technology, Safari, physical
mobile devices, contrast manual review and production provider behavior remain
unassessed. Production deployment readiness/promotion was not verified by this
local run. No manual deploy, database migration or backend adapter activation.
Six pre-existing untracked Studio drafts remain excluded.
