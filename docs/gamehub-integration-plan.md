# GameHub profile and review integration

Reference: [xuankhanh1612/gamehub-backlog](https://github.com/xuankhanh1612/gamehub-backlog), commit `369f049423bd0703f859050721a04027d947eefe`, MIT license; a copy of its copyright and permission notice is in `docs/third-party/gamehub-backlog-MIT.txt`. The reference uses NextAuth, Prisma and IGDB integer IDs. This project uses Supabase auth and a locally built Game9K catalog, so its backend cannot simply be copied as-is. The settings page redirects unauthenticated visitors to sign-in; its authenticated appearance was reviewed from source rather than a logged-in session.

User decisions: public profiles and public reviews by default, with a private profile option; when the profile is private, reviews remain public with the author name; player/parent is a self-declared label, not family-link or identity verification; requested feature scope includes ratings, written reviews, and game status like the reference. The planned audience is 13+. A privacy choice must not claim to have been saved or enforced without a confirmed backend write. Moderation, reporting, abuse prevention, account deletion and clear disclosure that reviews remain public when a profile is private require review before public launch.

`/gamehub-profile-demo/` is a fictional, local-state-only visual and interaction prototype using the distinct URLs from the Game9K homepage and checked-in `src/` category catalogs (currently 5,191 distinct URLs from 6,564 entries), not IGDB. It is not a profile or settings page for real users, does not authenticate, does not persist reviews or settings, and must not be used for personal information. The reference profile has Games/Reviews tabs, four status categories, counts and a public/private profile setting; the prototype adapts that structure to the existing Game9K UI and its local catalog. Nothing is wired into the game dialog or production account.

## Remaining work

- Establish a server-authoritative, collision-safe and durable local game identity and a trusted catalog sync: current generated `id` values and exact URLs need a migration/change strategy; the preview catalog is generated from local files at build time only, not a trusted registry; the browser cannot authorize arbitrary game IDs. Never depend on IGDB.
- Implement persistent profiles (unique usernames, display name, bio, public/private visibility and self-declared role) bound to verified Supabase users. Private profiles and associated records need server-side authorization and race/revocation testing; never expose emails, auth metadata or private rows.
- Implement one review and one game-status row per user/game, ownership-safe create/edit/delete, server-side validation, concurrency and ambiguous-write handling. Enforce the chosen rule that reviews remain public with the author name for private profiles, without exposing other profile fields; communicate it before publication.
- Implement public profile `/user/[username]/`, authenticated `/user/settings/`, game-level review UI and game status, with localized text, accessibility, mobile layout, real empty/error/loading states and abuse reporting/moderation. No fake success when backend is unavailable.
- Verify local and real PostgREST integration, RLS/authz, profiles involving minors, retention/deletion, trusted catalog synchronization, username changes, data migration, and Vercel/Supabase migration history. No production database writes are performed by the prototype.

An inert SQL/profile/review/status and fenced-review experiment now exists in `supabase/drafts/gamehub_profiles_reviews.sql` and `supabase/drafts/gamehub_review_fence.sql`, with unwired adapters and local tests. All client grants remain revoked. See [the storage experiment](gamehub-storage-experiment.md) for the privacy contract, the explicit unfenced-writer counterexample, and release blockers. It does not enable real accounts or reviews.

The offline [local catalog identity experiment](gamehub-catalog-registry-draft.md) checks reviewed UUID/URL alias histories and reports unmapped games; there is no approved registry or trusted database synchronization yet. The current review SQL draft cannot represent its aliases and must not be synchronized from it.

The disposable public-games pagination experiment and its privacy/snapshot limitations are described in [the storage experiment](gamehub-storage-experiment.md). It is not a production profile or a trusted game resolver.

A separate disposable per-game review pagination experiment is documented in [the storage experiment](gamehub-storage-experiment.md), including its cursor linkability and snapshot/privacy limitations. It is not a release-ready public review API.

A disposable report/hide experiment and a demonstrated delete-and-recreate bypass are documented in [the storage experiment](gamehub-storage-experiment.md). It is not effective moderation and must not be deployed.

A follow-up disposable hold experiment closes the tested delete/recreate path only after a successful hide; PostgreSQL also demonstrates a deadlock and a delete-before-hide race. See [storage experiment](gamehub-storage-experiment.md); it is not production moderation.

A further local case and cooperative lock-order experiment narrows the tested delete-before-hide gap but has no evidence or appeals and can hide newer unrelated content; direct writers still deadlock. See [storage experiment](gamehub-storage-experiment.md). It is not release-ready.

The profile demo's Reviews tab includes a fictional report interaction with two fabricated reviews, fixed reason choices, explicit simulated-only confirmation, keyboard focus handling and no text field or report network request. Its state resets when leaving the section or reloading; it is **not** connected to the report/moderation SQL, Supabase or actual users and does not notify moderators. The sample copy supports all twelve interface languages. Real reporting still requires the release blockers above.

The profile demo also offers **Try a sample game page**: a local catalog search, a selected game's sample status/rating/review, and fictional community report examples. It uses exact URLs solely to match in-memory samples; this is not the real game dialog, a canonical ID or an authoritative catalog. Switching games keeps each sample record separate, refuses a duplicate add instead of silently overwriting it, and prevents changing the game while editing. The samples reset on reload; simulated reporting resets on changing the viewed game. No actual game review, report, account or privacy setting is persisted or sent. All twelve interface languages are provided. All translations and consent/privacy wording need human review before any real use.

The preview also announces no game-search matches without changing the selected game, restores keyboard focus on return/cancel, distinguishes report buttons by sample author and isolates mixed-direction game names. Browser tests cover all twelve languages, including Arabic RTL and switching languages during a report; this is not a substitute for a complete accessibility or translation audit.

The local profile preview now has a **View as a visitor** simulation. A private sample profile omits the sample username, biography, role and game-status list from the rendered visitor section; rated sample reviews still show the chosen display name. A public sample profile shows its sample profile fields and game-status list. With no reviews, the private sample author name is not rendered in that section. This is a client-side projection of already-local state, **not** an authentication boundary, real public profile, RLS test, delivery-time revocation or evidence of privacy. The underlying state remains in the same browser, and no account, report or real review is sent or saved. Browser tests exercise both visibility settings, including the selected public-review attribution rule, escaping of review text, and all twelve UI languages. Translation and accessibility review are still required before real use.

The demo is marked `noindex, nofollow` (an advisory crawler instruction, **not** access control). Its cards use a generic local placeholder rather than requesting third-party game artwork, to avoid contacting image hosts merely to view sample records. Exact game URLs already present in the public catalog are still passed to the browser for in-memory matching; this is not an identifier, secrecy or authorization guarantee. A merge can publish the preview route depending on deployment configuration and does not activate the inert SQL drafts.

In the in-memory add form, a game must be explicitly chosen (unless entering from a specific sample game page). Changing the search clears the pending choice, so an unrelated previously selected game cannot silently receive the sample review. The select's native required validation and the save handler both reject an empty choice; these are demo UX checks, not authorization or catalog identity validation.

A sample opinion requires a star rating on save; otherwise it would be silently hidden from the review lists. Status-only records remain possible without an opinion or rating. This is a demo rule, not a decision about future production validation or moderation.

Removing an in-memory sample game now requires an inline confirmation explaining that the sample status and review are also removed. Cancel/Escape returns focus to the initiating control; confirmation returns focus to the games control and announces the result. This only affects local demo state, not actual game or review deletion; no retention, undo, or production deletion semantics are implied.

### Unwired auth-context experiment

`lib/gamehub-auth-context-draft.js` is a local, unwired identity-context experiment for the existing read/write adapters. It subscribes before verification, synchronously invalidates on each auth event, ignores event/session user payloads, then calls a supplied user-scoped auth client's `getUser()` outside the callback. Each refresh has a local deadline, a monotonic context revision, cancellation and stale-response checks. It returns only `{verified, userId, revision}` to the adapters, never email, access tokens or user metadata. Auth changes cancel in-flight reads and turn already-dispatched writes into **unknown**, not success or an automatic retry. A disposable SQL test also verifies that the experimental profile RPC rejects an expected user that differs from `auth.uid()`, even if the browser has not received an account-change event.

This is **not a production auth provider or a security boundary**. Its `verified` flag means only that the injected client returned a syntactically valid user with no error; a fake/compromised client can lie. Server-side token verification, RLS, `auth.uid()` checks and authorization for each operation remain essential. The test's in-process bridge is not PostgREST, and temporary test grants are not deployed. Auth revocation or changes on another device may remain undetected until a notification or explicit revalidation; the local deadline only stops waiting, it cannot ensure the network request or an already-dispatched write was canceled. There is no JWT-expiry scheduler, cross-tab/visibility lifecycle, route or UI integration, confirmed write receipt, retry/recovery policy, privacy/delivery-time revocation guarantee, or real Supabase end-to-end test. No tokens are persisted and no production SQL/grants are changed. Do not wire this to real accounts until these issues and the catalog/moderation blockers are reviewed and addressed.

### Preview opinion length and validation feedback

The in-memory editor now shows a localized 2,000-code-point opinion counter,
linked to the textarea with `aria-describedby`. It deliberately counts Unicode
code points, not graphemes: `😀` counts as one, `e` plus a combining accent as
two, and `👩‍💻` as three. The browser's existing 4,000-UTF-16-unit cap remains
only an input guard; the submit validator enforces the 2,000-code-point limit.
Over-limit text is marked `aria-invalid`, blocked on submit and focused for
correction. An opinion without stars focuses the rating selector; attempting
to add a duplicate record focuses the game selector. No content is sent,
persisted, automatically truncated or normalized. These are preview affordances,
not server-side validation or production accessibility approval. Browser tests
cover the exact emoji boundary, errors/focus, local-only requests and all twelve
languages at narrow width; translations still require human review.

### Preview profile field validation

The local settings editor uses `gamehub-preview-profile-validation.js` to
validate before replacing the in-memory profile. It trims the name/username,
requires a visible name (at most 80 Unicode code points), rejects malformed
surrogates, NUL, name controls and directional formatting, and rejects names
composed only of whitespace/default-ignorable characters/combining marks.
It retains meaningful joiners/combining marks inside otherwise visible names;
it is not a confusable/spoof detector or proof of a person's identity. Usernames
remain 3–30 lowercase ASCII letters/digits/hyphens, alphanumeric at both ends,
with `settings` reserved. Bio remains at most 500 code points. Self-declared
role and boolean visibility are also checked; neither verifies age or family.

The first invalid name/username/bio field receives focus, `aria-invalid` and
an `aria-describedby` link to localized guidance. Edits clear the previous
error; leaving and reopening settings restores the last valid local profile.
Tests cover malformed/invisible text, multilingual names and emoji boundaries,
focus/error relationships, local-only requests and twelve narrow-screen locales.
No account or server was changed. The older SQL draft has different Unicode
rules (notably invisible-only marks); **this helper does not establish SQL/client
parity or server validation**. Reconcile and independently review Unicode,
privacy, accessibility and translations before any production integration.

### Preview report disclosure keyboard behavior

The fictional report trigger exposes `aria-expanded` and, while open, an
`aria-controls` reference to the active inline section. Clicking it again
cancels instead of clearing the selection in place. Escape from the section
cancels, clears the sample reason and restores focus to that author's trigger;
composition-key Escape is ignored to avoid interrupting IME input. Switching
to the other author's sample closes the old section and starts a fresh reason.
A simulated submission still focuses its local status notice and disables the
completed sample trigger. This is an inline disclosure, not a modal dialog:
focus is not trapped. Browser tests cover both authors, keyboard activation,
composition Escape, radio/cancel-button Escape, repeat clicks, reason reset,
control-target relationships and completed state across all twelve narrow-screen
locales, with non-local requests blocked and no writes observed. This does not
constitute a screen-reader audit, moderation workflow or real reporting service.

### Preview navigation and review error relationships

Opening local settings now focuses its programmatically focusable heading,
which also names the settings region; returning restores focus to the settings
trigger. Review validation uses one inline alert (`hub-review-error`) referenced
by the field with the error: the game selector for duplicate records, rating
selector for opinions without stars, or opinion textarea for the length error.
The textarea keeps its separate counter description when an error is added.
Correcting a field removes its stale error reference; cancel removes the editor
and returns to the active profile tab. Profile success status renders only for
actual local sample saves, not a blank parallel status during a validation error.
Settings role/visibility controls now also have field refs and error relationships
for the validator's defensive invalid-value branches (these are not reachable by
normal select options). Browser tests exercise settings keyboard entry/return,
region naming, rating/length error descriptions, cleanup and cancel in all twelve
narrow-screen languages without remote requests or writes. Real assistive-device,
translation and privacy review remain necessary; no production authorization or
persistence is added.

### Saved records and profile presentation filters

`gamehub-preview-filter.js` now shares the displayed-title/status predicate
between the local list and successful-save visibility handling. If a saved
sample would be hidden by the current profile search or status filter, both
filters reset to show all games. Filters that still match the saved sample are
preserved exactly, including the typed search spelling/spacing. Cancellation,
invalid input and duplicate-record rejection do not change filters or records.
The existing save status/focus and count behavior is unchanged. This applies
also to the remembered profile filters when editing from the sample game page;
it does not change that page's independent picker. It is local UI behavior,
not a backend query, persistence, catalog mapping or authorization rule.
Unit tests cover status/title matching and browser tests cover hidden additions,
visible edits, status-change disappearance, invalid-save/cancel preservation,
focus and local-only requests across all twelve narrow-screen languages.

### Player/parent review perspective follow-up

See `docs/gamehub-review-reference-update.md` for the pinned upstream re-review
and explicit product differences. Sample report cards now distinguish fictional
player and parent reviewers with self-declared labels and a non-certification
warning. Simulated public visitor reviews can show the profile's current role;
private profiles do not disclose that role while reviews/name remain visible.
This is local presentation only, not a new backend field, verified family role,
age-suitability rating, parent permission, historical role record or production
privacy protection. Twelve-language copy still requires human review.

### Visitor long-review reading

Visitor review text now has a localized, per-review expand/collapse disclosure.
The collapsed preview shows at most 500 Unicode code points or five logical
lines, while expansion restores the exact original local text. The button names
the game and has `aria-expanded`/`aria-controls`; keyboard focus stays on it.
No control appears for short text. Reentering visitor view or replacing text
resets expansion. The profile owner editor and sample game summary are unchanged.
See the follow-up in `gamehub-review-reference-update.md` for source inspiration,
code-point versus grapheme limits and why truncation is never privacy/redaction.
Unit tests cover Unicode boundaries and CRLF/CR/LF; twelve-language browser tests
cover keyboard, DOM relationships, short/long cards, escaped HTML-looking text,
private-profile role omission and no external requests/writes.

The separate `gamehub_review_role_projection_experiment.sql` now tests the
public-role/private-role-omission rule in disposable SQL as well as the UI.
It is unwired and deliberately does not alter older adapters' response schemas.
See the storage experiment: real PostgreSQL still exposes old public roles from
an old transaction snapshot after privacy/deletion, so this is **not** a solved
production privacy boundary or deployable API.

The role-projection follow-up also has a pure strict parser in
`lib/gamehub-review-role-projection-draft.js`, tested against disposable SQL
results. It rejects extra/private-shaped fields and returns frozen minimal
objects, but remains unwired: a correctly shaped stale public role still passes.
Do not substitute schema validation for authorization, snapshot freshness,
review/game binding or privacy revocation. Existing read adapters are unchanged.

### Delete a review without removing its game/status

The local owner's Reviews section now offers a separate **delete sample review
only** action. Its confirmation explicitly removes stars/opinion while keeping
the sample game and its current played/playing/planned/dropped status. The old
Games-card delete action is unchanged and still removes the entire local record.
The shared inline confirmation receives separate twelve-language review-only
copy, so its consequence is not confused with game removal. Cancel or Escape
makes no data change and returns focus to the trigger. Confirm resets only the
target record's `rating` to zero and `opinion` to empty; other records and status
are preserved. Focus moves to the still-present active Reviews tab, including
when the last review disappears. A distinct local status notice states the
retained game/status. Starting another edit clears old deletion notices.

Browser tests cover cancellation, Escape, focus, two independently rated games,
review counts, deleting the last review, retained status filter membership,
zeroed editor values and absence from the simulated visitor reviews while the
game remains in the public sample list, across all twelve narrow-screen locales.
No external request/write is made. This is not a real review deletion, erasure
receipt, moderation action or database operation. Reload still resets all local
samples. Real deletion semantics, retention, moderation evidence, concurrency
and uncertain-write recovery remain blockers documented in storage experiments.

### Review-only removal on the sample game page

The sample game summary now reuses the review-only confirmation and the same
local record update as the owner's Reviews tab. A rated record offers removal;
a status-only or missing record does not. Confirm clears only its rating/text,
keeps the selected game and status, removes the now-inapplicable delete button,
and focuses a localized status notice in the game summary. Cancel still returns
to the trigger. Changing the selected game remounts the keyed confirmation, so
an open confirmation for another game cannot carry into the new selection.
Changing selection clears the old result notice. Editing the retained record
shows the original status, zero stars and an empty opinion. Profile game/review
counts update from the same in-memory record state. Twelve-language narrow-screen
browser tests cover cancellation, game switching with an open confirmation,
result focus, target scoping, retained editor/status values, other review text
and profile counts with no non-local requests or writes. No real deletion,
erasure guarantee, backend authorization or cross-tab concurrency is introduced.

### Return context for edits opened from Reviews

The local editor now records Reviews as a separate entry origin, rather than
conflating it with a Games-card edit. It still opens in the Games area, with the
same locked game identity and validation. Cancelling returns to Reviews and
focuses that tab without changing the saved rating, opinion or status. A valid
rated save returns to Reviews and focuses the local save status; a valid save
with zero stars and empty opinion instead shows Games, where the retained
status-only record is visible. Validation errors do not navigate or update
records. Existing edits from Games or the sample game page keep their prior
return behavior. Twelve-language browser tests cover unsaved edits, cancellation,
rated saves, invalid zero-star opinions, successful conversion to status-only,
counts, retained status membership and focus with no non-local requests/writes.
These remain local UI semantics, not database write confirmation or recovery.

### Visitor title and star filtering

The simulated visitor review section now supports case-insensitive,
outer-whitespace-trimmed game-title search combined with an exact 1–5-star
filter. It filters only the local `rating > 0` review set: no query is made to
an API and no private profile fields, role, bio or status are search inputs.
The localized result count is shown as matched/total **sample reviews**, not a
site-wide total, and changes in a polite status region. A distinct message
handles no matches without implying that the underlying reviews were removed.
The clear button resets both filters and focuses the search field. Controls
are absent when there are no sample reviews; leaving/reentering visitor view
resets their component-local state. Filtering does not alter saved records,
ratings, profile filters or counts outside this section. A review hidden and
then remounted starts collapsed, consistent with the existing text disclosure.

Twelve-language narrow-screen browser tests cover the zero-review case, every
star option, combined search/star matches and misses, trimmed mixed-case search,
result counts, reset/focus, private-profile metadata omission and remount reset.
Existing long-text and reviewer-role regression tests also pass. Translation,
assistive-device and real privacy review are still needed. This is not server
search, public pagination, completeness proof or production privacy enforcement.
