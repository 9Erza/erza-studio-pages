// Self-check: release picking and filling, the home puzzle can be solved, internal links exist.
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

// Puzzle: depth-first search from the level written in index.html
const home = readFileSync("index.html", "utf8");
const level = home.match(/data-level="([a-z,]+)"/)[1].split(",");
const full = (b) => b.length === 3 && new Set(b).size === 1;
assert.deepEqual([...level.join("")].sort().join(""), "aaabbbeeefffpppsss");
const seen = new Set(), stack = [level];
let solved = false;
while (stack.length && !solved) {
  const s = stack.pop(), key = [...s].sort().join();
  if (seen.has(key)) continue;
  seen.add(key);
  solved = s.every((b) => !b || full(b));
  s.forEach((a, i) => s.forEach((b, j) => {
    if (i === j || !a || full(a) || b.length === 3 || (b && b.at(-1) !== a.at(-1))) return;
    const run = a.length - a.search(new RegExp(`${a.at(-1)}+$`)), n = Math.min(run, 3 - b.length);
    const next = [...s];
    next[i] = a.slice(0, -n); next[j] = b + a.slice(-n);
    stack.push(next);
  }));
}
assert.ok(solved, "the home puzzle has a solution");

for (const page of ["index.html", "404.html", ...["flaskle", "flaskle/privacy", "sippo", "playtape", "framehub", "pco", "affix"].map((d) => `${d}/index.html`)]) {
  const html = readFileSync(page, "utf8");
  assert.doesNotMatch(html, /href="#"/, `${page}: empty link`);
  for (const [, url] of html.matchAll(/\s(?:href|src)="(?!https?:|mailto:|#)([^"?#]*)/g)) {
    const file = url.startsWith("/") ? url.slice(1) : join(dirname(page), url);
    assert.ok(existsSync(url.endsWith("/") || !url ? join(file, "index.html") : file), `${page}: missing ${url}`);
  }
}
console.log("ok");
