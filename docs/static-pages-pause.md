# Static GitHub Pages deployment paused

The `pages.yml` workflow publishes the legacy static homepage (`index.html` and related files), not the Next.js/Vercel application. Its automatic push trigger is removed and its deployment job is explicitly skipped even on a manual dispatch. The workflow was also disabled in GitHub Actions when this pause was applied. Catalog maintenance is unaffected. Disabling the workflow does not unpublish the previously deployed Pages site, stop a run already in progress, or disable Vercel deployments; verify those separately if needed.

To resume intentionally, review the current site and deployment settings, remove the `if: ${{ false }}` guard, restore the `push` trigger for `main` in `.github/workflows/pages.yml`, merge the change, and enable the workflow in GitHub Actions (`gh workflow enable pages.yml`). The merge that restores the trigger may not run while the workflow is disabled; explicitly dispatch or wait for the next push after enabling it. Check the resulting Actions run and Pages deployment rather than assuming publication succeeded.

Reference: [GitHub Actions' static Pages starter workflow](https://github.com/actions/starter-workflows/blob/22770e21c6986ed08a3aa400bdcc6a9a75ecdaf2/pages/static.yml) demonstrates the separate `push` and `workflow_dispatch` triggers and Pages deployment job. This repository deliberately pauses both deployment paths rather than copying the starter's automatic triggers.

## Explicit design-only publication exception

The user authorized publishing the standalone design HTML on GitHub Pages at
`/giochi-playcombo/designconfirm.html`. Automatic `push`/schedule publishing remains
absent. A manual dispatch must set `publish_design=true` and run on the exact
protected `main` branch; other dispatches are skipped.
The artifact contains only the same four legacy homepage assets and the original
review HTML renamed `designconfirm.html`, plus `.nojekyll`. No Next.js build,
Supabase access, environment files, feedback upload or draft documents are used.
This exception supersedes the blanket job-level skip described above, not the
pause on automatic deployments. Keep the workflow disabled again after the
requested one-off publication. The user explicitly approved merging this session branch, including the prior
accessibility/catalog fixes, to publish through the protected main environment.
