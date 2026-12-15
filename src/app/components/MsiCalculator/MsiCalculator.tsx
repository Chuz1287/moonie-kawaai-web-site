"use client";

import { MSI_PLANS } from "@/services/card-fees";
import { formatCurrency, useMsiCalculator } from "./MsiCalculator.logic";
import styles from "./MsiCalculator.module.scss";

export default function MsiCalculator() {
  const model = useMsiCalculator();
  const { config } = model;

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <header className={styles.header}>
          <h1 className={styles.title}>Calculadora MSI (Clip)</h1>
          <p className={styles.subtitle}>
            Cotiza la venta a meses sin intereses. La sobretasa del banco se suma al precio del cliente; solo
            absorbemos la comisión base.
          </p>
        </header>

        <label className={styles.amountField}>
          <span>Precio de la venta</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={model.amountInput}
            onFocus={(event) => event.target.select()}
            onChange={(event) => model.setAmountInput(event.target.value)}
            placeholder="Ej. 10000"
          />
        </label>

        {model.amount > 0 && (
          <p className={styles.summary}>
            Una sola exhibición: el cliente paga {formatCurrency(model.amount)}, la comisión es{" "}
            {formatCurrency(model.singlePayment.absorbedFee)} y recibes {formatCurrency(model.singlePayment.net)}.
          </p>
        )}

        {!model.msiAvailable && model.amount > 0 && (
          <p className={styles.notice} role="status">
            Los meses sin intereses requieren una venta mínima de {formatCurrency(model.msiMinAmount)}.
          </p>
        )}

        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Plazo</th>
                <th>Cobrar al cliente</th>
                <th>Excedente</th>
                <th>Cliente paga / mes</th>
                <th>Comisión que absorbemos</th>
                <th>Recibes</th>
              </tr>
            </thead>
            <tbody>
              {model.rows.map((row) => (
                <tr key={row.installments} className={row.available ? undefined : styles.unavailable}>
                  <td>{row.label}</td>
                  <td className={styles.customerTotal}>{formatCurrency(row.customerTotal)}</td>
                  <td>{formatCurrency(row.customerExtra)}</td>
                  <td>{formatCurrency(row.monthlyPayment)}</td>
                  <td>{formatCurrency(row.absorbedFee)}</td>
                  <td className={styles.net}>{formatCurrency(row.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={styles.footnote}>
          «Cobrar al cliente» es el monto a capturar en la terminal: precio + sobretasa MSI con IVA. «Recibes» es
          el precio menos la comisión base con IVA.
        </p>

        <button type="button" className={styles.ratesToggle} onClick={model.toggleRates} aria-expanded={model.showRates}>
          {model.showRates ? "Ocultar tarifas" : "Ajustar tarifas"}
        </button>

        {model.showRates && (
          <div className={styles.rates}>
            <label>
              <span>Comisión base (%)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={config.baseRatePercent}
                onChange={(event) => model.updateRate("baseRatePercent", event.target.value)}
              />
            </label>
            <label>
              <span>Cuota fija ($)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={config.fixedFee}
                onChange={(event) => model.updateRate("fixedFee", event.target.value)}
              />
            </label>
            <label>
              <span>IVA (%)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={config.vatPercent}
                onChange={(event) => model.updateRate("vatPercent", event.target.value)}
              />
            </label>
            {MSI_PLANS.map((months) => (
              <label key={months}>
                <span>Sobretasa {months} meses (%)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={config.msiSurcharges[months]}
                  onChange={(event) => model.updateSurcharge(months, event.target.value)}
                />
              </label>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
