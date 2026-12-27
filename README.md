# atnasab.github.io

Academic website of Basanta Singh, served by GitHub Pages at <https://atnasab.github.io/>. It presents research, publications, projects, teaching materials, a blog and a CV.

It is a plain static site with no build step. Every page is drawn in the browser by `assets/site.js` from JSON files at the root, so most updates are edits to JSON (and Markdown for blog posts).

## Pages

| Page | Content comes from |
| --- | --- |
| `index.html` | Home: headline, opening question, research questions, flood comparison, short bio, teaching. Text from `site.json`; the opening question and the flood section are written in `renderHome` in `assets/site.js`, with pictures in `assets/home/` |
| `publications.html` | `publications.json`, in file order, with work in progress at the end |
| `projects.html` | `projects.json` |
| `flood.html` | Flood pilot, interactive map and charts: `assets/flood/data.json` |
| `flood-story.html` | Flood pilot as a scrolling story: text in the page, map from `assets/flood/story.json` |
| `teaching.html`, `course.html?c=<slug>` | `courses.json` and `courses/<slug>/course.json` |
| `blog.html`, `post.html?p=<slug>` | `posts.json` and `blog/<slug>.md` |
| `animations.html` | `animations.json`; each animation is a self-contained page in `animations/<slug>/` |
| `cv.html` | `cv.json`, plus `site.json` and `publications.json` |
| `404.html` | Static page for missing URLs |

## Common tasks

**Use the content editor.** Sign in at <https://app.pagescms.org> to edit course pages, the course list, papers and the CV with forms, and to upload files. Each save goes straight to `main`. What can be edited is set in `.pages.yml`. When you add a field to a JSON list, add it there too, or a save will remove it.

**Edit the headline, bio or research questions.** Edit `site.json`. `bio` text may contain simple HTML such as `<em>` or links. Each entry in `themes` has a question `q`, a `text` and a `link`. `nav` is the top menu and `more` holds the extra footer links.

**Add a photo.** Put it at `assets/photo.jpg` (square works best) and set `"photo": "assets/photo.jpg"` in `site.json`. With no photo, it is left out.

**Add a link (Google Scholar, ORCID).** Fill in the empty `href` in `site.json` > `links`. Links with an empty `href` are hidden.

**Add a paper.** Add an entry to `publications.json`. `type` is `conference`, `journal`, `preprint` or `progress`; Papers appear in file order. An optional `label` (for example `Technical note`) replaces the default tag. The home page links to papers from `themes` in `site.json`. BibTeX is generated automatically.

**Write a blog post.** Add `blog/<slug>.md` and an entry in `posts.json` (`slug`, `title`, `date` as `YYYY-MM-DD`, `summary`, `tags`). Posts with `"draft": true` are not listed; preview one at `post.html?p=<slug>&preview`. Set `draft` to `false` to publish.

**Add a downloadable CV.** Upload the PDF (for example `cv.pdf`) and set `"pdf": "cv.pdf"` in `cv.json`.

**Courses.** Add an entry to `courses.json` and create `courses/<slug>/course.json` with `slides`, `tutorials` and `workshops` folders. `status` is `current`, `past` or `hidden`. Set file paths in `course.json` relative to the course folder, or as full paths starting with `/courses/`; an empty path shows nothing. A week can also have `files` (a list of `label` and `file`, for lab sheets, notebooks or data) and a short `note`.

## Preview locally



The pages load JSON with `fetch`, so open them through a local web server rather than as files.

## Deployment

GitHub Pages publishes the `main` branch from the repository root (Settings > Pages > Source: Deploy from a branch, `main`, `/ (root)`).
