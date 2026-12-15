# Lucy Hoyle’s town

This directory builds a standalone static site for `lucyhoyle.com`. It has its own package lock, output directory and Pages configuration. The root Astro site and its Cloudflare Worker are separate.

## Local development

Run from `lucyhoyle/` with Node 22.14 or newer in the Node 22 series:

```sh
npm ci
npm run dev
```

For the production build and browser tests:

```sh
npm run build
npx playwright install --with-deps chromium webkit
npm test
```

`ui.js` holds interface labels. `street.js` places doors and signs in percentages of the wide and portrait scenes.

First-time visitors can explore as Lucy or customise one of five starting looks. They can also skip straight to a building and edit their avatar later. The saved look stays in the current browser; no account, database, AI service or keys are required to visit.

`avatar.js` pairs each traveller’s `public/art/<id>-{front,back}.webp` with matching PNG masks. The red, green and blue channels select outfit, hair and skin respectively. The first swatch in each row restores the original colours. Keep the front and back views aligned at the feet when replacing the art.

## Publishing with Markdown

No JavaScript edits or AI agent are needed to publish. Paths below are relative to `lucyhoyle/`.

1. Copy [`content/blog/_template.md`](content/blog/_template.md) to a new file such as `content/blog/how-i-use-ai.md`. Use lowercase letters, numbers and single hyphens. The filename becomes `/blog/how-i-use-ai/`; keep it stable after publication.
2. Fill in the block between the `---` lines (YAML front matter) and write the article below it. Use `##` for the first section because the title supplies the main heading.

   ```markdown
   ---
   title: "How I use AI"
   date: 2026-12-15
   category: Marketing
   summary: "A short description for readers and agents."
   draft: true
   ---

   Write your opening paragraph here.
   ```

3. Set `draft: false` **without quotes** when ready. Run `npm run dev` and visit the Library or `/blog/how-i-use-ai/` locally. To preview a draft, temporarily switch it to `false` locally and restore `true` before committing. A future date does **not** schedule a post.
4. Run `npm run build` and `npm test`, then push your branch and open a pull request. GitHub checks the change. Once the Pages setup below is complete, merging to `main` triggers the production build, tests and deployment.

`title`, a real `YYYY-MM-DD` date and an explicit boolean `draft` are required. `category` and `summary` are optional. Quote text containing a colon or `#`. Unknown fields, invalid metadata and empty published posts fail the build. Only immediate `.md` files in `content/blog/` are scanned. `README.md`, files starting with `_` and drafts never appear on the site. **This repository is public:** drafts in Git are not confidential.

Published posts appear newest first, then by filename for ties, ahead of the Library’s curated links. Each gets a script-free article page and a plain Markdown copy at `/blog/<slug>/index.md`. The agent profile, Markdown index and JSON all link to the article. To withdraw a post from the next build, set `draft: true`.

### Updating the permanent pages

| Source | Town | Agent profile |
| --- | --- | --- |
| [`content/about.md`](content/about.md) | Town hall | About |
| [`content/writing.md`](content/writing.md) | Library | Writing |
| [`content/speaking.md`](content/speaking.md) | Theatre | Speaking |
| [`content/community.md`](content/community.md) | Café | Community |
| [`content/projects.md`](content/projects.md) | Workshop | Projects |

Edit the Markdown body and the ordered `links` list (`label` and absolute HTTPS `url`). These five pages are always published. In `about.md`, `{{role}}`, `{{company}}`, `{{location}}` and `{{coFounderOf}}` insert the values from the header so the bio and structured profile agree. Markdown formatting is supported; raw HTML is displayed as text.

[`AGENTS.md`](AGENTS.md) guides coding agents working here. [`STYLE.md`](STYLE.md) covers editorial voice. Neither file runs at build time: `content.config.js` defines discovery and page mapping, `content.schema.js` validates metadata and `content.js` loads Markdown. `article.js` renders posts.

## Agent access

The **For agents** link opens `/agents/`, a static HTML profile with direct links and anchors for `#about`, `#writing`, `#speaking`, `#community` and `#projects`. `/llms.txt` provides the same material as plain-text Markdown, and `/profile.json` provides structured facts and labelled links. No JavaScript, avatar, cookies or special user agent are required.

`profile.js` and `vite.config.js` generate these formats and the `ProfilePage` JSON-LD metadata from the same Markdown when you build. Both HTML pages advertise the machine-readable formats with `rel="alternate"`. Do not edit `dist/` directly.

## One-time production setup

The [GitHub workflow](../.github/workflows/lucyhoyle.yml) builds and tests on relevant pull requests and every push to `main`. It never deploys from a pull request. Without the account variable it reports a notice and skips publishing.

1. In the Cloudflare account that manages the `lucyhoyle.com` zone, create a **Pages Direct Upload** project named `lucyhoyle`, with `main` as its production branch. Do not enable a second Git build. If the dashboard asks for the initial upload, use only the contents of `lucyhoyle/dist/`. Check for an existing project before creating one.
2. In [GitHub Actions settings](https://github.com/Growth-Circuit/growth-circuit/settings/secrets/actions), add a dedicated repository **secret** `LUCYHOYLE_PAGES_TOKEN` with Cloudflare Pages Edit on that account. Then add a repository **variable** `LUCYHOYLE_ACCOUNT_ID` with its account ID. These are separate from the Worker credentials. Never commit a token.
3. Once the workflow is on `main`, run **Lucy Hoyle Pages** on `main` or push to `main`. Check the Pages deployment before routing the domain.
4. In Pages → `lucyhoyle` → **Custom domains**, add `lucyhoyle.com`. Review existing DNS records before accepting any replacement. The apex must be an active zone in the same account. Wait for the domain and TLS certificate to be active, then check `https://lucyhoyle.com/` and the five rooms. A DNS record alone does not associate the domain with Pages.

See Cloudflare’s [CI upload instructions](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/) and [custom domain requirements](https://developers.cloudflare.com/pages/configuration/custom-domains/).

## Credits

The street, interiors and travellers are generated artwork. Lucy’s avatar draws on her outfit and backpack in the supplied street photograph and her Growth Circuit profile portrait. The four other travellers are fictional. The original photograph (© PierreCezard) is available under **? → The street behind the town**. Confirm permission to publish the photo before going live. Icons are from [Lucide](https://lucide.dev/).
