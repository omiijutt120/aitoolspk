import fs from "node:fs";

const SITEMAP = "https://aitoolspk.tech/sitemap.xml";
const OUT = process.argv[2] || "crawl.json";
const CONC = 6;

const xml = await (await fetch(SITEMAP)).text();
const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);

const strip = (s) =>
  s
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

function first(re, s) {
  const m = s.match(re);
  return m ? m[1].trim() : null;
}

async function check(url) {
  const t0 = Date.now();
  try {
    const res = await fetch(url, { redirect: "follow", headers: { "user-agent": "Mozilla/5.0 SEOAudit/1.0" } });
    const html = await res.text();
    const bytes = Buffer.byteLength(html);
    const ld = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
    const types = [];
    for (const m of ld) {
      try {
        const parsed = JSON.parse(m[1]);
        const arr = Array.isArray(parsed) ? parsed : parsed["@graph"] || [parsed];
        for (const o of arr) if (o && o["@type"]) types.push([].concat(o["@type"]).join("|"));
      } catch {
        types.push("INVALID_JSON");
      }
    }
    const body = html.replace(/<head[\s\S]*?<\/head>/i, " ");
    return {
      url,
      status: res.status,
      ms: Date.now() - t0,
      bytes,
      title: first(/<title[^>]*>([\s\S]*?)<\/title>/i, html),
      desc: first(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i, html),
      h1: (body.match(/<h1[\s>]/gi) || []).length,
      canonical: first(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i, html),
      robots: first(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']*)["']/i, html),
      words: strip(body).split(/\s+/).filter(Boolean).length,
      imgs: (html.match(/<img[\s>]/gi) || []).length,
      noalt: (html.match(/<img(?![^>]*\balt=)[^>]*>/gi) || []).length,
      lazyfirst: /<img[^>]+loading=["']lazy["']/i.test(body),
      ldtypes: types,
      hreflang: (html.match(/hreflang=/gi) || []).length,
    };
  } catch (e) {
    return { url, status: 0, error: String(e) };
  }
}

const out = [];
let i = 0;
async function worker() {
  while (i < urls.length) {
    const u = urls[i++];
    out.push(await check(u));
    if (out.length % 20 === 0) process.stderr.write(`${out.length}/${urls.length}\n`);
  }
}
await Promise.all(Array.from({ length: CONC }, worker));
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(`done ${out.length}`);
