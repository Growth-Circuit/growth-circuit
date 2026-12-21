# Visual QA

Push a branch and open a pull request targeting the default branch. Each update triggers GitHub Actions. No local daemon or AI account is required.

1. Open the workflow run summary. Download the visual-preview artifact, unzip it and open index.html. The columns show production, candidate and changed pixels. Click a screenshot for full size.
2. For Codex, Claude or Antigravity, download the artifact with `gh run download RUN_ID -p 'visual-*' -D /tmp/qa-RUN_ID`. Read results.json, inspect the PNGs and fix confirmed regressions on the same branch. Never approve changed visuals by threshold alone.
3. After release, the production job polls for the exact homepage commit and runs the fixed route set against the public site. Inspect visual-production. A failure does not roll back the deploy. Check provider logs and verify the current branch head before retrying a superseded run.

## Coverage

site.json lists five permanent paths. PRs also inspect up to four new or modified lowercase slug articles with rendered index.html files. Add important custom URLs to routes. Each page runs in Chromium at 375, 390, 768 and 1440 CSS pixels, up to 5,000 pixels tall. This is viewport coverage, not physical devices. Third-party requests are blocked for repeatability. External embeds, authenticated pages and form submission need separate tests.

HTTP failures, unexpected page redirects, missing titles or content, horizontal overflow, failed first-party styles/scripts/fonts and broken visible first-party images fail the job. Clipping hints, page exceptions, missing comparison baselines and pixel changes are advisory. A new article can have no production baseline. Intentional motion, dates and personalized content can change pixels. The percentage uses only the shared height. Reports expire after 14 days.

## Local reproduction

Run from the repository root with Node 22. Run `npm ci --prefix visual-qa --ignore-scripts`, then `visual-qa/node_modules/.bin/playwright install chromium`. Start the preview command from the workflow using the port in site.json. Run `node visual-qa/run.mjs` and open visual-report/index.html. Use a fresh output directory per run. To check an already deployed commit run `RELEASE_SHA=$(git rev-parse HEAD) node visual-qa/run.mjs --live`. Use only a trusted release checkout. Live checks never submit forms or modify production.

## AI design critique

Cloud critique is opt-in. Include `[design-review]` in the title before opening a PR or pushing another commit to run it after the preview. Editing a title alone does not trigger a run. Standard PRs use the browser measurements only. It does not need account credentials. Each view is measured in Chromium for heading wraps, control overflow, solid-color text contrast and changed H1s. Existing identical observations are suppressed. The model sees only the current crop, so compare the production image before treating a finding as a regression.

The runner ranks views by new measurements and pixel change, then selects up to one phone and one wider crop. Unchanged views can skip inference. Changes to visual-qa force a sample review. Ollama runs Gemma 3 4B on the disposable runner, with no external inference API. The model has no tools. It can miss defects and suggest unnecessary changes. Findings never edit code. Infrastructure failures are visible as failed jobs.

Review the Actions summary and design-review artifact, including review.json and the matching PNGs. Update rules.json for preferences and preferences.mjs for geometry. Keep private chat transcripts out of this repo. To test selection without downloading the model, run `AUDIT=true DRY_RUN=1 node visual-qa/review.mjs` from the root after generating a preview report. The dry run does not evaluate screenshots.
