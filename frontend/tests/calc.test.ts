// Run with: npm test   (Node's built-in test runner; no extra packages)
import assert from "node:assert/strict";
import { test } from "node:test";
import { cagr, emi, fd, incomeTax, inflation, lumpsum, ppf, rd, retirement, sipNeeded } from "../src/lib/calc.ts";

const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("EMI matches the standard formula (₹10 lakh, 8.5%, 20 years ≈ ₹8,678)", () => {
  const r = emi(1_000_000, 8.5, 20);
  near(r.emi, 8678.23, 0.5);
  near(r.schedule.at(-1)!.balance, 0, 1);
  near(r.schedule.reduce((s, y) => s + y.principal, 0), 1_000_000, 1);
});

test("lumpsum, FD, inflation, CAGR", () => {
  near(lumpsum(100000, 10, 2).value, 121000, 0.01);
  near(fd(100000, 8, 1, 4).value, 108243.22, 0.01);          // quarterly compounding
  near(inflation(100, 6, 10).future, 179.08, 0.01);
  near(cagr(100, 200, 5), 0.148698, 1e-6);
});

test("RD matches the bank formula M = R((1+i)^n - 1) / (1 - (1+i)^(-1/3)), i = r/400, n = quarters", () => {
  const i = 7 / 400, n = 4;
  near(rd(1000, 7, 12).value, (1000 * (Math.pow(1 + i, n) - 1)) / (1 - Math.pow(1 + i, -1 / 3)), 1);
});

test("PPF: ₹1.5 lakh a year for 15 years at 7.1% ≈ ₹40.68 lakh", () => {
  near(ppf(150000, 7.1, 15).value, 4068209, 50);
});

test("SIP needed reaches the target", () => {
  const m = sipNeeded(1_000_000, 12, 10);
  let v = 0;
  for (let i = 0; i < 120; i++) v = (v + m) * 1.01;
  near(v, 1_000_000, 1);
});

test("retirement corpus is positive and SIP closes the gap", () => {
  const r = retirement({ age: 30, retireAge: 60, lifeAge: 85, monthlyExpense: 50000, inflationPct: 6,
    preReturnPct: 11, postReturnPct: 7, existing: 0 });
  assert.ok(r.corpus > r.firstYearExpense * 15 && r.corpus < r.firstYearExpense * 25);
  assert.ok(r.monthlySip > 0);
});

test("income tax FY 2026-27: rebate, marginal relief, old regime", () => {
  assert.equal(incomeTax({ salary: 1_275_000, otherIncome: 0, oldDeductions: 0, salaried: true }).new.tax, 0);
  // ₹13 lakh taxable: slab tax 75,000 (below the ₹1 lakh relief cap) + 4% cess
  assert.equal(incomeTax({ salary: 0, otherIncome: 1_300_000, oldDeductions: 0, salaried: false }).new.tax, 78000);
  // ₹12.1 lakh taxable: relief caps tax at the ₹10,000 above ₹12 lakh
  assert.equal(incomeTax({ salary: 0, otherIncome: 1_210_000, oldDeductions: 0, salaried: false }).new.tax, 10400);
  // old regime: ₹10 lakh salary, ₹1.5 lakh deductions -> taxable 8 lakh -> 12,500 + 60,000 = 72,500 + cess
  assert.equal(incomeTax({ salary: 1_000_000, otherIncome: 0, oldDeductions: 150000, salaried: true }).old.tax, 75400);
});
