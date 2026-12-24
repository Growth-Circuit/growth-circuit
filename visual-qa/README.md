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

Use the vision model in the current coding session. AGENTS.md contains the instructions, also imported by CLAUDE.md. Inspect the affected page while building, before pushing. No hosted inference step, model downloads or API keys are needed.

For a fuller review, open visual-report/REVIEW.md locally or in the extracted preview artifact. It links the measured changes to matching screenshots. Ask the harness to inspect the current, production and diff images and fix only confirmed regressions. Text measurements are limited to headings, button overflow and simple solid foreground and background colors. The browser suppresses identical observations already present in production. Keep private conversation history out of the project.
