# Catalog revision fence: isolated SQL experiment

**Draft only; not a migration, deployed API or production fix.** `supabase/drafts/family_catalog_revision_fence.sql` is an optional SQL experiment applied only after the existing family progress and curation drafts in a disposable database. It adds a *new* RPC and does not replace or alter the existing RPC, reader, collector, browser session or demo. The stale-review reproduction using the old path still applies.

## What it tries

A private singleton holds a random change epoch. Statement-level triggers rotate it transactionally after inserts, updates, deletes or truncates of the draft review and catalog tables. A no-op statement also rotates it; rolled-back writes roll back the rotation. The draft RPC returns the change epoch with each nonempty page, in addition to existing catalog/review fields. Later keyset pages must present both the captured catalog epoch and change epoch. If either changed, the RPC refuses the page. The existing curation epoch still fences changes to the catalog state SHA. The RPC checks caller/link/progress scope before evaluating a continuation token, and does not add player suppression filtering to the parent-visible list.

The test `tests/family-catalog-revision-fence-draft.test.js` uses isolated PGlite and fictional rows. It checks a normal two-page chain, withdrawal/reapproval and catalog changes between pages, token rollback, conservative statement-trigger rotation, malformed cursor combinations, basic role restrictions and an unauthorized link. Empty first pages still contain no token and cannot establish an epoch. Tests do not access Supabase, authenticate real users, exercise PostgREST or prove deployed permissions.

## What it does **not** solve

- A change after the last page or after any check can make an already returned/displayed copy stale. A version token, client timer or browser subscription cannot guarantee immediate remote revocation. Define server-side checks at the actual action and an explicit display freshness/revalidation policy; the existing draft action's review check is not a general proof for other actions.
- This is not an immutable, complete or authenticated snapshot across requests. It assumes correctly installed, enabled triggers, the same authoritative database, correct transaction semantics and no privileged bypass. Owners, administrators, replication modes or other unreviewed paths may disable/bypass triggers; UUID collisions are theoretically possible.
- The token says the *set changed*, not who changed what, whether metadata is trustworthy, or whether external content and advertising changed. Its global rotation and error timing can reveal that catalog activity occurred. Review privacy and side channels before exposing such a token.
- A global singleton serializes catalog/review writes and may cause contention or deadlocks when transactions lock the singleton and catalog/review rows in different orders. The draft has no concurrency/load proof. Define and test lock ordering, timeouts, failover, restore, trigger ownership and permissions before considering a migration.
- The mock schema has no authenticated risk/topic assessment dataset. The proposed token does not bind such a dataset unless its actual write paths also update the same revision atomically. Nor does it validate consent, guardianship, age, completeness, independent review or game safety.
- A short empty first page cannot communicate the epoch; loss of link/authorization and a genuinely empty catalog must not be silently conflated. A client must discard partial pages on any error and not infer an empty approved catalog.

## Before any integration proposal

Independently review the data/consent model and observable version semantics; inventory **all** write paths, grants, owners, triggers and database isolation behavior; design end-of-collection and action-time authorization and review checks; validate cross-account privacy and timing; run concurrency/deadlock tests on disposable PostgreSQL plus authorized PostgREST integration; and agree a migration/rollback plan with current schema state. No Supabase plan upgrade or entitlement bypass is authorized. No code in this experiment should be connected to real family data before these gates are reviewed.

## PostgreSQL concurrency finding

`tests/family-catalog-revision-fence-concurrency.test.js` uses a disposable PostgreSQL cluster (opt-in via `FAMILY_TEST_PG_BIN`) and multiple real connections. Under READ COMMITTED, an uncommitted withdrawal is not visible to another reader; after commit, a continuation using the old token is rejected. A REPEATABLE READ transaction begun before the withdrawal can still retrieve both pages from its old, internally consistent snapshot after the withdrawal commits. This is expected MVCC behavior, but it demonstrates that the fence is **not** a current-revocation guarantee.

The same test deliberately constructs opposing lock order: transaction A modifies a review (acquiring the shared change-state row), transaction B modifies a catalog row (then waits for that state row), and A then modifies B's catalog row. PostgreSQL detects a deadlock and aborts one transaction with `40P01`. This is a real risk of the draft's shared-row trigger design under that access pattern, not evidence that a particular production operation currently follows it. **Do not deploy this design as written.** Any replacement needs a reviewed write/lock protocol, concurrency testing across all actual mutation paths, operational handling for aborted transactions, and a separate freshness design. The test does not access or model the deployed database.

## Cooperative lock experiment (not a fix)

`supabase/drafts/family_catalog_writer_protocol.sql` adds only an owner-invoked experimental function that locks the singleton at transaction start. It grants no client or service role permission and is **not called by any existing writer**. The disposable PostgreSQL test shows that, in a controlled sequence where both writers acquire this lock *before* touching either table, one waits and both writes complete sequentially. This does not establish safety for all transactions or remove contention.

The same test shows two counterexamples:

1. If one transaction holds a catalog row before attempting the proposed prelock while another holds the prelock and waits for that row, PostgreSQL detects a `40P01` deadlock.
2. More concretely, the existing **draft** `game9k_sync_progress_catalog` takes the catalog-state row before writing catalog rows. If an experimental prelocked writer then requests that state row while sync waits on the change-state trigger, the two transactions can deadlock. This test uses that actual checked-in draft function, not the deployed system.

Therefore adding the prelock function or invoking it in just one flow would not make the revision fence safe. Before any proposal, inventory all writers (including definer functions, service/owner paths and multi-statement transactions), define a compatible global lock order **before the first conflicting lock**, design enforcement/cutover and evaluate deadlock/timeout/rollback handling. The new token also does not resolve stale snapshots after a page or freshness, privacy, and consent issues. No privileges or live schemas were changed.

## Writer and cutover inventory (repository drafts only)

A local source review identified at least these paths; it is not an inventory of a deployed database, inherited grants, external jobs or privileged operators:

| Path | Relevant behavior and ordering in checked-in code |
| --- | --- |
| `game9k_sync_progress_catalog` in `family_progress.sql` | `SECURITY DEFINER`, granted to `service_role`; locks catalog state first, then inserts/updates catalog rows. The generic `lib/progress-catalog-sync.js` accepts a caller-supplied `applySnapshot`; it is not proof a particular job is deployed. |
| `game9k_admin_decide_family_review` in `family_curation_admin.sql` | `SECURITY DEFINER`, granted to authenticated callers; validates admin membership, then takes catalog-state/catalog/intent/review locks and inserts or updates a review and audit record. `lib/family-curation-admin-actions.js` is an adapter for that draft. |
| Catalog deletion / cascading references | Owner or other privileged maintenance can delete catalog rows; draft review and admin intent foreign keys cascade. Disabled triggers, replication, DDL, restores and direct privileged operations require separate review. |
| Catalog-state changes | Sync updates the singleton state; the curation draft rotates its curation epoch. The new change-epoch trigger is on review/catalog tables, not the catalog-state table, so both epoch checks are required. |

`tests/family-catalog-writer-cutover-draft.test.js` demonstrates with fictional PGlite roles that revoking direct table DML does **not** stop the existing definer admin decision or service sync from writing, and neither caller can execute the proposed helper directly. Revoking the old RPC EXECUTE grants in the disposable fixture breaks those workflows; it does not redirect them to coordinated replacements. The test also exercises a cascading catalog deletion. It does not inspect live grants, owners, role membership or real PostgREST behavior.

A cutover would require an approved replacement protocol for *all* writers, compatible lock ordering, coordinated grants and in-flight requests, and tests for privilege inheritance, `PUBLIC`, owners, service roles, definer functions, direct SQL, restores and privileged bypasses. Altering a helper or revoking one surface alone is not sufficient; do not apply these SQL drafts to a live project.

### Existing draft functions versus a partial cutover

The disposable PostgreSQL test now also exercises `game9k_admin_decide_family_review` and `game9k_sync_progress_catalog` from the checked-in drafts. For two controlled orderings **without** the new prelock, a decision that wins commits before sync, while a sync that wins causes the waiting decision to fail against its stale catalog epoch. This is evidence for those exercised orderings only, not proof that all existing operations are deadlock-free.

The test then models a **hypothetical partial cutover**: a privileged wrapper first takes the new prelock and invokes the unchanged admin decision, while the unchanged sync has already taken the existing catalog-state lock and is waiting on the change-state trigger. The actual draft functions then produce a `40P01` deadlock. The wrapper is only test code: it is not installed, granted or proposed for deployment. This shows that inserting a new lock into just one flow can invert the existing order; a complete lock/permission/cutover design and further review remain necessary.

### Two cooperative test wrappers

`supabase/drafts/family_catalog_cooperative_wrappers.sql` adds **owner-only disposable-test wrappers**, not public RPCs: each takes the experimental lock before invoking the existing sync or admin decision. In two controlled PostgreSQL orderings where both writers use these wrappers, the second waits before taking catalog/review locks; a winning decision can complete before sync, and a winning sync makes the captured decision stale. The test checks that `authenticated` cannot execute the test sync wrapper.

This is a feasibility observation, **not a safe cutover or production implementation**. The old RPCs and privileged SQL remain callable in the test and can bypass the protocol; previous tests demonstrate a mixed old/new path can deadlock. Wrapper owner privileges in the fixture do not model actual Supabase identities, grants, role inheritance or deployment. A transaction could already hold another conflicting lock *before invoking* either wrapper, and acquisition before authorization can introduce denial-of-service or contention concerns. No audit of all writers, nested functions, maintenance, auth checks or in-flight requests has been completed, and no throughput, recovery or real PostgREST behavior has been established. The separate stale-read problem remains. Do not deploy these wrappers or treat their serialization test as a safety guarantee.

### Local lock-wait timeouts

The disposable PostgreSQL test also holds the proposed singleton lock while each test-only cooperative wrapper encounters a server-side `lock_timeout` on its **first** lock (`55P03`). After rollback, the test checks that catalog state, change epoch, review, review intent and review-history count are unchanged. This establishes only that these particular direct SQL attempts, observed failing before entering the old function, made no changes in the isolated fixture.

It does **not** imply that a client-side timeout, disconnect or generic HTTP error means no transaction committed: a response can be lost after commit or an earlier request may still be running. Do not silently retry, claim attribution from a later snapshot, or infer a safe production recovery strategy from this local case. It also does not remove availability/DoS concerns from serializing all writes on one lock.

### Withdrawal after the terminal page

The disposable PostgreSQL test fetches a complete, epoch-matched two-page chain, then withdraws one first-page review. The already returned local array still contains the old item; a new first-page read omits it and carries a changed change epoch. The existing draft recommendation mutation rejects the old review revision. This deliberately demonstrates that page-to-page fencing alone cannot remove a previously returned copy, keep a display current, or make every later action safe. It is not a real browser, Supabase or a guarantee about any other action endpoint.

### SDK-shaped local composition

`tests/family-catalog-revision-fence-sdk.test.js` exercises the new draft RPC with the installed Supabase JS request builder, a fictional intercepted HTTP transport and disposable PGlite. A **test-only**, two-page harness publishes a completed nine-item chain in the unchanged case, then hides it on refresh and exposes only `unavailable` when a withdrawal between pages causes the fenced second call to fail. It checks that both epochs are passed with the cursor and no first-page subset is published. This harness is not the existing client, a general-purpose collector, or production code. It does not authenticate a real user, exercise PostgREST, handle all possible inputs, solve a withdrawal after the final page, or validate real database deployment.

## Sequence counterexample

A PostgreSQL sequence by itself is **not** a substitute for the transactional change row. `tests/family-catalog-sequence-counterexample.test.js` demonstrates in a disposable cluster that a writer can allocate a sequence value while its review withdrawal is still uncommitted. Page one then sees the new sequence value but the old review; the writer commits; page two sees the same sequence value. A comparison would incorrectly accept a chain containing the withdrawn item. A rolled-back write can conversely advance the sequence without a committed review change, causing a spurious invalidation.

This is a counterexample to using `last_value` as a standalone commit/snapshot token, not an assessment of every design that uses sequences as identifiers alongside a correctly designed transaction protocol. No sequence-based API or production SQL has been added, and this test does not touch Supabase.
