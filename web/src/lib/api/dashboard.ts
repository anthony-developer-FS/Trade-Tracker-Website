/** The app's Dashboard call, bound to the API client. Logic and docs: dashboard-core.ts. */
import { api } from './connection.ts';
import { createDashboardApi } from './dashboard-core.ts';

export type { DashboardData, DashboardStats, DashboardQuery, DailyRow, Highlight, MarketStats, RecentTrade, RiskStats } from './dashboard-core.ts';

export const getDashboard = createDashboardApi(api).getDashboard;
