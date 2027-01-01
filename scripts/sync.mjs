// Fills versions, download links, checksums and the release list from GitHub into the HTML files.
// Run: node scripts/sync.mjs (GITHUB_TOKEN is optional and only raises the rate limit)
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const OWNER = "9Erza";
const PAGES = ["index.html", "playtape/index.html", "framehub/index.html", "pco/index.html", "affix/index.html", "screenry/index.html", "deckflux/index.html"];
// Repositories with their own page here; any other public repository with a release links to GitHub.
const LOCAL = {
  PlayTape: ["PlayTape", "playtape"], FrameHub: ["FrameHub", "framehub"],
  ProcessCoreOptimizer: ["Process Core Optimizer", "pco"], Affix: ["Affix", "affix"], Screenry: ["Screenry", "screenry"], DeckFlux: ["DeckFlux", "deckflux"],
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Newest release with a file to download; a stable one wins over a pre-release. */
export function pick(releases) {
  const ready = releases.filter((r) => !r.draft && r.assets.some((a) => /\.(exe|zip)$/i.test(a.name)))
    .sort((a, b) => b.published_at.localeCompare(a.published_at));
  const r = ready.find((x) => !x.prerelease) ?? ready[0];
  if (!r) return null;
  // An installer first, when there is also a portable .exe.
  const file = r.assets.find((a) => /setup.*\.exe$/i.test(a.name)) ?? r.assets.find((a) => /\.exe$/i.test(a.name)) ?? r.assets.find((a) => /\.zip$/i.test(a.name));
  return {
    version: r.tag_name.replace(/^v/, ""), date: r.published_at, notes: r.html_url,
    file: file.name, download: file.browser_download_url, sha: (file.digest ?? "").replace("sha256:", ""),
  };
}

export function row([repo, r]) {
  const [name, page] = LOCAL[repo] ?? [repo];
  const day = (l) => new Intl.DateTimeFormat(l, { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Warsaw" }).format(new Date(r.date));
  return `      <li${page ? ` data-app="${page}"` : ""}><a href="${page ? `${page}/` : esc(r.notes)}">${esc(name)}</a><b>${esc(r.version)}</b>` +
    `<time datetime="${esc(r.date.slice(0, 10))}"><span data-l="en">${day("en-GB")}</span><span data-l="pl">${day("pl-PL")}</span></time>` +
    `<a class="more" href="${esc(r.notes)}" rel="noopener"><span data-l="en">What changed</span><span data-l="pl">Co się zmieniło</span></a></li>`;
}

export function fill(html, apps) {
  const get = (repo, key) => {
    const v = apps[repo]?.[key];
    if (!v) throw new Error(`No "${key}" for ${repo}`);
    return esc(v);
  };
  return html
    .replace(/(data-gh="(\w+) (\w+)"[^>]*>)[^<]*/g, (_, tag, repo, key) => tag + get(repo, key))
    .replace(/(data-gh-href="(\w+) (\w+)" href=")[^"]*/g, (_, tag, repo, key) => tag + get(repo, key))
    .replace(/(<!-- releases -->)[^]*?(\s*<!-- \/releases -->)/, (_, a, b) =>
      `${a}\n${Object.entries(apps).sort((x, y) => y[1].date.localeCompare(x[1].date)).map(row).join("\n")}${b}`);
}

async function api(path) {
  const token = process.env.GITHUB_TOKEN;
  const res = await fetch(`https://api.github.com/${path}`, { headers: { accept: "application/vnd.github+json", ...(token && { authorization: `Bearer ${token}` }) } });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const repos = (await api(`users/${OWNER}/repos?per_page=100`)).filter((r) => !r.fork && !r.archived);
  const apps = {};
  for (const { name } of repos) {
    const latest = pick(await api(`repos/${OWNER}/${name}/releases?per_page=30`));
    if (latest) apps[name] = latest;
  }
  // Everything is computed before the first write, so a failed request never leaves half-updated pages.
  const out = PAGES.map((p) => [p, readFileSync(p, "utf8")]).map(([p, html]) => [p, html, fill(html, apps)]);
  for (const [p, before, after] of out) if (before !== after) { writeFileSync(p, after); console.log(`updated ${p}`); }
}
