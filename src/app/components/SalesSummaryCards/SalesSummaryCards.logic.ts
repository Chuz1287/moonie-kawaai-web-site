import type { SalesViewMode } from "@/pos/sales/sales.logic";

export type SalesSummaryCardsProps = {
  totalRevenue: number;
  totalProfit: number;
  count: number;
  viewMode: SalesViewMode;
};
