// Self-check: release picking and filling, internal links exist.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fill, pick } from "./sync.mjs";

const rel = (tag, date, prerelease, ...names) => ({
  tag_name: tag, published_at: date, prerelease, draft: false, html_url: `https://x/${tag}`,
  assets: names.map((name) => ({ name, browser_download_url: `https://x/${name}`, digest: "sha256:ab" })),
});
assert.equal(pick([rel("v2-a", "2026-02", true, "a.exe"), rel("v1", "2026-01", false, "a.exe")]).version, "1", "stable wins");
assert.equal(pick([rel("v3", "2026-03", true), rel("v2", "2026-02", true, "a.exe")]).version, "2", "a release without files is skipped");
assert.equal(pick([rel("v1", "2026-01", false)]), null);
const app = pick([rel("v1<", "2026-01-02T00:00:00Z", false, "a.exe")]);
assert.equal(fill('<b data-gh="A version">0</b><a data-gh-href="A download" href="#">', { A: app }), '<b data-gh="A version">1&lt;</b><a data-gh-href="A download" href="https://x/a.exe">');
assert.throws(() => fill('<b data-gh="B version">0</b>', { A: app }), /No "version" for B/);

for (const page of ["index.html", "404.html", ...["flaskle", "flaskle/privacy", "sippo", "playtape", "framehub", "pco", "affix", "screenry", "deckflux"].map((d) => `${d}/index.html`)]) {
  const html = readFileSync(page, "utf8");
  assert.doesNotMatch(html, /href="#"/, `${page}: empty link`);
  for (const [, url] of html.matchAll(/\s(?:href|src)="(?!https?:|mailto:|#)([^"?#]*)/g)) {
    const file = url.startsWith("/") ? url.slice(1) : join(dirname(page), url);
    assert.ok(existsSync(url.endsWith("/") || !url ? join(file, "index.html") : file), `${page}: missing ${url}`);
  }
}
console.log("ok");
