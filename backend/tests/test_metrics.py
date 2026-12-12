import math

import numpy as np
import pandas as pd
import pytest

from app.services import metrics


def make_series(years=6, annual=0.12, noise=0.0, seed=0):
    idx = pd.bdate_range("2019-01-01", periods=int(252 * years))
    daily = (1 + annual) ** (1 / 252) - 1
    rng = np.random.default_rng(seed)
    rets = daily + rng.normal(0, noise, len(idx))
    return pd.Series(100 * np.cumprod(1 + rets), index=idx)


def test_cagr_matches_constant_growth():
    s = make_series(annual=0.12)
    assert metrics.point_to_point_cagr(s, 3) == pytest.approx(0.12, abs=0.01)


def test_cagr_none_when_history_short():
    s = make_series(years=2)
    assert metrics.point_to_point_cagr(s, 5) is None


def test_volatility_zero_noise_is_tiny_and_noisy_is_bigger():
    calm = metrics.annual_volatility(make_series(noise=0.0))
    wild = metrics.annual_volatility(make_series(noise=0.015))
    assert calm < 0.001
    assert wild == pytest.approx(0.015 * math.sqrt(252), rel=0.1)


def test_max_drawdown():
    s = pd.Series([100, 120, 60, 90, 130.0], index=pd.date_range("2024-01-01", periods=5))
    assert metrics.max_drawdown(s) == pytest.approx(-0.5)


def test_risk_level_bands():
    assert metrics.risk_level(0.02, -0.03)["level"] == "Low"
    assert metrics.risk_level(0.14, -0.25)["level"] == "Medium"
    assert metrics.risk_level(0.25, -0.50)["level"] == "High"
    assert metrics.risk_level(None, None)["level"] == "Unknown"


def test_sip_future_value_zero_rate_equals_invested():
    assert metrics.sip_future_value(1000, 0.0, 10) == pytest.approx(120_000)


def test_sip_future_value_known_value():
    # 5000/month, 12% p.a. (effective), 10 years, start-of-month payments
    fv = metrics.sip_future_value(5000, 0.12, 10)
    r = 1.12 ** (1 / 12) - 1
    expected = 5000 * ((1 + r) ** 120 - 1) / r * (1 + r)
    assert fv == pytest.approx(expected)


def test_step_up_increases_invested():
    assert metrics.total_invested(1000, 2, 0.10) == pytest.approx(12_000 + 13_200)


def test_goal_inverse_of_future_value():
    need = metrics.sip_needed_for_goal(1_000_000, 0.10, 10)
    assert metrics.sip_future_value(need, 0.10, 10) == pytest.approx(1_000_000)


def test_rolling_range_ordering():
    rng = metrics.rolling_return_range(make_series(years=8, noise=0.01), 3)
    assert rng is not None
    assert rng.worst <= rng.p10 <= rng.median <= rng.p90 <= rng.best


def test_best_available_range_falls_back_for_young_fund():
    rng = metrics.best_available_range(make_series(years=2.5, noise=0.01), 5)
    assert rng is not None and rng.window_years == 1


def test_historical_sip_outcomes_constant_nav():
    s = pd.Series(10.0, index=pd.bdate_range("2018-01-01", "2024-01-01"))
    out = metrics.historical_sip_outcomes(s, 3)
    assert out and all(x == pytest.approx(1.0) for x in out)


def test_sip_scenario_rates_ordered_and_capped():
    s = make_series(years=9, annual=0.12, noise=0.01)
    rates, rng = metrics.sip_scenario_rates(s, 10)
    worst, avg, best = rates
    assert worst <= avg <= best
    assert rng.window_years == 5 and rng.samples >= 36
    assert avg <= metrics.since_inception_cagr(s) + 1e-9


def test_sip_scenario_rates_none_for_young_fund():
    assert metrics.sip_scenario_rates(make_series(years=1.5), 5) is None
