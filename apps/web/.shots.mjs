import { chromium } from "playwright";
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"] });
const errors = [];
async function open(viewport, { mobile = false, cores = 4 } = {}) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((value) => {
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => value });
    Object.defineProperty(navigator, "deviceMemory", { get: () => 8 });
  }, cores);
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(`[pageerror] ${e.message}`));
  await page.goto("http://localhost:3128/", { waitUntil: "networkidle" });
  await page.waitForTimeout(4500);
  return page;
}
async function shot(page, path) { await page.screenshot({ path, timeout: 120000, animations: "disabled" }); }

const page = await open({ width: 1440, height: 900 }, { cores: 4 });
console.log("desktop:", await page.evaluate(() => document.documentElement.dataset.quality));
await shot(page, "/tmp/v2-hero.png");
for (const id of ["constat", "voix", "acces", "confort", "langage", "terrain", "liens"]) {
  await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  await shot(page, `/tmp/v2-${id}.png`);
}

const mobile = await open({ width: 390, height: 844 }, { mobile: true, cores: 8 });
console.log("mobile:", await mobile.evaluate(() => document.documentElement.dataset.quality));
console.log("dock:", await mobile.evaluate(() => {
  const nav = document.querySelector("nav[aria-label]");
  const cta = document.querySelector(".cta-wall");
  const r = nav?.getBoundingClientRect();
  const c = cta?.getBoundingClientRect();
  return { dockTop: r?.top, dockH: r?.height, ctaClass: cta?.className, ctaTop: c?.top, ctaBottom: c?.bottom };
}));
await shot(mobile, "/tmp/v2-m-hero.png");
for (const id of ["constat", "liens"]) {
  await mobile.locator(`#${id}`).scrollIntoViewIfNeeded();
  await mobile.waitForTimeout(700);
  await shot(mobile, `/tmp/v2-m-${id}.png`);
}
console.log("errors:", errors.slice(0, 10));
await browser.close();
