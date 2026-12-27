# atnasab.github.io

Academic website of Basanta Singh, served by GitHub Pages at <https://atnasab.github.io/>. It presents research, publications, projects, teaching materials, a blog and a CV.

It is a plain static site with no build step. Every page is drawn in the browser by `assets/site.js`. The words and pictures come from JSON files, which can be edited with forms.

## Editing the site

Sign in at <https://app.pagescms.org> and open this repository. Each save goes straight to `main` and is live in a few minutes. The forms are described in `.pages.yml`.

| In the editor | File |
| --- | --- |
| Home page | `content/home.json` |
| Teaching > Courses and files | `courses.json` (courses, weekly schedule, links to uploaded files) |
| Teaching > Teaching page text | `content/teaching.json` |
| Papers | `publications.json`, `content/papers.json` |
| CV | `cv.json` |
| Blog | `posts.json` (each post holds its own text), `content/blog.json` |
| Projects | `projects.json`, `content/projects.json`, `content/flood-map.json`, `content/flood-story.json`, `content/places.json` |
| Animations | `animations.json`, `content/animations.json` |
| Name, photo, menu and colours | `site.json` |
| Page not found | `content/not-found.json` |

Uploads go to `assets/` (pictures), `courses/` (course files) and `files/` (documents such as a CV).

- **Courses and posts** need no extra file. The page address comes from `slug`, or from the title when `slug` is empty.
- **Formatting** in longer text boxes: `**bold**`, `*italic*`, `[link](address)`. The flood story and places explorer use simple HTML instead.
- **Drafts:** a post marked as a draft is not listed. Preview it at `post.html?p=<slug>&preview`. The repository is public, so its text can still be found there.
- **New fields:** when you add a field to a JSON list, describe it in `.pages.yml` too, or a save from the editor will remove it.

Not in the editor: layout and fonts (`assets/style.css`), map controls and chart labels, the results data, the lesson in `animations/ias/`, and the search and sharing previews written in the HTML pages.

## Preview locally



The pages load JSON with `fetch`, so open them through a local web server rather than as files.

## Deployment

GitHub Pages publishes the `main` branch from the repository root (Settings > Pages > Source: Deploy from a branch, `main`, `/ (root)`).
