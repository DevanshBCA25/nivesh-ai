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
  await page.getByText("Understand your money with").waitFor();
  await page.getByText("Important:").first().waitFor();
  for (const m of ["Markets", "News", "Research & Tools", "Personal Finance"]) await page.getByRole("button", { name: m }).waitFor();
  await page.getByRole("button", { name: "Personal Finance" }).hover();
  await page.getByRole("link", { name: /^Calculators/ }).click();
  await page.waitForURL(/\/calculators/);
  await shot(page, "01-home");
});

await check("Risk quiz: back button + full flow", async () => {
  await page.goto(`${BASE}/quiz`);
  await page.getByText("Question 1 of 7").waitFor();
  await page.getByRole("button", { name: "25 - 40" }).click();
  await page.getByText("Question 2 of 7").waitFor();
  await page.getByText("← Back").click();
  await page.getByText("Question 1 of 7").waitFor();
  for (let i = 0; i < 7; i++) {
    await page.getByText(`Question ${i + 1} of 7`).waitFor();
    await page.locator("main button").nth(2).click();
  }
  await page.getByText("Your risk profile").waitFor();
  const prof = await page.locator("h1 span.gold-text").innerText();
  await shot(page, "02-quiz-result");
  return `profile=${prof}`;
});

await check("Quiz: short horizon forces Conservative", async () => {
  await page.goto(`${BASE}/quiz`);
  const picks = [3, 0, 3, 3, 3, 3, 3]; // horizon (Q2) = "Within 1 year"
  for (let i = 0; i < 7; i++) {
    await page.getByText(`Question ${i + 1} of 7`).waitFor();
    await page.locator("main button").nth(picks[i]).click();
  }
  await page.getByText("Your risk profile").waitFor();
  const prof = await page.locator("h1 span.gold-text").innerText();
  if (prof !== "Conservative") throw new Error(`got ${prof}`);
  await page.getByText("You need the money within a year").waitFor();
});

let fundUrl = "";
await check("MF search: parag parikh flexi", async () => {
  await page.goto(`${BASE}/mf`);
  await page.getByPlaceholder(/Type a fund name/).fill("parag parikh flexi");
  const first = page.locator("main ul a").first();
  await first.waitFor({ timeout: 30000 });
  const n = await page.locator("main ul a").count();
  const txt = await first.innerText();
  await shot(page, "03-mf-search");
  if (!/direct/i.test(txt)) throw new Error(`first result not Direct plan: ${txt}`);
  await first.click();
  await page.waitForURL(/\/mf\/\d+/);
  fundUrl = page.url();
  return `${n} results, first="${txt}"`;
});

await check("MF fund page: stats, risk meter, range, AI text, chart", async () => {
  await page.getByText("1-year return").waitFor({ timeout: 30000 });
  await page.getByText("Risk meter").waitFor();
  await page.getByText("Historical range").waitFor();
  await page.getByText("In plain English").waitFor();
  await page.locator(".recharts-area").first().waitFor();
  const stats = await page.locator("main .font-display.text-2xl").allInnerTexts();
  if (stats.some((s) => s === "NaN%" || s === "undefined")) throw new Error(`bad stat ${stats}`);
  await shot(page, "04-mf-fund");
  return `stats=${stats.join(" | ")}`;
});

await check("SIP from fund (historical range, goal)", async () => {
  await page.getByRole("link", { name: /See SIP range/ }).click();
  await page.getByText("this fund's own historical rolling returns").waitFor();
  await page.getByPlaceholder("e.g. 2000000").fill("2000000");
  await page.getByRole("button", { name: "Show the range" }).click();
  await page.getByText("You invest").waitFor({ timeout: 30000 });
  await page.getByText("you would need roughly").waitFor();
  const vals = await page.locator("main .card .font-display.text-2xl").allInnerTexts();
  await shot(page, "05-sip-fund");
  return vals.join(" | ");
});

await check("SIP without fund (assumed 6/11/15%)", async () => {
  await page.goto(`${BASE}/sip`);
  await page.getByRole("button", { name: "Show the range" }).click();
  await page.getByText("You invest").waitFor();
  const v = await page.locator("main .card .font-display.text-2xl").allInnerTexts();
  if (v[0] !== "₹6.00 L") throw new Error(`invested ${v[0]}`);
  return v.join(" | ");
});

await check("SIP: years 50 rejected with message", async () => {
  await page.goto(`${BASE}/sip`);
  await page.locator('input[type=number]').nth(1).fill("50");
  await page.getByRole("button", { name: "Show the range" }).click();
  const valid = await page.locator('input[type=number]').nth(1).evaluate((e) => e.checkValidity());
  if (valid) throw new Error("browser accepted 50 years");
});

await check("MF search: nonsense shows 'No matching fund'", async () => {
  await page.goto(`${BASE}/mf`);
  await page.getByPlaceholder(/Type a fund name/).fill("zzqqxx");
  await page.getByText("No matching fund found.").waitFor({ timeout: 20000 });
});

await check("MF: invalid scheme code shows friendly error", async () => {
  await page.goto(`${BASE}/mf/999999999`);
  await page.locator("p.text-rose-700").waitFor({ timeout: 30000 });
  return await page.locator("p.text-rose-700").innerText();
});

await check("Stocks search -> RELIANCE report", async () => {
  await page.goto(`${BASE}/stocks`);
  await page.getByPlaceholder(/NSE symbol/).fill("RELIANCE");
  await page.locator("ul button", { hasText: "RELIANCE INDUSTRIES" }).first().click();
  await page.waitForURL(/\/stocks\/RELIANCE/);
  await page.getByText("Beta (1y)").waitFor({ timeout: 30000 });
  await page.getByText("Strengths in the data").waitFor();
  await page.getByText("Points to watch").waitFor();
  await page.getByText("52-week range").first().waitFor();
  const stats = await page.locator("main .font-display.text-2xl").allInnerTexts();
  await shot(page, "06-stock-reliance");
  return stats.join(" | ");
});

await check("Stock with & in symbol (M&M)", async () => {
  await page.goto(`${BASE}/stocks`);
  await page.getByPlaceholder(/NSE symbol/).fill("M&M");
  await page.locator("button", { has: page.locator("span.font-semibold", { hasText: /^M&M$/ }) }).first().click();
  await page.getByText("Beta (1y)").waitFor({ timeout: 30000 });
  return page.url();
});

await check("Stock: unknown symbol shows friendly error", async () => {
  await page.goto(`${BASE}/stocks/NOSUCHSTOCK`);
  await page.locator("p.text-rose-700").waitFor({ timeout: 20000 });
  return await page.locator("p.text-rose-700").innerText();
});

await check("Compare: RELIANCE + TCS + M&M, period toggle", async () => {
  await page.goto(`${BASE}/compare?symbols=RELIANCE,TCS`);
  for (const s of ["M&M"]) {
    await page.getByPlaceholder("Add a stock…").fill(s);
    await page.locator("button", { has: page.locator("span.font-semibold", { hasText: new RegExp(`^${s}$`) }) }).first().click();
  }
  await page.locator("thead th").nth(3).waitFor({ timeout: 30000 });
  await page.locator(".recharts-line").first().waitFor();
  const cols = await page.locator("thead th").count();
  await page.getByRole("button", { name: "3Y" }).click();
  await page.waitForTimeout(1500);
  await page.getByText(/Chart covers/).waitFor();
  await shot(page, "07-compare");
  if (cols !== 4) throw new Error(`expected 3 stock columns, got ${cols - 1}`);
});

await check("Screener: loads, preset, sort", async () => {
  await page.goto(`${BASE}/screener`);
  await page.getByText(/stocks? match/).waitFor({ timeout: 30000 });
  const n1 = await page.locator("tbody tr").count();
  await page.getByRole("button", { name: /Steady movers/ }).click();
  await page.getByText(/stocks? match/).waitFor({ timeout: 30000 });
  await page.getByRole("button", { name: /^1Y/ }).click();
  await page.waitForTimeout(800);
  await page.getByText(/stocks? match/).waitFor({ timeout: 30000 });
  const n2 = await page.locator("tbody tr").count();
  await shot(page, "08-screener");
  if (!n1) throw new Error("no rows on default screen");
  return `default=${n1} rows, steady=${n2} rows`;
});

await check("Portfolio: add stock + fund, totals, remove", async () => {
  await page.goto(`${BASE}/portfolio`);
  await page.evaluate(() => localStorage.removeItem("nivesh.portfolio.v1"));
  await page.reload();
  await page.getByPlaceholder(/NSE symbol/).fill("TCS");
  await page.locator("button", { has: page.locator("span.font-semibold", { hasText: /^TCS$/ }) }).first().click();
  await page.getByPlaceholder("Number of shares").fill("10");
  await page.getByPlaceholder(/Average buy price/).fill("3000");
  await page.getByRole("button", { name: "Add holding" }).click();
  await page.getByText("Current value").waitFor({ timeout: 30000 });
  await page.getByRole("button", { name: "Mutual fund" }).click();
  await page.getByPlaceholder("Search a mutual fund…").fill("parag parikh flexi");
  await page.locator("form ul button").first().click({ timeout: 30000 });
  await page.getByPlaceholder("Number of units").fill("100");
  await page.getByPlaceholder(/Average buy NAV/).fill("50");
  await page.getByRole("button", { name: "Add holding" }).click();
  await page.locator("tbody tr").nth(1).waitFor({ timeout: 30000 });
  await page.getByText(/Funds \d+%/).waitFor({ timeout: 30000 });
  await page.reload();
  await page.locator("tbody tr").nth(1).waitFor({ timeout: 30000 });
  const vals = await page.locator("main .font-display.text-2xl").allInnerTexts();
  await shot(page, "09-portfolio");
  await page.getByRole("button", { name: /^Remove / }).first().click();
  await page.waitForTimeout(1500);
  const left = await page.locator("tbody tr").count();
  if (left !== 1) throw new Error(`expected 1 row after remove, got ${left}`);
  return vals.join(" | ");
});

await check("News page renders (list or empty-state)", async () => {
  await page.goto(`${BASE}/news`);
  await page.getByText(/GDELT|No recent headlines|not available/).first().waitFor({ timeout: 30000 });
  await shot(page, "10-news");
});

await check("Markets: indices, breadth, movers tabs", async () => {
  await page.goto(`${BASE}/markets`);
  await page.getByText("Indian markets today").waitFor({ timeout: 30000 });
  await page.getByText("Market breadth").waitFor();
  await page.getByText("Sectors today").waitFor();
  const n = await page.locator("tbody tr").count();
  for (const t of ["Top losers", "Most active", "At 52-week high"]) {
    await page.getByRole("button", { name: t }).click();
    await page.locator("tbody tr").first().waitFor();
  }
  await shot(page, "11-markets");
  if (n < 5) throw new Error(`only ${n} gainers`);
  return `${n} gainers`;
});

await check("Watchlists: add, second list, rename, persist, remove", async () => {
  await page.goto(`${BASE}/watchlists`);
  await page.evaluate(() => localStorage.removeItem("nivesh.watchlists.v1"));
  await page.reload();
  await page.getByRole("button", { name: "+ TCS" }).click();
  await page.getByPlaceholder(/Add a stock to/).fill("INFY");
  await page.locator("button", { has: page.locator("span.font-semibold", { hasText: /^INFY$/ }) }).first().click();
  await page.locator("tbody tr").nth(1).waitFor({ timeout: 30000 });
  await page.getByText("Up today").waitFor();
  await page.getByRole("button", { name: "+ New list" }).click();
  await page.keyboard.press("Control+A");
  await page.keyboard.type("Banks");
  await page.keyboard.press("Enter");
  await page.getByPlaceholder(/Add a stock to/).fill("HDFCBANK");
  await page.locator("button", { has: page.locator("span.font-semibold", { hasText: /^HDFCBANK$/ }) }).first().click();
  await page.locator("tbody tr").first().waitFor({ timeout: 30000 });
  await page.reload();
  await page.getByRole("button", { name: /Banks \(1\)/ }).waitFor();
  await page.getByRole("button", { name: /My watchlist \(2\)/ }).click();
  await page.locator("tbody tr").nth(1).waitFor({ timeout: 30000 });
  await shot(page, "12-watchlists");
  await page.getByRole("button", { name: "Remove TCS" }).click();
  if ((await page.locator("tbody tr").count()) !== 1) throw new Error("remove failed");
});

await check("Stock page: add to watchlist button", async () => {
  await page.goto(`${BASE}/stocks/RELIANCE`);
  await page.getByRole("button", { name: /Add to watchlist/ }).click();
  const menu = page.getByRole("button", { name: "My watchlist" });
  if (await menu.isVisible().catch(() => false)) await menu.click();
  await page.getByRole("button", { name: /In watchlist/ }).waitFor();
});

await check("Menus lead to indices, sectors, bonds, ETFs, gold", async () => {
  const counts = [];
  for (const [path, text] of [["/markets/indices", "Broad market"], ["/markets/sectors", "Nifty IT"], ["/markets/bonds", "Nifty 10 yr Benchmark G-Sec"],
    ["/markets/etfs", "NIFTYBEES"], ["/markets/etfs?kind=Gold", "GOLDBEES"]]) {
    await page.goto(BASE + path);
    await page.getByText(text).first().waitFor({ timeout: 30000 });
    counts.push(await page.locator("tbody tr").count());
  }
  await shot(page, "13-gold");
  return counts.join(" / ") + " rows";
});

await check("News sections switch", async () => {
  await page.goto(`${BASE}/news?c=economy`);
  await page.getByRole("heading", { name: "Economy & Policy news" }).waitFor();
  await page.getByRole("link", { name: "Tech" }).first().click();
  await page.getByRole("heading", { name: "Tech news" }).waitFor();
});

await check("Advanced chart: ranges and overlays", async () => {
  await page.goto(`${BASE}/charts?s=RELIANCE`);
  await page.locator(".recharts-area").first().waitFor({ timeout: 30000 });
  await page.getByRole("button", { name: "3M", exact: true }).click();
  await page.getByRole("button", { name: /200-day avg/ }).click();
  await page.getByRole("button", { name: /vs Nifty 50/ }).click();
  await page.waitForTimeout(400);
  const lines = await page.locator(".recharts-line").count();
  await shot(page, "14-chart");
  if (lines < 3) throw new Error(`expected 3 overlay lines, got ${lines}`);
});

await check("Calculators: EMI, PPF and tax numbers", async () => {
  await page.goto(`${BASE}/calculators?c=emi`);
  await page.getByRole("button", { name: "Home loan example" }).click();
  const emiTxt = await page.getByTestId("out-Monthly EMI").innerText();
  if (emiTxt !== "₹21,696") throw new Error(`EMI ${emiTxt}`);
  await page.goto(`${BASE}/calculators?c=ppf`);
  const ppfTxt = await page.getByTestId("out-Maturity value").innerText();
  await page.goto(`${BASE}/calculators?c=tax`);
  await page.locator('input[type=number]').first().fill("1275000");
  await page.locator('input[type=number]').nth(2).fill("0");
  const t = await page.getByTestId("out-New regime tax").innerText();
  if (t !== "₹0") throw new Error(`new regime tax at 12.75L salary = ${t}`);
  await shot(page, "15-tax");
  return `EMI ${emiTxt}, PPF ${ppfTxt}`;
});

await check("Learn guide page", async () => {
  await page.goto(`${BASE}/learn/loans`);
  await page.getByRole("heading", { name: "Loans & EMIs" }).waitFor();
  await page.getByRole("link", { name: "EMI calculator →" }).waitFor();
  await page.locator("figure .recharts-bar-rectangle").first().waitFor();
  await page.getByText("Common questions").waitFor();
  let charts = 0;
  for (const g of ["banking", "credit-cards", "insurance", "taxes", "investing", "mutual-funds", "stock-market"]) {
    await page.goto(`${BASE}/learn/${g}`);
    await page.locator("figure .recharts-surface").first().waitFor({ timeout: 30000 });
    charts++;
  }
  await page.goto(`${BASE}/learn`);
  const cards = await page.locator('main a[href^="/learn/"] svg').count();
  if (cards < 8) throw new Error(`only ${cards} guide images`);
  return `${charts + 1} guide charts, ${cards} images`;
});

await check("Mobile menu opens and navigates", async () => {
  const m = await newPage({ width: 375, height: 800 });
  await m.goto(BASE);
  await m.getByRole("button", { name: "Menu" }).click();
  await m.getByRole("link", { name: "Currencies" }).click();
  await m.waitForURL(/currencies/);
});

await check("Login page without Supabase keys", async () => {
  await page.goto(`${BASE}/login`);
  await page.getByText(/Sign-in is not set up yet/).waitFor();
});

await check("Feature pages open with 2-3 example items", async () => {
  await page.goto(`${BASE}/stocks`);
  await page.locator('main a.card[href^="/stocks/"]').nth(2).waitFor({ timeout: 30000 });
  await page.goto(`${BASE}/mf`);
  await page.locator('main a.card[href^="/mf/"]').nth(2).waitFor({ timeout: 30000 });
  await page.goto(`${BASE}/compare`);
  await page.locator(".recharts-line").first().waitFor({ timeout: 30000 });
  await page.evaluate(() => localStorage.removeItem("nivesh.portfolio.v1"));
  await page.goto(`${BASE}/portfolio`);
  await page.getByText("Example portfolio.").waitFor({ timeout: 30000 });
  await page.getByText("Current value").waitFor({ timeout: 30000 });
  await shot(page, "16-portfolio-example");
  return "stocks, funds, compare, portfolio example";
});

await check("Going back to a page does not fetch its data again", async () => {
  const seen = [];
  const onReq = (r) => { if (r.url().includes("/markets/overview")) seen.push(r.url()); };
  page.on("request", onReq);
  await page.goto(`${BASE}/markets`);
  await page.getByText("Top gainers").waitFor({ timeout: 30000 });
  const first = seen.length;
  await page.locator('a[href="/watchlists"]:visible').first().click();
  await page.waitForURL(/watchlists/);
  await page.goBack();
  await page.getByText("Top gainers").waitFor();
  page.off("request", onReq);
  if (seen.length !== first) throw new Error(`overview fetched ${seen.length} times`);
  return `${first} fetch for two visits`;
});

await check("Paper trading: buy, sell, value", async () => {
  await page.goto(`${BASE}/paper`);
  await page.evaluate(() => localStorage.removeItem("nivesh.paper.v1"));
  await page.reload();
  await page.getByText("Place a practice order").waitFor();
  await page.getByRole("button", { name: "TCS", exact: true }).click();
  await page.getByLabel("Quantity").fill("5");
  await page.locator("form .font-display.text-2xl", { hasText: "₹" }).waitFor({ timeout: 30000 });
  await page.getByRole("button", { name: "Place order" }).click();
  await page.locator('[data-testid="paper-ok"]').waitFor();
  await page.getByRole("button", { name: "Sell", exact: true }).first().click();
  await page.getByLabel("Quantity").fill("2");
  await page.getByRole("button", { name: "Place order" }).click();
  await page.getByText(/Sold 2 TCS/).waitFor();
  const held = await page.locator("table tbody tr").count();
  await page.getByLabel("Quantity").fill("999999");
  await page.getByRole("button", { name: "Buy", exact: true }).click();
  await page.getByRole("button", { name: "Place order" }).click();
  await page.getByText(/Not enough virtual cash/).waitFor();
  await shot(page, "17-paper");
  if (held !== 1) throw new Error(`expected 1 holding, got ${held}`);
  return "buy 5, sell 2, over-limit rejected";
});

await check("Learn quiz saves progress and badge", async () => {
  await page.goto(`${BASE}/learn/investing`);
  await page.evaluate(() => localStorage.removeItem("nivesh.learn.v1"));
  await page.reload();
  const quiz = page.locator('[data-testid="learn-quiz"]');
  await quiz.waitFor();
  for (const a of ["6 years", "Low-risk options like savings, FD or liquid funds", "Reduces the damage from any single fall"]) {
    await quiz.getByRole("button", { name: a }).click();
  }
  await quiz.getByText("3 / 3").waitFor();
  await page.goto(`${BASE}/learn`);
  await page.getByText("1 of 8 guides completed").waitFor();
  return "3/3, progress saved";
});

await check("Trust page and Hindi toggle", async () => {
  await page.goto(`${BASE}/about`);
  await page.getByRole("heading", { name: "How Nivesh AI works" }).waitFor();
  await page.getByText("Formulas we use").waitFor();
  await page.getByRole("button", { name: "Change language" }).first().click();
  await page.getByRole("heading", { name: "निवेश AI कैसे काम करता है" }).waitFor();
  await page.getByText("ज़रूरी:").waitFor();
  await page.goto(`${BASE}/`);
  await page.getByText("आज एक नज़र में").waitFor();
  await shot(page, "18-hindi-home");
  await page.getByRole("button", { name: "Change language" }).first().click();
  await page.getByText("Today at a glance").waitFor();
  return "Hindi on and off";
});

await check("Disclaimer on every page", async () => {
  for (const p of ["/", "/quiz", "/mf", "/sip", "/stocks", "/compare", "/screener", "/portfolio", "/news", "/markets", "/watchlists", "/markets/indices", "/markets/etfs", "/calculators", "/learn", "/charts", "/login", "/watchlist", "/account", "/paper", "/about"]) {
    await page.goto(BASE + p);
    await page.getByText("Important:").first().waitFor({ timeout: 10000 });
  }
});

const mob = await newPage({ width: 375, height: 800 });
for (const [n, path, waitText] of [
  ["home", "/", "Understand your money with"],
  ["fund", fundUrl.replace(BASE, ""), "1-year return"],
  ["stock", "/stocks/RELIANCE", "Beta (1y)"],
  ["compare", "/compare?symbols=RELIANCE,TCS", "Volatility"],
  ["sip", "/sip", "SIP goal calculator"],
  ["screener", "/screener", "stocks match"],
  ["portfolio", "/portfolio", "Your holdings stay on this device"],
  ["quiz", "/quiz", "Question 1 of 7"],
  ["markets", "/markets", "Market breadth"],
  ["watchlists", "/watchlists", "My watchlists"],
  ["indices", "/markets/indices", "Broad market"],
  ["calculators", "/calculators?c=retirement", "Corpus needed"],
  ["chart", "/charts?s=TCS", "50-day avg"],
  ["learn", "/learn/insurance", "Term life insurance"],
  ["paper", "/paper", "Place a practice order"],
  ["about", "/about", "Formulas we use"],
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
