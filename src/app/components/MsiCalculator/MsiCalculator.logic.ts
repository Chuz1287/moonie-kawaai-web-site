import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_CARD_FEE_CONFIG,
  MSI_MIN_AMOUNT,
  MSI_PLANS,
  calculateMsiQuote,
  canOfferMsi,
  loadCardFeeConfig,
  saveCardFeeConfig,
  type CardFeeConfig,
  type MsiQuote,
} from "@/services/card-fees";

export const formatCurrency = (value: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(value);

export type MsiPlanRow = MsiQuote & {
  label: string;
  available: boolean;
};

export function useMsiCalculator() {
  const [amountInput, setAmountInput] = useState("");
  const [config, setConfig] = useState<CardFeeConfig>(DEFAULT_CARD_FEE_CONFIG);
  const [showRates, setShowRates] = useState(false);

  useEffect(() => {
    setConfig(loadCardFeeConfig());
  }, []);

  const amount = Number.parseFloat(amountInput) || 0;
  const msiAvailable = canOfferMsi(amount);

  const rows = useMemo<MsiPlanRow[]>(
    () =>
      MSI_PLANS.map((installments) => ({
        ...calculateMsiQuote(amount, installments, config),
        label: `${installments} meses`,
        available: msiAvailable,
      })),
    [amount, config, msiAvailable]
  );

  const singlePayment = useMemo(() => calculateMsiQuote(amount, 1, config), [amount, config]);

  const updateConfig = (next: CardFeeConfig) => setConfig(saveCardFeeConfig(next));

  const updateRate = (field: "baseRatePercent" | "fixedFee" | "vatPercent", value: string) => {
    updateConfig({ ...config, [field]: Number.parseFloat(value) || 0 });
  };

  const updateSurcharge = (installments: number, value: string) => {
    updateConfig({
      ...config,
      msiSurcharges: { ...config.msiSurcharges, [installments]: Number.parseFloat(value) || 0 },
    });
  };

  return {
    amountInput,
    setAmountInput,
    amount,
    config,
    rows,
    singlePayment,
    showRates,
    toggleRates: () => setShowRates((current) => !current),
    updateRate,
    updateSurcharge,
    msiMinAmount: MSI_MIN_AMOUNT,
    msiAvailable,
  };
}
