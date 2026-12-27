# atnasab.github.io

Academic website of Basanta Singh, served by GitHub Pages at <https://atnasab.github.io/>. It presents research, publications, projects, teaching materials, a blog and a CV.

It is a plain static site with no build step. Every page is drawn in the browser by `assets/site.js` from JSON files at the root, so most updates are edits to JSON (and Markdown for blog posts).

## Pages

| Page | Content comes from |
| --- | --- |
| `index.html` | Home: bio, news, research themes, selected papers, latest posts, courses, contact. All from `site.json`, plus `publications.json`, `posts.json`, `courses.json` |
| `publications.html` | `publications.json`, grouped into peer-reviewed, preprints and work in progress |
| `projects.html` | `projects.json` |
| `flood.html` | Flood pilot, interactive map and charts: `assets/flood/data.json` |
| `flood-story.html` | Flood pilot as a scrolling story: text in the page, map from `assets/flood/story.json` |
| `teaching.html`, `course.html?c=<slug>` | `courses.json` and `courses/<slug>/course.json` |
| `blog.html`, `post.html?p=<slug>` | `posts.json` and `blog/<slug>.md` |
| `animations.html` | `animations.json`; each animation is a self-contained page in `animations/<slug>/` |
| `cv.html` | `cv.json`, plus `site.json` and `publications.json` |
| `404.html` | Static page for missing URLs |

## Common tasks

**Edit the bio, news or research themes.** Edit `site.json`. `bio` and `news` text may contain simple HTML such as `<em>` or links.

**Add a photo.** Put it at `assets/photo.jpg` (square works best) and set `"photo": "assets/photo.jpg"` in `site.json`. Until then the home page shows your initials.

**Add a link (Google Scholar, ORCID).** Fill in the empty `href` in `site.json` > `links`. Links with an empty `href` are hidden.

**Add a paper.** Add an entry to `publications.json`. `type` is `conference`, `journal`, `preprint` or `progress`; `selected: true` puts it on the home page. An optional `label` (for example `Technical note`) replaces the default tag there. BibTeX is generated automatically.

**Write a blog post.** Add `blog/<slug>.md` and an entry in `posts.json` (`slug`, `title`, `date` as `YYYY-MM-DD`, `summary`, `tags`). Posts with `"draft": true` are not listed; preview one at `post.html?p=<slug>&preview`. Set `draft` to `false` to publish.

**Add a downloadable CV.** Upload the PDF (for example `cv.pdf`) and set `"pdf": "cv.pdf"` in `cv.json`.

**Courses.** Add an entry to `courses.json` and create `courses/<slug>/course.json` with `slides`, `tutorials` and `workshops` folders. `status` is `current`, `past` or `hidden`. Set PDF paths in `course.json` relative to the course folder; an empty path shows nothing.

## Preview locally



The pages load JSON with `fetch`, so open them through a local web server rather than as files.

## Deployment

GitHub Pages publishes the `main` branch from the repository root (Settings > Pages > Source: Deploy from a branch, `main`, `/ (root)`).
