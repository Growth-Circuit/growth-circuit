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

Edit `content.js` for copy and external links. Each pair is English, then French. `street.js` places doors and signs in percentages of the wide and portrait illustrations. Preferences are local to the browser; no account, database, AI service or keys are required to visit.

## One-time production setup

The [GitHub workflow](../.github/workflows/lucyhoyle.yml) builds and tests on relevant pull requests and every push to `main`. It never deploys from a pull request. Without the account variable it reports a notice and skips publishing.

1. In the Cloudflare account that manages the `lucyhoyle.com` zone, create a **Pages Direct Upload** project named `lucyhoyle`, with `main` as its production branch. Do not enable a second Git build. If the dashboard asks for the initial upload, use only the contents of `lucyhoyle/dist/`. Check for an existing project before creating one.
2. In [GitHub Actions settings](https://github.com/Growth-Circuit/growth-circuit/settings/secrets/actions), add a dedicated repository **secret** `LUCYHOYLE_PAGES_TOKEN` with Cloudflare Pages Edit on that account. Then add a repository **variable** `LUCYHOYLE_ACCOUNT_ID` with its account ID. These are separate from the Worker credentials. Never commit a token.
3. Once the workflow is on `main`, run **Lucy Hoyle Pages** on `main` or push to `main`. Check the Pages deployment before routing the domain.
4. In Pages → `lucyhoyle` → **Custom domains**, add `lucyhoyle.com`. Review existing DNS records before accepting any replacement. The apex must be an active zone in the same account. Wait for the domain and TLS certificate to be active, then check `https://lucyhoyle.com/` and the five rooms. A DNS record alone does not associate the domain with Pages.

See Cloudflare’s [CI upload instructions](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/) and [custom domain requirements](https://developers.cloudflare.com/pages/configuration/custom-domains/).

## Credits

The street and visitor are original illustrations generated from the supplied street reference. The original photograph (© PierreCezard) is available under **? → The street behind the town**. Confirm permission to publish the photo before going live. Lucy’s portrait and profile details come from Growth Circuit’s public member profile.
