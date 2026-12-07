# appfront

**Your App Store listing, turned into a complete app website. Updates itself.**

Every iOS app needs a website. Apple asks for a privacy policy URL and a support URL, journalists want a press kit, and people search Google before they install. Most indie apps end up with a blank Notion page.

appfront takes your App Store ID and generates the whole site: a landing page in every language your listing supports, plus privacy, support and press pages. A daily GitHub Action keeps it in sync, so new screenshots, a new description or a new version show up on your website without you touching it.

**[Live demo →](https://thisiseris.github.io/appfront/)** (built from the fixture app in `test/fixtures`)

## What you get

| | |
|---|---|
| **Landing page** | Icon, tagline, Apple's official "Download on the App Store" badge, rating, screenshots, description, "What's new", app info. Light and dark mode, mobile-first. |
| **Every language** | One page per App Store storefront (`/`, `/de/`, `/fr/` …) with *that storefront's* localized description, screenshots and UI labels, linked with `hreflang`. |
| **Real reviews** | Pulls your best App Store reviews (4★+, readable length, deduplicated) and shows them as testimonials. |
| **Press kit** | `/press/` with a fact sheet, short/medium/full descriptions ready to copy, every asset downloadable, and a one-click ZIP. |
| **Privacy policy** | `/privacy/`, generated from a few config fields (or your own Markdown). The URL Apple requires in App Store Connect. |
| **Support page** | `/support/` with contact link (pre-filled subject with app + version), FAQ, and links for managing subscriptions and requesting refunds. |
| **SEO** | Canonical URLs, `hreflang`, `sitemap.xml`, `robots.txt`, Open Graph tags, and `MobileApplication` structured data with your rating and price. |
| **Smart App Banner** | Safari on iPhone shows an "Open / Get" banner for your app. |
| **Universal Links** | Generates `.well-known/apple-app-site-association` from your Team ID. |
| **Zero maintenance** | Images are downloaded and self-hosted, so the site never breaks when Apple rotates image URLs. If Apple is unreachable, the build fails and your last good version stays online. |

No dependencies, no framework, no account. Just Node.js 18+ and your App Store ID.

## Quick start (5 minutes, free hosting on GitHub Pages)

1. **Create a new repo** for your website.
2. **Add a config**, either by running this locally:
   ```bash
   npx github:thisiseris/appfront init https://apps.apple.com/us/app/your-app/id1234567890 --country us,de
   ```
   or by creating `appfront.config.json` yourself:
   ```json
   {
     "appId": "1234567890",
     "countries": ["us", "de"],
     "siteUrl": "https://yourname.github.io/your-repo/",
     "tagline": "The one-line pitch for your app.",
     "contactEmail": "hello@yourapp.com"
   }
   ```
3. **Add the workflow**: copy [`examples/appfront.yml`](examples/appfront.yml) to `.github/workflows/appfront.yml`.
4. **Turn on Pages**: Settings → Pages → Source: **GitHub Actions**.
5. Push. Your site is live in about a minute and rebuilds every day.

Then paste `https://…/privacy/` and `https://…/support/` into App Store Connect.

### Build locally

```bash
npx github:thisiseris/appfront build          # → ./dist
npx github:thisiseris/appfront build --save-data listing.json
npx github:thisiseris/appfront build --data listing.json   # offline rebuild
```

## Configuration

Only `appId` is required. Everything else has sensible defaults.

| Key | What it does |
|---|---|
| `appId` | Numeric App Store ID, or the full `apps.apple.com` URL. |
| `countries` | Storefronts to build, e.g. `["us", "de", "fr"]`. The first one is the default language at `/`. Storefronts where your app isn't available are skipped with a warning. |
| `siteUrl` | Public URL of the site. Enables canonical URLs, `hreflang` and the sitemap. |
| `customDomain` | e.g. `"yourapp.com"`. Writes the `CNAME` file for GitHub Pages and sets `siteUrl` for you. |
| `tagline` | Your pitch. Either a string, or per storefront: `{ "us": "…", "de": "…" }`. Apple's public API doesn't expose your App Store subtitle, so set this; otherwise the first sentence of your description is used. |
| `accentColor` | Hex color for links and buttons. Default `#0a84ff`. |
| `contactEmail` | Used on the support, privacy and press pages. |
| `reviews` | `{ "enabled": true, "minRating": 4, "max": 6, "minLength": 40 }` |
| `privacy` | `company`, `address`, `effectiveDate`, `collectsData`, `dataCollected: [{ "type", "purpose" }]`, `thirdParties: [{ "name", "url", "purpose" }]`, `icloud`. Or set `file` to your own Markdown policy. `enabled: false` skips the page. |
| `support` | `faq: [{ "q": "…", "a": "Markdown answer" }]`. `enabled: false` skips the page. |
| `press` | `contactEmail`, `extraFacts: [{ "label", "value" }]`. `enabled: false` skips the page. |
| `universalLinks` | `teamId` (your 10-character Apple Team ID) and `paths` (default `["*"]`), or explicit `appIDs`. Set `webcredentials: true` for password autofill. |
| `links` | Extra footer links: `[{ "label": "Mastodon", "url": "…" }]` |
| `headHtml` | Raw HTML added to every `<head>`, e.g. a privacy-friendly analytics script. |
| `showBuiltWith` | Small "Site built with appfront" footer credit. Set `false` to remove it. |

See [`test/fixtures/appfront.config.json`](test/fixtures/appfront.config.json) for a complete example.

## Good to know

- **Data source.** appfront uses Apple's public [iTunes Search/Lookup API](https://performance-partner.apple.com/search-api) and the public customer-reviews RSS feed. No API key or App Store Connect access is needed.
- **The privacy policy is a starting template, not legal advice.** Check that it matches what your app actually does (analytics, crash reporting, accounts, ads), or supply your own with `privacy.file`.
- **Universal Links on GitHub Pages.** GitHub Pages serves the AASA file without a `.json` extension. Validate it with Apple's tooling after deploying, and use a host where you control headers if verification fails.
- **iOS apps only for now.** Mac App Store apps and Google Play are on the roadmap.

## Roadmap

- [ ] Localized privacy and support pages (currently English)
- [ ] Generated 1200×630 social share images
- [ ] Mac App Store and visionOS listings
- [ ] Google Play listing for cross-platform apps
- [ ] Themes
- [ ] Changelog page built from your version history

Contributions welcome. Run `npm test` (no install needed) and `npm run demo` to preview the fixture site in `demo-dist/`.

## License

MIT © Eris Shala
