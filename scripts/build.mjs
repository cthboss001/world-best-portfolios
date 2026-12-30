import fs from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => fs.readFileSync(new URL(path, root), "utf8");
const sites = JSON.parse(read("data/sites.json"));

const LISTS = { engineers: "Software engineers", people: "Founders and people" };
const FIELDS = ["list", "name", "url", "role", "country", "why", "evidence", "checked"];
const EVIDENCE = ["award", "feature", "judgement"];
const PER_LIST = 50;

const host = (url) => new URL(url).hostname.replace(/^www\./, "");

function problems() {
  const found = [];
  for (const list of Object.keys(LISTS)) {
    const count = sites.filter((s) => s.list === list).length;
    if (count !== PER_LIST) found.push(`${list}: ${count} entries, expected ${PER_LIST}`);
  }
  const seen = new Map();
  for (const site of sites) {
    const id = site.name ?? site.url;
    for (const field of FIELDS) if (!site[field]) found.push(`${id}: missing ${field}`);
    if (!LISTS[site.list]) found.push(`${id}: unknown list ${site.list}`);
    if (!EVIDENCE.includes(site.evidence?.type)) found.push(`${id}: unknown evidence type`);
    if (site.evidence?.type !== "judgement" && !site.evidence?.url) found.push(`${id}: evidence needs a link`);
    const key = host(site.url);
    if (seen.has(key)) found.push(`${id}: same domain as ${seen.get(key)}`);
    seen.set(key, id);
  }
  return found;
}

const cell = (text) => text.replaceAll("|", "\\|");

function evidence({ type, label, url }) {
  return type === "judgement" ? "Own judgement" : `[${cell(label)}](${url})`;
}

function table(list) {
  const rows = sites
    .filter((s) => s.list === list)
    .map((s, i) => `| ${i + 1} | [${cell(s.name)}](${s.url}) | ${cell(s.role)} | ${cell(s.country)} | ${cell(s.why)} | ${evidence(s.evidence)} |`);
  return ["| | Site | Who | Country | What makes it stand out | Evidence |", "|---|---|---|---|---|---|", ...rows].join("\n");
}

function favourites() {
  const rows = sites
    .filter((s) => s.favourite)
    .map((s) => `| [${cell(s.name)}](${s.url}) | ${cell(s.role)} | ${cell(s.why)} |`);
  return ["| Site | Who | What makes it stand out |", "|---|---|---|", ...rows].join("\n");
}

const found = problems();
if (found.length) {
  console.error(found.join("\n"));
  process.exit(1);
}

const sections = { favourites: favourites() };
for (const list of Object.keys(LISTS)) sections[list] = table(list);

const readme = Object.entries(sections).reduce((text, [name, content]) => {
  const open = `<!-- ${name}:start -->`;
  const close = `<!-- ${name}:end -->`;
  const [before, rest] = text.split(open);
  const after = rest?.split(close)[1];
  if (after === undefined) throw new Error(`README.md has no ${name} markers`);
  return `${before}${open}\n${content}\n${close}${after}`;
}, read("README.md"));

fs.writeFileSync(new URL("README.md", root), readme);
console.log(`README.md written from ${sites.length} sites`);
