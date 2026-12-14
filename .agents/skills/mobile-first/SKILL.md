---
name: mobile-first
description: Required for all project UI changes. Optimize phone browsing and instant game discovery first, then progressively enhance tablet and laptop without copying Poki branding or claiming measured parity.
---
# Mobile-first — project-wide

Audience: phone users browsing/playing casual games and parents reading reviews. Take Poki as a usability reference (fast discovery, compact art-led catalog, easy play/back), not a template, logo, dataset or performance certification.

- Design/test 320, 360, 390 and 430 CSS-pixel widths before 768/1024/1440. Base CSS is phone-friendly; add tablet/desktop enhancement. Avoid forcing users through a desktop hero/sidebar before reaching search/play. Do not hide essential text/actions solely to fit.
- Touch targets aim at least 44×44 CSS pixels, with spacing; no hover-only controls. Inputs should avoid iOS focus zoom (normally 16px). Account for safe areas, virtual keyboards, long titles, translated labels and Arabic RTL. Preserve visible focus and logical reading/tab order.
- Keep useful content visible while heavy sections load; avoid eager offscreen images, oversized initial DOM and speculative multi-route downloads on constrained networks. Give images explicit dimensions/aspect ratios and appropriate priority only to likely LCP imagery. No autoplay embeds or expensive motion before intent.
- Use minmax(0,1fr), min-width:0, wrapping and responsive spacing. Verify document scrollWidth <= viewport width without masking actual overflow using global clipping. Keep game canvases/iframes accessible and usable with fullscreen/back. Do not assume every external game itself is responsive.
- Test scrolling, orientation, slow optional chunks, loading/error/empty states, keyboard and reduced motion on a real device when available. Browser emulation is evidence of layout only, not proof of touch, Safari, accessibility or device performance.
- Capture route/viewport/locale/state for evidence; record remaining weaknesses through design-quality. Do not silently replace existing design, auth flows or user privacy decisions.

## Regression lessons

When adding intrinsic image width/height, keep responsive CSS `height:auto` (or
an intentional fixed box with object-fit); inspect the actual bounding rectangle
at phone widths, not only the declared aspect-ratio. Test short landscape dialogs
as well as portrait: close/play, scroll access to the full description, focus
containment and restored opener focus. CSS reduced-motion alone cannot override
an explicit JavaScript `scrollBy({behavior:'smooth'})`; select instant behavior
when the media query requests reduction.

For dialogs prefer a native modal (`showModal`) where supported and styled to the
existing design: it isolates the page background, unlike aria-modal alone. Test
Tab/Shift+Tab, programmatic focus attempts to header/footer, explicit close,
Escape, backdrop click versus drag, restored scroll and the actual opener node.
If playing inserts a recent-games row, a positional `first()` locator no longer
identifies that opener. Cross-origin game keys cannot be intercepted reliably;
verify a keyboard path back to the close control, not a false universal Escape
promise. Native dialog/browser support and real screen readers still need review.
