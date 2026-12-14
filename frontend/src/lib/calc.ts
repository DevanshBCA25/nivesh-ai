/** Personal-finance formulas. All rates are yearly percentages (e.g. 8.5 means 8.5%). */

export function lumpsum(p: number, ratePct: number, years: number) {
  const value = p * Math.pow(1 + ratePct / 100, years);
  return { invested: p, value, gain: value - p };
}

export function emi(principal: number, ratePct: number, years: number) {
  const n = Math.round(years * 12);
  const r = ratePct / 1200;
  const pay = r === 0 ? principal / n : (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const schedule: { year: number; principal: number; interest: number; balance: number }[] = [];
  let bal = principal;
  for (let y = 1; y <= Math.ceil(n / 12); y++) {
    let pp = 0, ii = 0;
    for (let m = 0; m < 12 && (y - 1) * 12 + m < n; m++) {
      const int = bal * r;
      const prin = Math.min(pay - int, bal);
      ii += int; pp += prin; bal -= prin;
    }
    schedule.push({ year: y, principal: pp, interest: ii, balance: Math.max(bal, 0) });
  }
  return { emi: pay, total: pay * n, interest: pay * n - principal, schedule };
}

/** Fixed deposit, compounded `perYear` times a year (Indian banks usually compound quarterly). */
export function fd(p: number, ratePct: number, years: number, perYear = 4) {
  const value = p * Math.pow(1 + ratePct / 100 / perYear, perYear * years);
  return { invested: p, value, interest: value - p };
}

/** Recurring deposit: monthly instalment, quarterly compounding (the usual Indian bank method). */
export function rd(monthly: number, ratePct: number, months: number) {
  let value = 0;
  for (let i = 0; i < months; i++) {
    const remainingYears = (months - i) / 12;
    value += monthly * Math.pow(1 + ratePct / 400, 4 * remainingYears);
  }
  return { invested: monthly * months, value, interest: value - monthly * months };
}

/** PPF: yearly deposit at the start of each year, interest compounded yearly. */
export function ppf(yearly: number, ratePct: number, years = 15) {
  let bal = 0;
  const rows: { year: number; deposit: number; interest: number; balance: number }[] = [];
  for (let y = 1; y <= years; y++) {
    bal += yearly;
    const int = bal * (ratePct / 100);
    bal += int;
    rows.push({ year: y, deposit: yearly, interest: int, balance: bal });
  }
  return { invested: yearly * years, value: bal, interest: bal - yearly * years, rows };
}

export function inflation(cost: number, ratePct: number, years: number) {
  const future = cost * Math.pow(1 + ratePct / 100, years);
  return { future, todayValueOfAmount: cost / Math.pow(1 + ratePct / 100, years) };
}

export function cagr(start: number, end: number, years: number) {
  return Math.pow(end / start, 1 / years) - 1;
}

/** Monthly SIP needed to reach `target` in `years` at `ratePct` (payments at the start of each month). */
export function sipNeeded(target: number, ratePct: number, years: number) {
  const r = ratePct / 1200;
  const n = years * 12;
  if (r === 0) return target / n;
  return target / (((Math.pow(1 + r, n) - 1) / r) * (1 + r));
}

/** Corpus needed at retirement to pay an inflation-rising monthly expense until life expectancy. */
export function retirement(o: { age: number; retireAge: number; lifeAge: number; monthlyExpense: number; inflationPct: number;
  preReturnPct: number; postReturnPct: number; existing: number }) {
  const yearsTo = Math.max(o.retireAge - o.age, 0);
  const yearsIn = Math.max(o.lifeAge - o.retireAge, 0);
  const firstYearExpense = o.monthlyExpense * 12 * Math.pow(1 + o.inflationPct / 100, yearsTo);
  const g = o.inflationPct / 100, r = o.postReturnPct / 100;
  // present value (at retirement) of a growing yearly expense, paid at the start of each year
  const corpus = Math.abs(r - g) < 1e-9
    ? firstYearExpense * yearsIn
    : firstYearExpense * (1 - Math.pow((1 + g) / (1 + r), yearsIn)) / (r - g) * (1 + r);
  const existingGrown = o.existing * Math.pow(1 + o.preReturnPct / 100, yearsTo);
  const gap = Math.max(corpus - existingGrown, 0);
  return { firstYearExpense, corpus, existingGrown, gap, monthlySip: yearsTo > 0 ? sipNeeded(gap, o.preReturnPct, yearsTo) : gap };
}

type Slab = [upTo: number, ratePct: number];
const NEW_SLABS: Slab[] = [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30]];
const OLD_SLABS: Slab[] = [[250000, 0], [500000, 5], [1000000, 20], [Infinity, 30]];

function slabTax(income: number, slabs: Slab[]) {
  let tax = 0, lower = 0;
  for (const [upTo, rate] of slabs) {
    if (income > lower) tax += (Math.min(income, upTo) - lower) * rate / 100;
    lower = upTo;
  }
  return tax;
}

/** FY 2026-27 income tax for a resident individual below 60. Surcharge (income above ₹50 lakh) is not included. */
export function incomeTax(o: { salary: number; otherIncome: number; oldDeductions: number; salaried: boolean }) {
  const gross = o.salary + o.otherIncome;
  const stdNew = o.salaried && o.salary > 0 ? Math.min(75000, o.salary) : 0;
  const stdOld = o.salaried && o.salary > 0 ? Math.min(50000, o.salary) : 0;

  const taxableNew = Math.max(gross - stdNew, 0);
  let newTax = slabTax(taxableNew, NEW_SLABS);
  if (taxableNew <= 1200000) newTax = 0;                                   // rebate: no tax up to ₹12 lakh
  else newTax = Math.min(newTax, taxableNew - 1200000);                   // marginal relief just above ₹12 lakh

  const taxableOld = Math.max(gross - stdOld - o.oldDeductions, 0);
  let oldTax = slabTax(taxableOld, OLD_SLABS);
  if (taxableOld <= 500000) oldTax = Math.max(oldTax - 12500, 0);        // rebate up to ₹12,500

  const withCess = (t: number) => Math.round(t * 1.04);
  return {
    new: { taxable: taxableNew, tax: withCess(newTax) },
    old: { taxable: taxableOld, tax: withCess(oldTax) },
  };
}
