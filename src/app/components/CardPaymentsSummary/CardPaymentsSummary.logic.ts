import type { CardPaymentsSummary } from "@/services/card-fees";

export type CardPaymentsSummaryProps = {
  summary: CardPaymentsSummary;
  title?: string;
  loading?: boolean;
};

export function formatCardMoney(value: number) {
  return `$${value.toLocaleString("es-MX", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCardPercent(value: number) {
  return `${value.toFixed(2)}%`;
}

export function formatPlanLabel(installments: number) {
  return installments > 1 ? `${installments} MSI` : "1 pago";
}
