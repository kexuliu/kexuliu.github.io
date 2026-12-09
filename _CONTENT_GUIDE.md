# Content guide

This project keeps editable source files separate from the generated website. Edit `.qmd`, `.yml`, and `styles.css` files in the project root. Do not edit anything inside `_site/`; Quarto rebuilds that directory.

## Where to edit

| Content | File |
|---|---|
| Homepage bio and public links | `index.qmd` |
| Navigation, site title, search, and footer | `_quarto.yml` |
| Research introduction | `research/index.qmd` |
| Analysis introduction | `analysis/index.qmd` |
| Blog introduction | `blog/index.qmd` |
| Visual styling | `styles.css` |

## Add an article

1. Choose `research`, `analysis`, or `blog`.
2. Create a short, stable folder name, for example `research/agent-infrastructure/`.
3. Copy `_templates/article.qmd` into the new folder as `index.qmd`.
4. Fill in the title, description, dates, and categories.
5. Write the article in Markdown. Keep article-specific images in the same folder.
6. Leave `draft: true` while writing. Set it to `false` when the article is ready to publish.

The folder name becomes the clean public URL. For example:

```text
research/agent-infrastructure/index.qmd
→ /research/agent-infrastructure/
```

## Preview and publish

Use `quarto preview` while editing so source changes rebuild automatically. Use `quarto render` to create the production files in `_site/`.

The GitHub workflow in `.github/workflows/publish.yml` is already prepared for GitHub Pages deployment from the `main` branch.

## Blog view counts

Blog articles automatically show a shared view count in their header and in the
blog/homepage listings. `assets/blog-views.js` uses the hosted
[Busuanzi API](https://github.com/soxft/busuanzi/wiki/API): article visits send
`POST /api`, while listings use read-only `GET /api`. Counts are stored by the
service, not in the generated site or the reader's browser; no account or API key
is required.

Tracking runs only on `https://kexuliu.github.io`. Local previews and staging sites
show `— views` without contacting the service. A visible article page adds one
view per page load, including reloads and repeat visits. This is a page-view count,
not a count of unique people. Existing traffic before deployment is not recovered.
The folder URL, `index.html`, query strings, and fragment links use the same total.
Keep article folder names stable to retain their counts.

The browser sends the public canonical article URL to the service, without
credentials, cookies, query strings, or an HTTP referrer. As with any external
request, the service receives the reader's IP address and browser request headers.
No visitor identifier is stored by this integration. Counts are approximate:
blocked requests, service outages, and automated traffic can affect them. A failed
request leaves `— views` with an unavailable tooltip instead of showing zero.

Standard Quarto articles inherit the shared assets. Custom HTML templates must
include `/assets/blog-views.css` and `/assets/blog-views.js` (with `defer`), and use
`id="title-block-header"` on the article header. If the site domain changes, update
`siteOrigin` in the script; moving to another counter service requires migrating
the existing totals separately.
