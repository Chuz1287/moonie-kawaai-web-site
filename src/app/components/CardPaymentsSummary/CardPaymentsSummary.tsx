"use client";

import {
  formatCardMoney,
  formatCardPercent,
  formatPlanLabel,
  type CardPaymentsSummaryProps,
} from "./CardPaymentsSummary.logic";
import styles from "./CardPaymentsSummary.module.scss";

export default function CardPaymentsSummary({
  summary,
  title = "Pagos con tarjeta",
  loading = false,
}: CardPaymentsSummaryProps) {
  const metrics = [
    { label: "Cobrado con tarjeta", value: formatCardMoney(summary.cardTotal) },
    { label: "Comisión pagada", value: formatCardMoney(summary.feesTotal), tone: styles.warning },
    { label: "Neto a recibir", value: formatCardMoney(summary.netTotal), tone: styles.success },
    { label: "Comisión efectiva", value: formatCardPercent(summary.effectiveFeePercent) },
    { label: "Ventas con tarjeta", value: String(summary.cardSalesCount) },
    {
      label: "Ventas en efectivo",
      value: `${summary.cashSalesCount} · ${formatCardMoney(summary.cashTotal)}`,
    },
  ];

  return (
    <section className={styles.scope} aria-label={title} aria-busy={loading}>
      <h2 className={styles.title}>{title}</h2>

      <div className={styles.metricsContainer}>
        {metrics.map((metric) => (
          <div key={metric.label} className={styles.metricBox}>
            <p className={styles.metricLabel}>{metric.label}</p>
            <p className={`${styles.metricValue} ${metric.tone ?? ""}`}>{metric.value}</p>
          </div>
        ))}
      </div>

      {summary.plans.length > 0 && (
        <>
          <h3 className={styles.subtitle}>Por plazo (neto − comisión)</h3>
          <div className={styles.metricsContainer}>
            {summary.plans.map((plan) => (
              <div key={plan.installments} className={styles.metricBox}>
                <p className={styles.metricLabel}>
                  {formatPlanLabel(plan.installments)} ({plan.salesCount})
                </p>
                <p className={styles.metricValue}>
                  {formatCardMoney(plan.net)}
                  <span className={styles.planFee}> − {formatCardMoney(plan.fees)}</span>
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
