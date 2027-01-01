# erza.studio

Static website of Erza Studio, served with GitHub Pages at <https://erza.studio>. No build step and no dependencies: edit the HTML, `studio.css` and `studio.js`, then commit.

- `/`: hero with all eight apps, equal project cards, latest releases, about and contact.
- `/playtape/`, `/framehub/`, `/pco/`, `/affix/`, `/screenry/`, `/deckflux/`, `/sippo/`, `/flaskle/`: app pages.
- `/flaskle/privacy/`: Flaskle privacy policy. `/sortpuzzle/` only redirects to Flaskle.

## Versions come from GitHub

`scripts/sync.mjs` reads the releases of every public 9Erza repository and writes versions, download links, file names, SHA-256 sums and the "Latest releases" list into the HTML. `.github/workflows/sync.yml` runs it every hour and publishes when something changed. To update at once, run the "Sync releases" workflow by hand.

- `data-gh="FrameHub version"` fills the element's text (`version`, `file`, `sha`).
- `data-gh-href="FrameHub download" href="..."` fills the link (`download`, `notes`).
- A new public repository with an `.exe` or `.zip` in a release joins the list by itself. To link it to a page here, add it to `LOCAL` in the script.
- A stable release wins over a newer pre-release.
- Flaskle and Sippo live in private repositories, so their status is edited by hand.
- GitHub turns scheduled workflows off after 60 days without activity in the repository; it can be turned back on in the Actions tab.

Run `node scripts/check.mjs` after editing: it checks the sync logic and that internal links exist.

## Languages

Every page carries English and Polish in the same HTML; the switch changes `data-lang` on `<html>` and CSS shows the matching `data-l` elements. The browser language decides on the first visit, a click on the switch is remembered in `localStorage`.

System fonts only. The pages make no external requests.

## Sippo legal pages

`/sippo/privacy/` and `/sippo/terms/` are generated from `tools/site/legal_text.py` in the Sippo repository.
