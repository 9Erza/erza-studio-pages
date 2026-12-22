# erza.studio

Static website of Erza Studio, served with GitHub Pages at <https://erza.studio>. No build step and no dependencies: edit the HTML, `studio.css` and `studio.js`, then commit.

- `/`: the puzzle and one color layer per project, then the latest releases.
- `/flaskle/`, `/sippo/`, `/playtape/`, `/framehub/`, `/pco/`, `/affix/`: app pages. `data-app` on `<body>` picks the color.
- `/flaskle/privacy/`: Flaskle privacy policy. `/sortpuzzle/` only redirects to Flaskle.

## Versions come from GitHub

`scripts/sync.mjs` reads the releases of every public 9Erza repository and writes versions, download links, file names, SHA-256 sums and the "Latest releases" list into the HTML. `.github/workflows/sync.yml` runs it every hour and publishes when something changed. To update at once, run the "Sync releases" workflow by hand.

- `data-gh="FrameHub version"` fills the element's text (`version`, `file`, `sha`).
- `data-gh-href="FrameHub download" href="..."` fills the link (`download`, `notes`).
- A new public repository with an `.exe` or `.zip` in a release joins the list by itself. To link it to a page here, add it to `LOCAL` in the script.
- A stable release wins over a newer pre-release.
- Flaskle and Sippo live in private repositories, so their status is edited by hand.
- GitHub turns scheduled workflows off after 60 days without activity in the repository; it can be turned back on in the Actions tab.

Run `node scripts/check.mjs` after editing: it checks the sync logic, that the puzzle can be solved and that internal links exist.

## Languages

Every page carries English and Polish in the same HTML; the switch changes `data-lang` on `<html>` and CSS shows the matching `data-l` elements. The browser language decides on the first visit, a click on the switch is remembered in `localStorage`.

Fonts are self-hosted (Baloo 2 and Barlow, SIL OFL, licenses in `fonts/`). The pages make no external requests.
