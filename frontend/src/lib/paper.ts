/** Paper trading: practice buying and selling with virtual money. Pure functions, tested in tests/paper.test.ts. */
export const START_CASH = 1_000_000;
export const FEE_PER_ORDER = 20; // a flat charge per order, so practice feels like real trading costs

export interface Position { qty: number; avg: number }
export interface Trade { at: string; symbol: string; side: "BUY" | "SELL"; qty: number; price: number; fee: number; pnl?: number }
export interface PaperState { cash: number; positions: Record<string, Position>; trades: Trade[]; history: { d: string; v: number }[]; startedAt: string }

export function fresh(now = new Date()): PaperState {
  return { cash: START_CASH, positions: {}, trades: [], history: [], startedAt: now.toISOString() };
}

/** Returns the new state, or an error message the user can read. */
export function trade(s: PaperState, symbol: string, side: "BUY" | "SELL", qty: number, price: number, now = new Date()): PaperState | string {
  if (!Number.isInteger(qty) || qty <= 0) return "Enter a whole number of shares.";
  if (!(price > 0)) return "Price is not available for this stock.";
  const pos = s.positions[symbol];
  const cost = qty * price;
  if (side === "BUY") {
    if (cost + FEE_PER_ORDER > s.cash + 1e-6) return `Not enough virtual cash. You can buy up to ${Math.max(Math.floor((s.cash - FEE_PER_ORDER) / price), 0)} shares.`;
    const q = (pos?.qty ?? 0) + qty;
    const avg = ((pos?.qty ?? 0) * (pos?.avg ?? 0) + cost) / q;
    return {
      ...s, cash: s.cash - cost - FEE_PER_ORDER,
      positions: { ...s.positions, [symbol]: { qty: q, avg } },
      trades: [{ at: now.toISOString(), symbol, side, qty, price, fee: FEE_PER_ORDER }, ...s.trades],
    };
  }
  if (!pos || pos.qty < qty) return `You hold ${pos?.qty ?? 0} shares of ${symbol}.`;
  const left = pos.qty - qty;
  const positions = { ...s.positions };
  if (left === 0) delete positions[symbol]; else positions[symbol] = { qty: left, avg: pos.avg };
  const pnl = (price - pos.avg) * qty - FEE_PER_ORDER;
  return {
    ...s, cash: s.cash + cost - FEE_PER_ORDER, positions,
    trades: [{ at: now.toISOString(), symbol, side, qty, price, fee: FEE_PER_ORDER, pnl }, ...s.trades],
  };
}

export function summary(s: PaperState, prices: Record<string, number | null | undefined>) {
  let invested = 0, value = 0;
  for (const [sym, p] of Object.entries(s.positions)) {
    invested += p.qty * p.avg;
    value += p.qty * (prices[sym] ?? p.avg);
  }
  const total = s.cash + value;
  const realised = s.trades.reduce((a, t) => a + (t.pnl ?? 0), 0);
  return { cash: s.cash, invested, value, unrealised: value - invested, realised, total, change: total - START_CASH, changePct: total / START_CASH - 1 };
}

/** Keeps one point per day for the "account value" chart. */
export function recordDay(s: PaperState, total: number, day: string): PaperState {
  const h = s.history.filter((x) => x.d !== day);
  return { ...s, history: [...h, { d: day, v: Math.round(total) }].slice(-365) };
}
