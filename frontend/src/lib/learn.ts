export interface Guide { slug: string; title: string; summary: string; sections: { h: string; p: string[] }[]; tools: { href: string; label: string }[] }

export const GUIDES: Guide[] = [
  {
    slug: "banking", title: "Banking basics", summary: "Savings accounts, fixed and recurring deposits, and how your deposits are protected.",
    sections: [
      { h: "Savings account", p: ["Your everyday account for salary, UPI and bills. Interest is low, so it is best for money you may need any day.", "Keep 3 to 6 months of expenses as an emergency fund in a savings account, a sweep-in FD or a liquid fund before taking investment risk."] },
      { h: "Fixed deposit (FD)", p: ["You lock a lump sum for a fixed time at a fixed rate. Breaking it early usually costs a small penalty.", "Interest is added to your income and taxed at your slab rate. Banks deduct TDS when yearly interest crosses the threshold; senior citizens get higher limits."] },
      { h: "Recurring deposit (RD)", p: ["You deposit a fixed amount every month for a fixed period. It builds a saving habit with a known maturity value."] },
      { h: "Is my money safe?", p: ["Deposits in banks are insured by DICGC up to ₹5 lakh per depositor per bank (principal and interest together).", "Spreading large amounts across banks keeps more of it within this cover."] },
    ],
    tools: [{ href: "/calculators?c=fd", label: "FD calculator" }, { href: "/calculators?c=rd", label: "RD calculator" }],
  },
  {
    slug: "loans", title: "Loans & EMIs", summary: "How EMIs work, what drives the total cost and how prepayment helps.",
    sections: [
      { h: "What is an EMI?", p: ["An equated monthly instalment is the same amount every month. Early EMIs are mostly interest; later EMIs are mostly principal."] },
      { h: "What makes a loan expensive", p: ["Three things: the interest rate, the tenure and fees. A longer tenure lowers the EMI but raises total interest a lot.", "Compare the full cost, including processing fees and insurance bundled with the loan, not just the EMI."] },
      { h: "Floating vs fixed rate", p: ["Most home loans are floating: the rate moves with the bank's benchmark (often linked to the RBI repo rate). Your EMI or tenure changes when rates change."] },
      { h: "Prepaying", p: ["Paying extra early in the loan cuts interest the most. Banks cannot charge a prepayment penalty on floating-rate home loans to individuals."] },
      { h: "Good habits", p: ["A common rule of thumb is to keep all EMIs below about 40% of take-home pay.", "Avoid using high-cost loans (credit card dues, many personal loans) to invest."] },
    ],
    tools: [{ href: "/calculators?c=emi", label: "EMI calculator" }],
  },
  {
    slug: "credit-cards", title: "Credit cards", summary: "Billing cycles, the real cost of minimum payments, and your credit score.",
    sections: [
      { h: "How the bill works", p: ["Purchases in a billing cycle are due by the due date. Pay the full amount and you pay no interest.", "Paying only the minimum due means interest (often 36–45% a year) on the whole balance, and new purchases lose the interest-free period."] },
      { h: "Credit score", p: ["Bureaus like CIBIL give a score from 300 to 900. Paying on time and using a small part of your limit (under about 30%) helps the most.", "Many loan and card applications in a short time can lower your score."] },
      { h: "Fees to watch", p: ["Annual fees, late-payment fees, cash-withdrawal charges and foreign-currency mark-up. Read the key fact statement before you apply."] },
      { h: "Stay safe", p: ["Never share OTPs or CVV. Set spending limits and turn off international or online use when you do not need it."] },
    ],
    tools: [{ href: "/calculators?c=emi", label: "EMI calculator (for card EMIs)" }],
  },
  {
    slug: "insurance", title: "Insurance", summary: "Term life, health cover and why insurance and investment are better kept separate.",
    sections: [
      { h: "Term life insurance", p: ["Pays your family a lump sum if you die during the term. It has no maturity value, which is why it is cheap for a large cover.", "A common starting point is a cover of 10 to 15 times your yearly income, adjusted for loans and goals."] },
      { h: "Health insurance", p: ["Pays hospital bills. Look at the sum insured, room-rent limits, co-payment, waiting periods for existing illnesses and the hospital network.", "Cover from an employer usually ends when you leave the job, so many people also keep a personal policy."] },
      { h: "Mixing insurance and investing", p: ["Endowment, money-back and many ULIP plans combine both. They often give lower cover and lower returns than buying each separately. Compare the cover and the expected return before you sign."] },
      { h: "Claims", p: ["Disclose health history and habits honestly; non-disclosure is a common reason claims get rejected. Keep nominees and documents updated."] },
    ],
    tools: [{ href: "/quiz", label: "Risk profile quiz" }],
  },
  {
    slug: "taxes", title: "Income tax basics", summary: "Old vs new regime, common deductions and how investments are taxed.",
    sections: [
      { h: "Two regimes", p: ["The new regime has lower slab rates and no tax up to ₹12 lakh of taxable income (after rebate), but few deductions.", "The old regime keeps deductions like 80C (up to ₹1.5 lakh), 80D (health insurance), HRA and home-loan interest. Which one is better depends on how many deductions you have."] },
      { h: "Interest income", p: ["Interest from savings accounts, FDs and RDs is added to your income and taxed at your slab rate."] },
      { h: "Investments", p: ["Profits from shares and equity mutual funds are capital gains. The rate depends on how long you held them (short-term vs long-term) and the rules for that year.", "PPF interest and maturity are tax-free. Check the latest rules on the Income Tax Department website (incometax.gov.in) before filing."] },
      { h: "Good habits", p: ["Download Form 26AS and AIS to see the income and TDS the department already knows about. File before the due date to avoid fees and interest."] },
    ],
    tools: [{ href: "/calculators?c=tax", label: "Income tax calculator" }, { href: "/calculators?c=ppf", label: "PPF calculator" }],
  },
  {
    slug: "investing", title: "Investing basics", summary: "Risk and return, diversification, SIPs and the effect of costs and time.",
    sections: [
      { h: "Risk and return go together", p: ["Assets that can grow more (like shares) also fall more along the way. Money needed within 1 to 3 years usually suits low-risk options."] },
      { h: "Diversify", p: ["Spreading money across many companies, sectors and asset types (equity, debt, gold) reduces the damage from any single fall. Index funds and ETFs are a simple way to own many stocks at once."] },
      { h: "SIPs and time", p: ["A SIP invests a fixed amount every month, so you buy more units when prices are low. Staying invested for many years matters more than timing the market."] },
      { h: "Costs matter", p: ["A 1% yearly fee can take a large share of returns over 20 years. Compare expense ratios, and direct plans of mutual funds cost less than regular plans."] },
      { h: "Know yourself", p: ["Take the risk quiz, write down your goals and time horizon, and check that each investment's risk level fits. This site shows data and education only; for personal advice, consult a SEBI-registered adviser."] },
    ],
    tools: [{ href: "/quiz", label: "Risk profile quiz" }, { href: "/sip", label: "SIP calculator" }, { href: "/calculators?c=goal", label: "Goal planner" }],
  },
];
