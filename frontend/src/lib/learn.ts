export interface Guide {
  slug: string; title: string; summary: string;
  sections: { h: string; p: string[] }[];
  tools: { href: string; label: string }[];
  /** Short facts shown as tiles at the top. */
  keyNumbers?: { label: string; value: string }[];
  /** Title and caption of the chart drawn for this guide (see components/GuideChart.tsx). */
  chart?: { title: string; note: string };
  example?: { title: string; lines: string[] };
  dos?: string[];
  donts?: string[];
  faq?: { q: string; a: string }[];
  minutes?: number;
  /** Three quick questions at the end of the guide. `answer` is the index of the right option. */
  quiz?: { q: string; options: string[]; answer: number; why: string }[];
}

const BASE: Guide[] = [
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

const NEW_GUIDES: Guide[] = [
  {
    slug: "mutual-funds", title: "Mutual funds", summary: "What a fund is, the main types, direct vs regular plans and how to read a fund's numbers.",
    sections: [
      { h: "What is a mutual fund?", p: ["Many investors pool money and a professional fund manager invests it in shares, bonds or both. You own units; the price of one unit is the NAV (net asset value), published every business day.", "Funds in India are regulated by SEBI, and every scheme publishes its holdings every month."] },
      { h: "Main types", p: ["Equity funds invest mostly in shares (large cap, mid cap, small cap, flexi cap, sector funds). They can grow more but also fall more.", "Debt funds invest in bonds and money-market papers. Liquid funds suit money you may need soon. Hybrid funds mix both.", "Index funds and ETFs simply copy an index such as the Nifty 50, so their costs are usually low."] },
      { h: "Direct vs regular plan", p: ["The same fund has two plans. A regular plan pays a commission to a distributor, so its expense ratio is higher. A direct plan has no commission.", "Over 15 to 20 years, a difference of 1% a year in costs adds up to a big gap, as the chart below shows."] },
      { h: "How to read a fund's numbers", p: ["Look at returns over 3 and 5 years (not just 1 year), how much it fell in bad years (worst fall), volatility and the expense ratio. Compare a fund with its benchmark and with similar funds.", "Every fund has a riskometer from Low to Very High. Our risk score is a separate, data-based view."] },
      { h: "SIP or lump sum", p: ["A SIP spreads your buying over time, which smooths the effect of ups and downs. A lump sum is fully invested at once. For most salaried people, a SIP fits how income arrives."] },
    ],
    tools: [{ href: "/mf", label: "Fund analyzer" }, { href: "/sip", label: "SIP range calculator" }, { href: "/watchlist", label: "Fund watchlist" }],
  },
  {
    slug: "stock-market", title: "Stock market basics", summary: "Shares, exchanges, indices like the Nifty 50, and how to read a price chart.",
    sections: [
      { h: "What is a share?", p: ["A share is a small part-ownership of a company. If the company's profits grow over the years, the value of its shares tends to grow too, but prices also move with news, interest rates and mood."] },
      { h: "Exchanges and indices", p: ["Indian shares trade on the NSE and BSE through a SEBI-registered broker and a demat account. Shares settle in your demat account one working day after the trade (T+1).", "An index tracks a basket of shares. The Nifty 50 follows 50 large NSE companies and the Sensex follows 30 on the BSE. They are a quick way to see how the market is doing."] },
      { h: "Reading a chart", p: ["A price chart shows the closing price each day. A moving average (like the 50-day or 200-day line) smooths out daily noise so the trend is easier to see. Volume bars show how many shares changed hands.", "Charts show the past. They do not tell you what will happen next."] },
      { h: "Risk in single stocks", p: ["One company can fall a lot because of its own problems even when the market is fine. Owning many companies, or an index fund, spreads that risk.", "Trading in futures and options (F&O) is high risk. SEBI studies have found that most individual F&O traders lose money."] },
      { h: "Useful words", p: ["52-week high/low: the highest and lowest price in the past year. Beta: how much a stock has moved compared with the market. Market cap: share price × number of shares. Dividend: part of profit paid out to shareholders."] },
    ],
    tools: [{ href: "/markets", label: "Market overview" }, { href: "/charts", label: "Advanced charts" }, { href: "/screener", label: "Stock screener" }],
  },
];

/** Extra material per guide: key numbers, a chart, a worked example, do/avoid lists and FAQs. */
const EXTRA: Record<string, Partial<Guide>> = {
  banking: {
    quiz: [
      { q: "How much of your bank deposits does DICGC insure, per bank?", options: ["₹1 lakh", "₹5 lakh", "₹10 lakh", "All of it"], answer: 1, why: "DICGC covers up to ₹5 lakh per depositor per bank, principal and interest together." },
      { q: "Where should an emergency fund usually be kept?", options: ["Small-cap fund", "Somewhere you can reach in a day, like savings or a liquid fund", "Gold jewellery", "A 5-year FD you cannot break"], answer: 1, why: "Emergencies need money fast and without a big loss." },
      { q: "How is FD interest taxed?", options: ["Tax-free", "Flat 10%", "Added to income and taxed at your slab rate", "Only taxed above ₹10 lakh"], answer: 2, why: "FD interest is part of your income and taxed at your slab." },
    ],
    minutes: 5,
    keyNumbers: [{ label: "Deposit insurance (DICGC)", value: "₹5 lakh" }, { label: "Emergency fund", value: "3–6 months" }, { label: "FD compounding", value: "Quarterly" }],
    chart: { title: "₹1 lakh left for 10 years at different rates", note: "Rates are examples, compounded quarterly. Actual bank rates change; check your bank." },
    example: { title: "Worked example", lines: ["₹1,00,000 in an FD at 7% a year for 5 years, compounded quarterly.", "Maturity value ≈ ₹1,41,478. Interest earned ≈ ₹41,478.", "This interest is added to your income and taxed at your slab rate."] },
    dos: ["Keep your emergency fund where you can reach it in a day.", "Add a nominee to every account and FD.", "Use the bank's official app or website, typed by hand."],
    donts: ["Don't share OTP, PIN or CVV with anyone, including 'bank staff' on a call.", "Don't keep very large sums in one bank above the ₹5 lakh insurance cover.", "Don't break an FD early without checking the penalty."],
    faq: [
      { q: "Is a savings account enough for my savings?", a: "It is ideal for daily money and the emergency fund. For money you won't need for years, its low interest often does not beat inflation." },
      { q: "FD or RD?", a: "An FD suits a lump sum you already have. An RD suits a fixed amount you can save each month." },
    ],
  },
  loans: {
    quiz: [
      { q: "In the first years of a home loan, most of each EMI pays…", options: ["Principal", "Interest", "Insurance", "Processing fee"], answer: 1, why: "Interest is charged on the large balance, so early EMIs are mostly interest." },
      { q: "What happens when you choose a longer tenure?", options: ["EMI and total interest both fall", "EMI falls but total interest rises", "Nothing changes", "EMI rises"], answer: 1, why: "Lower EMI, but you pay interest for more years." },
      { q: "Can a bank charge a prepayment penalty on an individual's floating-rate home loan?", options: ["Yes, 2%", "Yes, 5%", "No", "Only after 5 years"], answer: 2, why: "RBI rules do not allow it for individual floating-rate home loans." },
    ],
    minutes: 6,
    keyNumbers: [{ label: "Safe EMI limit (rule of thumb)", value: "≤ 40% of pay" }, { label: "Prepayment fee, floating home loan", value: "₹0" }, { label: "Example EMI ₹30 L, 20 yr, 8.5%", value: "₹26,035" }],
    chart: { title: "₹30 lakh home loan at 8.5% for 20 years: where each year's EMIs go", note: "Calculated with the standard EMI formula. Early years are mostly interest." },
    example: { title: "Tenure changes the total cost", lines: ["₹30 lakh at 8.5%: 20 years → EMI ₹26,035, total interest ≈ ₹32.5 lakh.", "Same loan over 15 years → EMI ₹29,542, total interest ≈ ₹23.2 lakh.", "A ₹3,500 higher EMI saves about ₹9.3 lakh of interest."] },
    dos: ["Compare the APR and all fees, not only the interest rate.", "Prepay in the early years when possible.", "Check your credit report before applying."],
    donts: ["Don't stretch the tenure just to get a lower EMI.", "Don't take a loan to invest in shares.", "Don't miss EMIs; it hurts your credit score for years."],
    faq: [
      { q: "Reduce EMI or reduce tenure after prepaying?", a: "Reducing the tenure usually saves more interest. Reducing the EMI eases monthly cash flow." },
      { q: "Is a personal loan a good idea?", a: "It is quick but costly. Use it only for real needs, for the shortest tenure you can manage." },
    ],
  },
  "credit-cards": {
    quiz: [
      { q: "You pay only the minimum due. What happens?", options: ["No interest", "Interest on the unpaid balance, and new purchases lose the free period", "Your limit doubles", "The bank waives the rest"], answer: 1, why: "Interest of about 3–3.75% a month applies and the interest-free period is lost." },
      { q: "A healthy credit-limit usage is roughly…", options: ["Under 30%", "About 70%", "100%", "It doesn't matter"], answer: 0, why: "Low usage shows you are not dependent on credit." },
      { q: "Credit scores in India range from…", options: ["0 to 100", "300 to 900", "1 to 10", "500 to 1000"], answer: 1, why: "CIBIL and other bureaus use 300–900." },
    ],
    minutes: 5,
    keyNumbers: [{ label: "Typical card interest", value: "36–45% a year" }, { label: "Healthy limit use", value: "< 30%" }, { label: "Credit score range", value: "300–900" }],
    chart: { title: "₹50,000 card balance: paying only the minimum vs ₹5,000 a month", note: "Example with 3.5% monthly interest and a 5% minimum due, no new spending and taxes ignored." },
    example: { title: "The minimum-due trap", lines: ["Paying only the 5% minimum takes about 11 years to clear ₹50,000 and costs about ₹1.41 lakh in total.", "Paying ₹5,000 a month clears it in about 13 months for about ₹62,600.", "Paying the full bill every month costs nothing extra."] },
    dos: ["Pay the full amount by the due date, ideally by auto-debit.", "Keep usage well below your limit.", "Check every statement for charges you don't recognise."],
    donts: ["Don't withdraw cash on a credit card; interest starts the same day.", "Don't apply for many cards at once.", "Don't treat the limit as extra income."],
    faq: [
      { q: "Do card EMIs cost money?", a: "Many 'no-cost EMI' offers add a processing fee or remove a discount. Check the total you will pay." },
      { q: "Does closing an old card hurt my score?", a: "It can, because it reduces your total available credit and the age of your accounts." },
    ],
  },
  insurance: {
    quiz: [
      { q: "Why is term insurance cheap for a large cover?", options: ["It pays only on death during the term, with no maturity value", "The government pays half", "It covers only accidents", "It is a savings plan"], answer: 0, why: "Pure protection with nothing paid back at the end keeps the premium low." },
      { q: "A common starting point for term cover is…", options: ["1× yearly income", "10–15× yearly income", "₹1 lakh", "Your monthly salary"], answer: 1, why: "Then adjust for loans, goals and savings." },
      { q: "A common reason for claim rejection is…", options: ["Paying the premium early", "Not disclosing health history", "Having a nominee", "Buying online"], answer: 1, why: "Be honest on the proposal form." },
    ],
    minutes: 5,
    keyNumbers: [{ label: "Term cover (rule of thumb)", value: "10–15× income" }, { label: "Free-look period", value: "Usually 30 days" }, { label: "Buy first", value: "Health + term" }],
    chart: { title: "Term cover suggested by the 10× and 15× income rule", note: "A starting point only. Add loans and big goals, subtract savings you already have." },
    example: { title: "Worked example", lines: ["Yearly income ₹10 lakh → cover of ₹1 crore to ₹1.5 crore by the rule of thumb.", "Add an outstanding home loan of ₹30 lakh → about ₹1.3 crore to ₹1.8 crore.", "Health cover is separate: a family in a big city often needs more than a small company policy."] },
    dos: ["Disclose health history and habits honestly.", "Tell your family where the policy papers are.", "Review cover after marriage, a child or a home loan."],
    donts: ["Don't buy insurance mainly as an investment.", "Don't rely only on your employer's health cover.", "Don't let a policy lapse by missing renewal."],
    faq: [
      { q: "Is a term plan money wasted if nothing happens?", a: "It works like any insurance: you pay for protection. Its low cost is what makes a large cover affordable." },
      { q: "What is a waiting period?", a: "Time after buying a health policy before some illnesses (often existing ones) are covered. Read it before you buy." },
    ],
  },
  taxes: {
    quiz: [
      { q: "Under the new regime (FY 2026-27), a salaried person pays no tax up to a salary of about…", options: ["₹7 lakh", "₹10 lakh", "₹12.75 lakh", "₹15 lakh"], answer: 2, why: "₹12 lakh after rebate plus the ₹75,000 standard deduction." },
      { q: "The 80C deduction limit in the old regime is…", options: ["₹50,000", "₹1 lakh", "₹1.5 lakh", "₹2.5 lakh"], answer: 2, why: "80C covers PPF, ELSS, EPF and more, up to ₹1.5 lakh." },
      { q: "Long-term gains on equity shares above ₹1.25 lakh a year are taxed at…", options: ["0%", "10%", "12.5%", "30%"], answer: 2, why: "12.5% for shares and equity funds held over 12 months." },
    ],
    minutes: 6,
    keyNumbers: [{ label: "New regime, tax-free up to (salaried)", value: "₹12.75 lakh" }, { label: "80C limit (old regime)", value: "₹1.5 lakh" }, { label: "Equity LTCG rate (above ₹1.25 L)", value: "12.5%" }],
    chart: { title: "Tax under the new vs the old regime (salaried, FY 2026-27)", note: "Old regime assumes ₹2 lakh of deductions (80C + 80D). Includes 4% cess, no surcharge. Use the tax calculator for your own numbers." },
    example: { title: "Worked example", lines: ["Salary ₹12 lakh → after the ₹75,000 standard deduction, taxable income is ₹11.25 lakh: no tax in the new regime because of the rebate.", "Salary ₹20 lakh → the new regime is usually lower unless your deductions are large.", "Equity shares and equity funds held over 12 months: 12.5% on gains above ₹1.25 lakh a year. Held 12 months or less: 20%."] },
    dos: ["Compare both regimes every year before filing.", "Check AIS and Form 26AS for income you may have missed.", "Keep proofs of deductions for the old regime."],
    donts: ["Don't buy a product only for a tax deduction.", "Don't miss the filing due date.", "Don't ignore interest income from FDs and savings accounts."],
    faq: [
      { q: "Can I switch regimes?", a: "Salaried people can choose every year when filing. People with business income have limited switches." },
      { q: "Is PPF interest taxable?", a: "No. PPF deposits (old regime, under 80C), interest and maturity are tax-free." },
    ],
  },
  investing: {
    quiz: [
      { q: "By the rule of 72, money growing at 12% a year doubles in about…", options: ["3 years", "6 years", "12 years", "24 years"], answer: 1, why: "72 ÷ 12 = 6." },
      { q: "Money you need within a year is usually best kept in…", options: ["Small-cap stocks", "Low-risk options like savings, FD or liquid funds", "Crypto", "F&O"], answer: 1, why: "Short goals cannot wait for markets to recover." },
      { q: "What does diversification do?", options: ["Guarantees profit", "Reduces the damage from any single fall", "Removes all risk", "Increases fees"], answer: 1, why: "It spreads risk; it doesn't remove it." },
    ],
    minutes: 6,
    keyNumbers: [{ label: "Rule of 72 at 12%", value: "Doubles in ~6 yrs" }, { label: "₹5,000 SIP, 30 yrs, 12%", value: "≈ ₹1.76 Cr" }, { label: "Amount you put in", value: "₹18 lakh" }],
    chart: { title: "₹5,000 a month for 30 years at different yearly returns", note: "Illustration with fixed rates. Real returns go up and down each year and are not guaranteed." },
    example: { title: "Starting early matters", lines: ["₹5,000 a month for 30 years at 12% grows to about ₹1.76 crore (₹18 lakh put in).", "The same SIP for 20 years grows to about ₹50 lakh.", "The extra 10 years add about ₹1.26 crore, mostly from compounding."] },
    dos: ["Match each goal with a time horizon and a risk level.", "Diversify across asset types.", "Review once or twice a year, not every day."],
    donts: ["Don't invest money you need within a year in equity.", "Don't chase last year's best performer.", "Don't trust anyone who promises guaranteed high returns."],
    faq: [
      { q: "How much should I invest?", a: "First build an emergency fund and buy insurance. Then a common habit is to invest a fixed share of income every month and raise it with each pay rise." },
      { q: "What if the market falls?", a: "Falls are normal. Long-term investors often keep their SIPs going; money needed soon should not be in equity at all." },
    ],
  },
  "mutual-funds": {
    quiz: [
      { q: "What is NAV?", options: ["A fund's rating", "The price of one unit of the fund", "The fund manager's fee", "The minimum SIP"], answer: 1, why: "NAV = value of the fund's holdings ÷ units, published every business day." },
      { q: "Direct plans cost less than regular plans because…", options: ["They hold different stocks", "They pay no distributor commission", "They are newer", "They are guaranteed"], answer: 1, why: "Same portfolio, lower expense ratio." },
      { q: "Is a fund with a lower NAV cheaper to buy?", options: ["Yes, always", "No, NAV level doesn't make a fund cheap or costly", "Only for index funds", "Only in a SIP"], answer: 1, why: "₹10,000 buys ₹10,000 of value at any NAV." },
    ],
    minutes: 6,
    keyNumbers: [{ label: "Minimum SIP (many funds)", value: "₹100–₹500" }, { label: "NAV published", value: "Every business day" }, { label: "Holdings disclosed", value: "Monthly" }],
    chart: { title: "₹10 lakh for 20 years: low-cost vs high-cost fund", note: "Both earn 12% a year before costs; one charges 0.5% a year, the other 1.5%. Illustration only." },
    example: { title: "Cost difference over 20 years", lines: ["At 12% before costs, ₹10 lakh with a 0.5% yearly cost grows to about ₹88 lakh.", "With a 1.5% yearly cost it grows to about ₹74 lakh.", "That ₹14 lakh gap comes only from a 1% difference in cost."] },
    dos: ["Read the scheme's category, benchmark and riskometer.", "Prefer direct plans if you can pick funds yourself.", "Look at 3 and 5-year numbers and the worst fall."],
    donts: ["Don't buy a fund because of a 1-year return alone.", "Don't own many funds that hold the same stocks.", "Don't confuse a high NAV with an expensive fund."],
    faq: [
      { q: "Is a fund with a lower NAV cheaper?", a: "No. NAV only depends on when the fund started and how it grew. ₹10,000 buys the same value either way." },
      { q: "What is an exit load?", a: "A small fee some funds charge if you sell within a set time, often 1 year for equity funds." },
    ],
  },
  "stock-market": {
    quiz: [
      { q: "Shares bought on NSE reach your demat account…", options: ["Same minute", "One working day after the trade (T+1)", "After a week", "After a month"], answer: 1, why: "India moved to T+1 settlement." },
      { q: "The Nifty 50 tracks…", options: ["50 large NSE companies", "All BSE stocks", "50 mutual funds", "Gold prices"], answer: 0, why: "It is the NSE's main large-company index." },
      { q: "A beta of 1.3 means the stock has tended to…", options: ["Never fall", "Move about 1.3% when the market moved 1%", "Pay 1.3% dividend", "Be 30% cheaper"], answer: 1, why: "Beta measures movement relative to the market." },
    ],
    minutes: 6,
    keyNumbers: [{ label: "Settlement", value: "T+1" }, { label: "Nifty 50", value: "50 large companies" }, { label: "Market hours", value: "9:15 AM–3:30 PM" }],
    chart: { title: "Nifty 50 ETF (NIFTYBEES): real daily closing prices", note: "From NSE end-of-day data in our database. Past moves are not a forecast." },
    example: { title: "Reading the numbers", lines: ["If a stock's beta is 1.3, it has tended to move about 1.3% when the market moved 1%.", "If it is 20% below its 52-week high, it has fallen that much from its best price of the past year.", "Neither number says whether the stock will rise or fall next."] },
    dos: ["Use only SEBI-registered brokers and check your contract notes.", "Learn with small amounts and index funds first.", "Keep a record of why you bought something."],
    donts: ["Don't follow 'sure-shot tips' on social media or chat groups.", "Don't trade F&O without understanding how losses can exceed your money.", "Don't put all your savings in one stock."],
    faq: [
      { q: "What is a demat account?", a: "An electronic account that holds your shares, run by NSDL or CDSL through your broker." },
      { q: "Is the Sensex the same as the Nifty?", a: "Both track large Indian companies. The Sensex follows 30 on the BSE, the Nifty 50 follows 50 on the NSE." },
    ],
  },
};

export const GUIDES: Guide[] = [...BASE, ...NEW_GUIDES].map((g) => ({ ...g, ...EXTRA[g.slug] }));
