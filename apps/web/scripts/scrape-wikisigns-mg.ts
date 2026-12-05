import { writeFileSync, mkdirSync } from "node:fs";

type Entry = { id: string; glose: string; url: string; locale: string; source: string; license: string; youtubeId: string | null };

const LIST_URL = "https://wikisigns.org/list/madagascar/malagasy";
const OUT_FILE = "packages/atlas/src/data/signs.mg.json";

// Wikisigns is CC BY-SA 4.0: the output keeps each entry's url and license for attribution
// (packages/atlas/src/data/CREDITS.md). The client says who it is instead of posing as a browser.
async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, { headers: { "User-Agent": "olympe-atlas-dictionary-import" } });
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return res.text();
}

async function main() {
  // Load existing entries (glose list) from index page
  const indexHtml = await fetchText(LIST_URL);
  // Collect all sign page links across paginated index
  const links = new Set<string>();
  let page = 0;
  while (true) {
    const html = page === 0 ? indexHtml : await fetchText(`${LIST_URL}?page=${page}`);
    const found = [...html.matchAll(/href="(\/madagascar\/malagasy\/[^"]+)"/g)]
      .map((m) => m[1])
      .filter((l): l is string => l !== undefined);
    if (found.length === 0) break;
    found.forEach((l) => links.add(l));
    // check next page link
    if (!html.includes(`?page=${page + 1}`)) break;
    page++;
    if (page > 20) break;
  }

  const entries: Entry[] = [];
  const failed: string[] = [];
  let i = 0;
  for (const href of links) {
    i++;
    const glose = decodeURIComponent((href.split("/").pop() ?? "").replace(/%20/g, " "));
    let youtubeId: string | null = null;
    try {
      const html = await fetchText(`https://www.wikisigns.org${href}`);
      const m = html.match(/youtube\.com\/embed\/([A-Za-z0-9_-]+)/);
      youtubeId = m ? (m[1] ?? null) : null;
    } catch (error) {
      failed.push(`${href}: ${String(error)}`);
    }
    entries.push({
      id: `mg-${glose}`,
      glose,
      url: `https://www.wikisigns.org${href}`,
      youtubeId,
      locale: "mg",
      source: "wikisigns",
      license: "CC BY-SA 4.0",
    });
    if (i % 50 === 0) console.log(`processed ${i}/${links.size}`);
    await new Promise((r) => setTimeout(r, 200));
  }

  mkdirSync("packages/atlas/src/data", { recursive: true });
  writeFileSync(OUT_FILE, JSON.stringify(entries, null, 2));
  console.log(`Wrote ${entries.length} entries to ${OUT_FILE}`);
  if (failed.length > 0) console.warn(`No video for ${failed.length} entries:\n${failed.join("\n")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
