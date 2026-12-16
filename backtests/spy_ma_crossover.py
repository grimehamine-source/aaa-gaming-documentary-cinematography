"""50/200-day moving-average crossover on SPY, with costs, walk-forward and Monte Carlo.

Signal uses closes up to day t; the position is held from day t+1 (no look-ahead).
Prices are dividend-adjusted closes, so buy-and-hold includes reinvested dividends.
Cash earns 0% while out of the market (conservative).

Usage: python3 backtests/spy_ma_crossover.py backtests/data/spy.csv
The CSV needs columns date,adj_close (daily, oldest first), e.g. SPY history
from Yahoo Finance. Writes equity.csv (daily equity curves) to the current folder.
"""
import sys
import numpy as np
import pandas as pd

COST = 0.0005  # 5 bps per one-way trade (commission + spread + slippage)
DAYS = 252

px = pd.read_csv(sys.argv[1], parse_dates=["date"], index_col="date")["adj_close"]
px = px.iloc[:-1]  # drop today's bar: the session may not have closed yet
ret = px.pct_change().fillna(0.0)


def run(fast, slow, cost=COST, prices=px):
    r = prices.pct_change().fillna(0.0)
    sig = (prices.rolling(fast).mean() > prices.rolling(slow).mean()).astype(float)
    pos = sig.shift(1).fillna(0.0)  # trade the day after the signal
    trades = pos.diff().abs().fillna(0.0)
    return pos * r - trades * cost, pos, trades


def stats(r, pos=None, trades=None):
    eq = (1 + r).cumprod()
    yrs = len(r) / DAYS
    cagr = eq.iloc[-1] ** (1 / yrs) - 1
    vol = r.std() * np.sqrt(DAYS)
    sharpe = r.mean() / r.std() * np.sqrt(DAYS) if r.std() > 0 else np.nan
    dd = (eq / eq.cummax() - 1).min()
    out = {"CAGR": cagr, "Vol": vol, "Sharpe": sharpe, "MaxDD": dd,
           "Calmar": cagr / abs(dd) if dd < 0 else np.nan, "Growth of $1": eq.iloc[-1]}
    if pos is not None:
        out["In market"] = pos.mean()
        out["Round trips"] = trades.sum() / 2
    return out


def fmt(d):
    pct = {"CAGR", "Vol", "MaxDD", "In market"}
    return {k: (f"{v:.1%}" if k in pct else f"{v:,.2f}" if isinstance(v, float) else v)
            for k, v in d.items()}


start = px.index[200]  # first day the 200-day average exists
r_s, pos, tr = run(50, 200)
r_s, pos, tr, r_bh = r_s[start:], pos[start:], tr[start:], ret[start:]

print(f"Data: SPY {px.index[0].date()} to {px.index[-1].date()}, {len(px)} days; "
      f"test from {start.date()}\n")
print("== Full period, 50/200 crossover vs buy-and-hold ==")
print(pd.DataFrame({"50/200 MA": fmt(stats(r_s, pos, tr)), "Buy & hold": fmt(stats(r_bh))}))

print("\n== Cost sensitivity (CAGR / Sharpe) ==")
for c in [0, 0.0005, 0.001, 0.002]:
    s = stats(run(50, 200, c)[0][start:])
    print(f"  {c*1e4:>4.0f} bps/trade: CAGR {s['CAGR']:.2%}  Sharpe {s['Sharpe']:.2f}")

print("\n== By decade ==")
rows = []
for a, b in [("1994", "1999"), ("2000", "2009"), ("2010", "2019"), ("2020", "2026")]:
    s, h = stats(r_s[a:b]), stats(r_bh[a:b])
    rows.append([f"{a}-{b}", f"{s['CAGR']:.1%}", f"{h['CAGR']:.1%}", f"{s['MaxDD']:.1%}",
                 f"{h['MaxDD']:.1%}", f"{s['Sharpe']:.2f}", f"{h['Sharpe']:.2f}"])
print(pd.DataFrame(rows, columns=["Period", "MA CAGR", "B&H CAGR", "MA MaxDD", "B&H MaxDD",
                                  "MA Sharpe", "B&H Sharpe"]).to_string(index=False))

print("\n== Big drawdowns: how the strategy fared ==")
for name, a, b in [("Dot-com bust", "2000-03-24", "2002-10-09"), ("2008 crisis", "2007-10-09", "2009-03-09"),
                   ("COVID crash", "2020-02-19", "2020-03-23"), ("2022 bear", "2022-01-03", "2022-10-12")]:
    print(f"  {name:<13} MA {(1 + r_s[a:b]).prod() - 1:>7.1%}   B&H {(1 + r_bh[a:b]).prod() - 1:>7.1%}")

# Walk-forward: pick the best (fast, slow) by Sharpe on 10 years, trade the next 3, roll.
grid = [(f, s) for f in (20, 50, 100) for s in (100, 150, 200, 250) if f < s]
cache = {p: run(*p)[0] for p in grid}
oos, picks = [], []
years = sorted(set(px.index.year))
y = years[0] + 11  # first train window needs 250 warm-up days + 10 years
while y <= years[-1]:
    tr_a, tr_b, te_b = f"{y-10}", f"{y-1}", f"{min(y+2, years[-1])}"
    best = max(grid, key=lambda p: stats(cache[p][tr_a:tr_b])["Sharpe"])
    oos.append(cache[best][f"{y}":te_b])
    picks.append(f"{y}-{te_b}: {best[0]}/{best[1]}")
    y += 3
oos = pd.concat(oos)
print("\n== Walk-forward (10y train, 3y test, grid of", len(grid), "pairs) ==")
print("  Picks:", "; ".join(picks))
wf, fixed, bh = stats(oos), stats(r_s[oos.index[0]:]), stats(r_bh[oos.index[0]:])
for n, s in [("Walk-forward", wf), ("Fixed 50/200", fixed), ("Buy & hold", bh)]:
    print(f"  {n:<13} CAGR {s['CAGR']:.2%}  Sharpe {s['Sharpe']:.2f}  MaxDD {s['MaxDD']:.1%}")

# Monte Carlo: block bootstrap of paired daily returns (keeps volatility clustering).
rng = np.random.default_rng(7)
paired = np.column_stack([r_s.values, r_bh.values])
n, block, sims = len(paired), 63, 2000
cagr_diff, sharpe_diff, dd_better = [], [], 0
for _ in range(sims):
    idx = np.concatenate([np.arange(i, i + block) for i in rng.integers(0, n - block, n // block + 1)])[:n]
    a, b = paired[idx, 0], paired[idx, 1]
    yrs = n / DAYS
    cagr_diff.append(np.prod(1 + a) ** (1 / yrs) - np.prod(1 + b) ** (1 / yrs))
    sharpe_diff.append(a.mean() / a.std() * np.sqrt(DAYS) - b.mean() / b.std() * np.sqrt(DAYS))
    ea, eb = np.cumprod(1 + a), np.cumprod(1 + b)
    dd_better += (ea / np.maximum.accumulate(ea) - 1).min() > (eb / np.maximum.accumulate(eb) - 1).min()
cagr_diff, sharpe_diff = np.array(cagr_diff), np.array(sharpe_diff)
print(f"\n== Monte Carlo ({sims} block-bootstrap paths, 3-month blocks) ==")
print(f"  P(MA beats B&H on CAGR):   {np.mean(cagr_diff > 0):.0%}  "
      f"(median gap {np.median(cagr_diff):+.2%}/yr, 90% range {np.percentile(cagr_diff, 5):+.2%} to {np.percentile(cagr_diff, 95):+.2%})")
print(f"  P(MA beats B&H on Sharpe): {np.mean(sharpe_diff > 0):.0%}")
print(f"  P(MA has smaller MaxDD):   {dd_better / sims:.0%}")

pd.DataFrame({"ma_50_200": (1 + r_s).cumprod(), "buy_hold": (1 + r_bh).cumprod(),
              "in_market": pos}).to_csv("equity.csv")
