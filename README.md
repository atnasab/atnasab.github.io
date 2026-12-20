# atnasab.github.io

Teaching site for Basanta Singh, served by GitHub Pages at <https://atnasab.github.io/>.

It is a plain static site with no build step. The pages are drawn in the browser by `assets/site.js` from a few JSON files, so most updates are edits to JSON plus uploading PDFs.

## Layout

| Path | What it is |
| --- | --- |
| `index.html` | Home page: header, nav and the list of courses |
| `course.html` | One course page, chosen by `?c=<slug>` |
| `404.html` | Shown by GitHub Pages for any missing page |
| `site.json` | Name, the lines under it, and the nav links |
| `courses.json` | The course list: `slug`, `code`, `title`, `term`, `status` |
| `courses/<slug>/course.json` | A course's description, prerequisites, readings and weekly lectures |
| `courses/<slug>/{slides,tutorials,workshops}/` | The PDFs a course links to |
| `assets/` | `style.css` and `site.js` |
| `favicon.svg` | Browser tab icon |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are, without Jekyll |

## Common tasks

**Add a course.** Add an entry to `courses.json`, then create `courses/<slug>/course.json` (copy an existing one) and the `slides`, `tutorials` and `workshops` folders.

**Move a course between current and past.** Set its `status` in `courses.json` to `current`, `past` or `hidden` (hidden courses are not listed and their page will not open).

**Publish a week's materials.** Put the PDFs in the course's folders and set the paths in `course.json`, relative to the course folder, for example `"slides": "slides/week-01.pdf"`. An empty path shows "Soon".

## Preview locally

The pages load JSON with `fetch`, so open them through a local server rather than as files:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000/>.

## Deployment

GitHub Pages publishes the `main` branch from the repository root (Settings > Pages > Build and deployment > Source: Deploy from a branch, `main`, `/ (root)`). Every push to `main` goes live within a minute or two.
