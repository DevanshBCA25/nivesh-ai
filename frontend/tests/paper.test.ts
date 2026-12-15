import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, recordDay, START_CASH, summary, trade, type PaperState } from "../src/lib/paper.ts";

test("buy, add, sell part and sell all", () => {
  let s = fresh();
  s = trade(s, "TCS", "BUY", 10, 3000) as PaperState;
  assert.equal(s.cash, START_CASH - 30000 - 20);
  s = trade(s, "TCS", "BUY", 10, 3200) as PaperState;
  assert.equal(s.positions.TCS.qty, 20);
  assert.equal(s.positions.TCS.avg, 3100);
  s = trade(s, "TCS", "SELL", 5, 3300) as PaperState;
  assert.equal(s.positions.TCS.qty, 15);
  assert.equal(s.trades[0].pnl, 5 * 200 - 20);
  s = trade(s, "TCS", "SELL", 15, 3000) as PaperState;
  assert.equal(s.positions.TCS, undefined);
  const sum = summary(s, {});
  assert.equal(sum.value, 0);
  assert.equal(Math.round(sum.total), START_CASH - 80 + 5 * 200 - 15 * 100);
});

test("rejects bad orders", () => {
  const s = fresh();
  assert.match(trade(s, "X", "BUY", 1000, 2000) as string, /Not enough virtual cash/);
  assert.match(trade(s, "X", "SELL", 1, 100) as string, /You hold 0/);
  assert.match(trade(s, "X", "BUY", 1.5, 100) as string, /whole number/);
});

test("summary uses latest prices and history keeps one point a day", () => {
  let s = trade(fresh(), "INFY", "BUY", 100, 1500) as PaperState;
  const sum = summary(s, { INFY: 1650 });
  assert.equal(sum.unrealised, 15000);
  s = recordDay(s, 1, "2026-12-15");
  s = recordDay(s, 2, "2026-12-15");
  assert.deepEqual(s.history, [{ d: "2026-12-15", v: 2 }]);
});
