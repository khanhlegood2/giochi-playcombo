---
name: progressive-loading
description: Apply to every route, component and data-loading change in this repository. Deliver useful ready content first; isolate slow reads and optional heavy code without weakening security or write recovery.
---
# Progressive loading — project-wide

1. Read root AGENTS.md, package/config and installed framework documentation. Map the critical path before changing it: server waits, JS/data bytes, DOM size, images, route prefetch and auth. Capture a reproducible production-build baseline; do not call a skeleton a speed improvement.
2. Render header, title, navigation and ready content immediately. Use route `loading.js` and scoped Suspense/dynamic boundaries for independent slow sections. Do not wrap the entire screen in one `Promise.all`/spinner when sections can render independently. Start independent authorized reads concurrently; retain dependencies where authorization, ordering or consistency requires them.
3. Load optional large dialogs, editors and locale datasets on demand. Keep small critical controls eager. Avoid serial import/data waterfalls, module-wide private caches and unnecessary route prefetch on mobile. Bound initial lists; preserve full search/category/pagination reachability. Do not remove content to fake a fast metric.
4. Every asynchronous section needs meaningful localized loading, success/empty/error and recovery states. Reserve dimensions, keep navigation/close/back available and give focus a stable destination. Ignore late responses after identity, selection, locale or lifetime changes. Do not announce loading forever or falsely announce failure before a translation finishes loading.
5. Abort is not rollback. Never auto-retry writes, bypass RLS, move a write into an effect for performance, or make unsafe private/auth content visible while loading. Keep existing expected-user checks, navigation guards and uncertain-write recovery intact. GET/import retries are distinct from writes; do not guarantee a failed JS chunk can recover without a page refresh.
6. Test with a production build and a blocked/delayed optional chunk or read: ready content and dismiss/navigation still work, latest selection wins, failures are scoped, no unrequested writes occur. Test mobile and RTL, keyboard, reduced motion and malformed/empty states. Measure bytes, DOM and timing separately; include environment and compression/caching assumptions. Never invent Lighthouse/CWV or deployed speed numbers.
7. Run targeted tests and relevant regression suite; report changes, measurements, remaining bottlenecks and any skipped coverage. See docs/performance-and-design-audit.md for the latest measured scope. No deployment, migrations, upgrades or paid staging bypass without authorization.

## Regression lessons from the catalog/workspace pass

- Keep already available source content visible while a translation chunk loads.
  Loading optional enrichment must not blank ready data. Maintain validated source
  language/provenance on fallback, including Vietnamese without a translation.
- Scope async state to both selection identity and locale, not locale alone; guard
  the render before the next effect as well as late promise completions.
- A dynamic import fallback is not an error boundary. Handle an import rejection
  locally with an explicit recovery action. Do not catch arbitrary mounted editor
  errors and reset/remount a flow with an uncertain write. Do not auto reload.
- Freeze code/tests/build for a full regression run. Editing a late-loaded browser
  test while the suite uses an earlier build can produce misleading failures.
  Rebuild, rerun targeted checks, then run the matching immutable full suite.

Provider artwork can fail before hydration attaches onError: check a mounted
image's complete/naturalWidth as well as its error event. Keep its reserved ratio,
retain the adjacent game title as the accessible name, and show a small decorative
fallback without retry loops or third-party fallback requests. Render per-card
fallback vectors only on failure; measure any added SSR wrapper markup honestly.
