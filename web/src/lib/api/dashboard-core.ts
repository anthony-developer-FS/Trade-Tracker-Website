/**
 * GET /dashboard (backend contract: "GET /dashboard"). One call for the whole Dashboard page.
 * Pure: takes the API client. The app's bound copy is dashboard.ts.
 * Only closed trades with a P&L count; each trade sits on its close day in `time_zone`.
 */
import type { Api } from './http.ts';

export type DashboardQuery = {
  time_zone: string;
  /** Inclusive YYYY-MM-DD days in time_zone; leave both out for all time. */
  from?: string;
  to?: string;
  /** stock | option | future | crypto; leave out for all markets. */
  market?: string;
  list_id?: string;
  /** 1 to 20, default 5. */
  recent?: number;
};

export type DashboardStats = {
  trade_count: number;
  winners: number;
  losers: number;
  breakeven: number;
  win_rate: number | null;
  gross_pnl: number;
  fees: number;
  net_pnl: number;
  avg_win: number | null;
  avg_loss: number | null;
  largest_win: number | null;
  largest_loss: number | null;
  profit_factor: number | null;
  expectancy: number | null;
  avg_r_multiple: number | null;
  avg_hold_seconds: number | null;
  max_drawdown: number | null;
  max_drawdown_pct: number | null;
};

export type DailyRow = {
  date: string;
  trade_count: number;
  winners: number;
  losers: number;
  net_pnl: number;
  cumulative_net_pnl: number;
  drawdown: number;
  drawdown_pct: number | null;
};

export type Highlight = { name: string; net_pnl: number; trade_count: number; win_rate: number | null };

export type MarketStats = {
  market: string;
  trade_count: number;
  win_rate: number | null;
  net_pnl: number;
  profit_factor: number | null;
  avg_win: number | null;
  avg_loss: number | null;
  expectancy: number | null;
};

export type RiskStats = {
  planned_risk_amount: number | null;
  avg_actual_risk: number | null;
  trades_over_plan: number | null;
  trade_count_with_risk: number;
};

/** A row of the trade log (same shape as GET /trades). Only the fields the Dashboard shows are typed. */
export type RecentTrade = {
  id: string;
  symbol?: string | null;
  asset_class?: string | null;
  direction?: string | null;
  status?: string | null;
  opened_at?: string | null;
  closed_at?: string | null;
  net_pnl?: number | null;
  [key: string]: unknown;
};

export type DashboardData = {
  period: { from: string | null; to: string | null; market: string | null; list_id: string | null };
  risk: RiskStats;
  stats: DashboardStats;
  daily: DailyRow[];
  best_setup: Highlight | null;
  costliest_habit: Highlight | null;
  by_market: MarketStats[];
  recent_trades: RecentTrade[];
  has_trades: boolean;
};

export function createDashboardApi(api: Api) {
  return {
    /** Null without an API URL (local work, previews). Rejects with an ApiError otherwise. */
    async getDashboard(query: DashboardQuery, signal?: AbortSignal): Promise<DashboardData | null> {
      if (!api.connected) return null;
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
      }
      return api.request<DashboardData>('GET', `/dashboard?${params.toString().replace(/\+/g, '%20')}`, { signal });
    }
  };
}
