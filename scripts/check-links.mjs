import fs from "node:fs";

const sites = JSON.parse(fs.readFileSync(new URL("../data/sites.json", import.meta.url), "utf8"));
const links = [...new Set(sites.flatMap((s) => [s.url, s.evidence.url]).filter(Boolean))];

// One queue per host: Awwwards answers 429 when several requests arrive together.
const queues = Map.groupBy(links, (url) => new URL(url).hostname);

async function status(url) {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(20_000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; link-check)" },
    });
    return response.status;
  } catch (error) {
    return error.name === "TimeoutError" ? "timeout" : (error.cause?.code ?? error.message);
  }
}

const failed = [];
await Promise.all(
  [...queues.values()].map(async (queue) => {
    for (const [i, url] of queue.entries()) {
      if (i > 0) await new Promise((resolve) => setTimeout(resolve, 2000));
      const result = await status(url);
      if (result !== 200) failed.push(`${result}  ${url}`);
    }
  }),
);

console.log(`${links.length - failed.length} of ${links.length} links answered 200`);
if (failed.length) console.log(failed.sort().join("\n"));
