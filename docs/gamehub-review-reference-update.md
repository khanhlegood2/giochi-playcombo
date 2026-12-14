# Review reference follow-up — player and parent perspectives

## Source inspected

Repository: https://github.com/xuankhanh1612/gamehub-backlog

Pinned follow-up commit: `ba77ee97e6e8f093b0e7f98d8f6ffebdb6743ab7`.
This supplements, rather than silently replacing, the earlier reference review
at `369f049423bd0703f859050721a04027d947eefe`. Inspected locally with `git show`:

- `prisma/schema.prisma`: `AuthRole` contains `USER` and `ADMIN` (permissions,
  not parent/player identity). User fields include independent
  `isProfilePublic` and `areReviewsPublic` booleans. Review has 1–5 star intent,
  text, timestamps and game-source columns for IGDB and PlayCombo. These are
  schema/code observations, not validation of deployed database constraints.
- `src/components/review-card.tsx`: current card chooses anonymity based on
  `areReviewsPublic` with an older-payload fallback to profile visibility;
  includes edit/delete/report controls, status retrieval and text expansion.
- `src/components/review-form.tsx`: rating validation is shown inline; async
  submission state disables controls. A reference UI is not proof of server
  authorization, idempotency, retry safety or absence of race conditions.

No parent/player field was present in the inspected User schema. Do not
interpret ADMIN as a verified parent or copy its permissions into a self-declared
role. No source code was copied for this follow-up; the new labels and JSX are
local implementation. Existing third-party attribution remains in
`docs/third-party/gamehub-backlog-MIT.txt`.

## Adaptation in our disposable preview

- Keep our own catalog; no IGDB API or upstream game-ID dependency is added.
- Give the two explicitly fictional sample reviewers distinct player/parent
  labels. Both labels explicitly say **self-declared**, with a shared warning:
  family relationships are not verified and personal reviews are not safety
  certification or age ratings. This is not a child-safety recommendation or
  a family-account linkage feature.
- On simulated visitor review cards, show the current declared role **only
  when the sample profile is public**. Do not expose the private role merely
  because reviews remain public. With a private profile, retain the review,
  stars and author name, but omit the role and role-help elements entirely.
- A role edit changes this local presentation; it is not a historical assertion
  of which role an author held when reviewing. No role snapshot, verification
  badge, ranking, parent-only permission, filter or aggregation is introduced.
- Do not adopt the source's separate private-review switch without a new product
  decision: our agreed rule remains reviews public with author name even when
  the profile is private. The visitor view remains an in-memory projection,
  **not** privacy enforcement.

## Verification and limits

Browser tests cover both fictional labels, their shared accessible explanation,
public parent review, switching to player without changing the review, then
private-profile role omission while review/name remain, across all twelve
preview languages at narrow width. Non-local requests are blocked and no writes
are observed. Existing report-keyboard and visitor regression tests still apply.
Translations, assistive-device behavior, server-side minimal projections,
moderation and privacy require independent review. No SQL, grant, migration,
auth integration, real report or live Supabase/Vercel change is included.
