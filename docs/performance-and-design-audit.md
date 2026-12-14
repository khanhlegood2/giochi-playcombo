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
