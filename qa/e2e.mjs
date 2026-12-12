import { chromium } from "playwright";
import fs from "fs";

const BASE = "http://localhost:3000";
const OUT = process.argv[2] || "/tmp/qa-shots";
fs.mkdirSync(OUT, { recursive: true });
const results = [];
const consoleErrors = [];

const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true });

async function newPage(viewport = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(`${page.url()} :: ${m.text()}`); });
  page.on("pageerror", (e) => consoleErrors.push(`${page.url()} :: PAGEERROR ${e.message}`));
  return page;
}

async function check(name, fn) {
  const t0 = Date.now();
  try {
    const note = await fn();
    results.push({ name, ok: true, ms: Date.now() - t0, note: note ?? "" });
  } catch (e) {
    results.push({ name, ok: false, ms: Date.now() - t0, note: String(e.message).split("\n")[0] });
  }
}
const shot = (p, n) => p.screenshot({ path: `${OUT}/${n}.png`, fullPage: true });
const noOverflow = async (p) => {
  const [sw, iw] = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  if (sw > iw + 1) throw new Error(`horizontal overflow ${sw}px > ${iw}px`);
};

const page = await newPage();

await check("Home page + disclaimer + nav", async () => {
  await page.goto(BASE);
  await page.getByText("Nivesh ko samjho").waitFor();
  await page.getByText("Zaroori soochna").waitFor();
  for (const l of ["Risk Quiz", "Mutual Funds", "Stocks", "Compare", "SIP Calculator"]) await page.getByRole("link", { name: l }).first().waitFor();
  await shot(page, "01-home");
});

await check("Risk quiz: back button + full flow", async () => {
  await page.goto(`${BASE}/quiz`);
  await page.getByText("Sawaal 1 / 7").waitFor();
  await page.getByRole("button", { name: "25 - 40" }).click();
  await page.getByText("Sawaal 2 / 7").waitFor();
  await page.getByText("Peeche jao").click();
  await page.getByText("Sawaal 1 / 7").waitFor();
  for (let i = 0; i < 7; i++) {
    await page.getByText(`Sawaal ${i + 1} / 7`).waitFor();
    await page.locator("main button").nth(2).click();
  }
  await page.getByText("Aapka risk profile:").waitFor();
  const prof = await page.locator("h1 span").innerText();
  await shot(page, "02-quiz-result");
  return `profile=${prof}`;
});

await check("Quiz: short horizon forces Conservative", async () => {
  await page.goto(`${BASE}/quiz`);
  const picks = [3, 0, 3, 3, 3, 3, 3]; // horizon (Q2) = "1 saal se kam"
  for (let i = 0; i < 7; i++) {
    await page.getByText(`Sawaal ${i + 1} / 7`).waitFor();
    await page.locator("main button").nth(picks[i]).click();
  }
  await page.getByText("Aapka risk profile:").waitFor();
  const prof = await page.locator("h1 span").innerText();
  if (prof !== "Conservative") throw new Error(`got ${prof}`);
  await page.getByText("Paisa 1 saal mein chahiye").waitFor();
});

let fundUrl = "";
await check("MF search: parag parikh flexi", async () => {
  await page.goto(`${BASE}/mf`);
  await page.getByPlaceholder("Fund ka naam...").fill("parag parikh flexi");
  const first = page.locator("ul a").first();
  await first.waitFor({ timeout: 30000 });
  const n = await page.locator("ul a").count();
  const txt = await first.innerText();
  await shot(page, "03-mf-search");
  if (!/direct/i.test(txt)) throw new Error(`first result not Direct plan: ${txt}`);
  await first.click();
  await page.waitForURL(/\/mf\/\d+/);
  fundUrl = page.url();
  return `${n} results, first="${txt}"`;
});

await check("MF fund page: stats, risk meter, range, AI text, chart", async () => {
  await page.getByText("1 saal return").waitFor({ timeout: 30000 });
  await page.getByText("Risk meter").waitFor();
  await page.getByText("Pichhle data ki range").waitFor();
  await page.getByText("Aasaan bhasha mein").waitFor();
  await page.locator(".recharts-area").first().waitFor();
  const stats = await page.locator("main .text-2xl.font-semibold").allInnerTexts();
  if (stats.some((s) => s === "NaN%" || s === "undefined")) throw new Error(`bad stat ${stats}`);
  await shot(page, "04-mf-fund");
  return `stats=${stats.join(" | ")}`;
});

await check("SIP from fund (historical range, goal)", async () => {
  await page.getByRole("link", { name: /SIP range dekho/ }).click();
  await page.getByText("pichhle rolling returns").waitFor();
  await page.getByPlaceholder("jaise 2000000").fill("2000000");
  await page.getByRole("button", { name: "Range dekho" }).click();
  await page.getByText("Aap lagaoge").waitFor({ timeout: 30000 });
  await page.getByText("ke goal ke liye").waitFor();
  const vals = await page.locator("main .text-xl.font-semibold").allInnerTexts();
  await shot(page, "05-sip-fund");
  return vals.join(" | ");
});

await check("SIP without fund (assumed 6/11/15%)", async () => {
  await page.goto(`${BASE}/sip`);
  await page.getByRole("button", { name: "Range dekho" }).click();
  await page.getByText("Aap lagaoge").waitFor();
  const v = await page.locator("main .text-xl.font-semibold").allInnerTexts();
  if (v[0] !== "₹6.00 L") throw new Error(`invested ${v[0]}`);
  return v.join(" | ");
});

await check("SIP: years 50 rejected with message", async () => {
  await page.goto(`${BASE}/sip`);
  await page.locator('input[type=number]').nth(1).fill("50");
  await page.getByRole("button", { name: "Range dekho" }).click();
  const valid = await page.locator('input[type=number]').nth(1).evaluate((e) => e.checkValidity());
  if (valid) throw new Error("browser accepted 50 years");
});

await check("MF search: nonsense shows 'nahi mila'", async () => {
  await page.goto(`${BASE}/mf`);
  await page.getByPlaceholder("Fund ka naam...").fill("zzqqxx");
  await page.getByText("Koi fund nahi mila.").waitFor({ timeout: 20000 });
});

await check("MF: invalid scheme code shows friendly error", async () => {
  await page.goto(`${BASE}/mf/999999999`);
  await page.locator("p.text-red-600").waitFor({ timeout: 30000 });
  return await page.locator("p.text-red-600").innerText();
});

await check("Stocks search -> RELIANCE report", async () => {
  await page.goto(`${BASE}/stocks`);
  await page.getByPlaceholder(/Symbol/).fill("RELIANCE");
  await page.getByRole("button", { name: /^RELIANCE/ }).first().click();
  await page.waitForURL(/\/stocks\/RELIANCE/);
  await page.getByText("Beta (1 saal)").waitFor({ timeout: 30000 });
  await page.getByText("Achhi baatein").waitFor();
  await page.getByText("Dhyan dene wali baatein").waitFor();
  await page.getByText("52-week range").waitFor();
  const stats = await page.locator("main .text-2xl.font-semibold").allInnerTexts();
  await shot(page, "06-stock-reliance");
  return stats.join(" | ");
});

await check("Stock with & in symbol (M&M)", async () => {
  await page.goto(`${BASE}/stocks`);
  await page.getByPlaceholder(/Symbol/).fill("M&M");
  await page.locator("button", { has: page.locator("span.font-semibold", { hasText: /^M&M$/ }) }).first().click();
  await page.getByText("Beta (1 saal)").waitFor({ timeout: 30000 });
  return page.url();
});

await check("Stock: unknown symbol shows friendly error", async () => {
  await page.goto(`${BASE}/stocks/NOSUCHSTOCK`);
  await page.locator("p.text-red-600").waitFor({ timeout: 20000 });
  return await page.locator("p.text-red-600").innerText();
});

await check("Compare: RELIANCE + TCS + M&M, period toggle", async () => {
  await page.goto(`${BASE}/compare?symbols=RELIANCE`);
  for (const s of ["TCS", "M&M"]) {
    await page.getByPlaceholder("Stock jodo...").fill(s);
    await page.locator("button", { has: page.locator("span.font-semibold", { hasText: new RegExp(`^${s}$`) }) }).first().click();
  }
  await page.locator("thead th").nth(3).waitFor({ timeout: 30000 });
  await page.locator(".recharts-line").first().waitFor();
  const cols = await page.locator("thead th").count();
  await page.getByRole("button", { name: "3 saal" }).click();
  await page.waitForTimeout(1500);
  await page.getByText(/data hai/).waitFor();
  await shot(page, "07-compare");
  if (cols !== 4) throw new Error(`expected 3 stock columns, got ${cols - 1}`);
});

await check("Login page without Supabase keys", async () => {
  await page.goto(`${BASE}/login`);
  await page.getByText(/Login abhi set up nahi hai/).waitFor();
});

await check("Disclaimer on every page", async () => {
  for (const p of ["/", "/quiz", "/mf", "/sip", "/stocks", "/compare", "/login", "/watchlist", "/account"]) {
    await page.goto(BASE + p);
    await page.getByText("Zaroori soochna").waitFor({ timeout: 10000 });
  }
});

const mob = await newPage({ width: 375, height: 800 });
for (const [n, path, waitText] of [
  ["home", "/", "Nivesh ko samjho"],
  ["fund", fundUrl.replace(BASE, ""), "1 saal return"],
  ["stock", "/stocks/RELIANCE", "Beta (1 saal)"],
  ["compare", "/compare?symbols=RELIANCE,TCS", "Volatility"],
  ["sip", "/sip", "SIP goal calculator"],
]) {
  await check(`Mobile 375px: ${n} (no sideways scroll)`, async () => {
    await mob.goto(BASE + path);
    await mob.getByText(waitText).first().waitFor({ timeout: 30000 });
    await mob.waitForTimeout(500);
    await shot(mob, `m-${n}`);
    await noOverflow(mob);
  });
}

await browser.close();
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify({ results, consoleErrors }, null, 2));
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}  (${r.ms}ms)  ${r.note}`);
console.log(`\nconsole errors: ${consoleErrors.length}`);
consoleErrors.slice(0, 15).forEach((e) => console.log("  " + e));
