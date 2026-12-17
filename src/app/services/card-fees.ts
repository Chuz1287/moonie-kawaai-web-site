export const MSI_MIN_AMOUNT = 300;
export const MSI_PLANS = [3, 4, 6, 9, 12, 18, 24] as const;

export type CardFeeConfig = {
  baseRatePercent: number;
  fixedFee: number;
  vatPercent: number;
  // Sobretasa bancaria (sin IVA) por plazo en meses
  msiSurcharges: Record<number, number>;
};

export type PaymentMethod = "cash" | "card";

export type PaymentSelection = {
  method: PaymentMethod;
  // 1 = una sola exhibición, >1 = meses sin intereses
  installments: number;
};

export type CardFeeBreakdown = {
  baseCommission: number;
  surcharge: number;
  vat: number;
  total: number;
  net: number;
  effectivePercent: number;
};

export const DEFAULT_PAYMENT: PaymentSelection = { method: "cash", installments: 1 };

// Tarifa estándar de Clip (3.6% + IVA) y sobretasas MSI publicadas por Clip.
export const DEFAULT_CARD_FEE_CONFIG: CardFeeConfig = {
  baseRatePercent: 3.6,
  fixedFee: 1,
  vatPercent: 16,
  msiSurcharges: {
    3: 4.57,
    4: 3.76,
    6: 7.57,
    9: 11.07,
    12: 12.77,
    18: 19.27,
    24: 27.17,
  },
};

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

function clampNumber(value: unknown, fallback: number, max: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= max ? parsed : fallback;
}

export function sanitizeCardFeeConfig(raw: unknown): CardFeeConfig {
  const source = (raw && typeof raw === "object" ? raw : {}) as Partial<CardFeeConfig>;
  const rawSurcharges = (source.msiSurcharges && typeof source.msiSurcharges === "object"
    ? source.msiSurcharges
    : {}) as Record<string, unknown>;
  const msiSurcharges: Record<number, number> = {};

  for (const months of MSI_PLANS) {
    msiSurcharges[months] = clampNumber(
      rawSurcharges[String(months)],
      DEFAULT_CARD_FEE_CONFIG.msiSurcharges[months],
      100
    );
  }

  return {
    baseRatePercent: clampNumber(source.baseRatePercent, DEFAULT_CARD_FEE_CONFIG.baseRatePercent, 100),
    fixedFee: clampNumber(source.fixedFee, DEFAULT_CARD_FEE_CONFIG.fixedFee, 1000),
    vatPercent: clampNumber(source.vatPercent, DEFAULT_CARD_FEE_CONFIG.vatPercent, 100),
    msiSurcharges,
  };
}

export function isValidInstallments(installments: number): boolean {
  return installments === 1 || (MSI_PLANS as readonly number[]).includes(installments);
}

export function canOfferMsi(amount: number): boolean {
  return amount >= MSI_MIN_AMOUNT;
}

function surchargePercent(installments: number, config: CardFeeConfig): number {
  return installments > 1 ? config.msiSurcharges[installments] ?? 0 : 0;
}

// Cuánto nos cuesta cobrar `amount` con la terminal: comisión base + sobretasa MSI + IVA.
export function calculateCardFee(
  amount: number,
  installments: number,
  config: CardFeeConfig
): CardFeeBreakdown {
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;
  if (safeAmount === 0) {
    return { baseCommission: 0, surcharge: 0, vat: 0, total: 0, net: 0, effectivePercent: 0 };
  }

  const baseCommission = (safeAmount * config.baseRatePercent) / 100 + config.fixedFee;
  const surcharge = (safeAmount * surchargePercent(installments, config)) / 100;
  const vat = ((baseCommission + surcharge) * config.vatPercent) / 100;
  const total = baseCommission + surcharge + vat;

  return {
    baseCommission: round2(baseCommission),
    surcharge: round2(surcharge),
    vat: round2(vat),
    total: round2(total),
    net: round2(safeAmount - total),
    effectivePercent: (total / safeAmount) * 100,
  };
}

// Precio que debe pagar el cliente para que, tras la comisión, recibamos `desiredNet`.
export function calculateGrossForNet(
  desiredNet: number,
  installments: number,
  config: CardFeeConfig
): number {
  if (!Number.isFinite(desiredNet) || desiredNet <= 0) return 0;

  const vatFactor = 1 + config.vatPercent / 100;
  const percentRate = (config.baseRatePercent + surchargePercent(installments, config)) / 100;
  const denominator = 1 - percentRate * vatFactor;
  if (denominator <= 0) return 0;

  return round2((desiredNet + config.fixedFee * vatFactor) / denominator);
}

export type MsiQuote = {
  installments: number;
  // Lo que se le cobra al cliente en la terminal (precio + sobretasa MSI con IVA)
  customerTotal: number;
  // Excedente que paga el cliente por financiar
  customerExtra: number;
  monthlyPayment: number;
  // Comisión base (+IVA) sobre el cobro; es el único costo que absorbemos
  absorbedFee: number;
  net: number;
};

// La sobretasa MSI se traslada al cliente; nosotros solo absorbemos la comisión base.
export function calculateMsiQuote(
  amount: number,
  installments: number,
  config: CardFeeConfig
): MsiQuote {
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;
  // Siempre debemos recibir lo mismo que en una sola exhibición
  const targetNet = safeAmount > 0 ? calculateCardFee(safeAmount, 1, config).net : 0;
  const customerTotal = installments > 1 ? calculateGrossForNet(targetNet, installments, config) : safeAmount;
  const absorbedFee = safeAmount - targetNet;

  return {
    installments,
    customerTotal: round2(customerTotal),
    customerExtra: round2(customerTotal - safeAmount),
    monthlyPayment: round2(customerTotal / installments),
    absorbedFee: round2(absorbedFee),
    net: round2(targetNet),
  };
}

export const FEE_CONFIG_STORAGE_KEY = "moonie_kawaai_card_fee_config_v2";

export function loadCardFeeConfig(): CardFeeConfig {
  try {
    const saved = localStorage.getItem(FEE_CONFIG_STORAGE_KEY);
    if (saved) return sanitizeCardFeeConfig(JSON.parse(saved));
  } catch {
    // Configuración corrupta: se usan los valores por defecto
  }
  return DEFAULT_CARD_FEE_CONFIG;
}

export function saveCardFeeConfig(config: CardFeeConfig): CardFeeConfig {
  const sanitized = sanitizeCardFeeConfig(config);
  localStorage.setItem(FEE_CONFIG_STORAGE_KEY, JSON.stringify(sanitized));
  return sanitized;
}

export function calculatePaymentFee(
  amount: number,
  payment: PaymentSelection,
  config: CardFeeConfig
): CardFeeBreakdown {
  if (payment.method !== "card") {
    return calculateCardFee(0, 1, config);
  }
  return calculateCardFee(amount, payment.installments, config);
}

export function formatInstallmentsLabel(installments: number): string {
  return installments > 1 ? `${installments} meses sin intereses` : "Una sola exhibición";
}

export type CardPaymentPlanSummary = {
  installments: number;
  salesCount: number;
  total: number;
  fees: number;
  net: number;
};

export type CardPaymentsSummary = {
  cardSalesCount: number;
  cashSalesCount: number;
  cardTotal: number;
  cashTotal: number;
  feesTotal: number;
  // Lo que se recibe de la terminal después de descontar la comisión
  netTotal: number;
  effectiveFeePercent: number;
  plans: CardPaymentPlanSummary[];
};

export type CardPaymentSaleInput = Record<string, unknown> & {
  total?: unknown;
  payment_method?: unknown;
  card_fee?: unknown;
  installments?: unknown;
};

export const EMPTY_CARD_PAYMENTS_SUMMARY: CardPaymentsSummary = {
  cardSalesCount: 0,
  cashSalesCount: 0,
  cardTotal: 0,
  cashTotal: 0,
  feesTotal: 0,
  netTotal: 0,
  effectiveFeePercent: 0,
  plans: [],
};

function toFiniteNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

// Desglosa las ventas por forma de pago. Las ventas sin `payment_method` (anteriores a la
// migración de comisiones) cuentan como efectivo.
export function summarizeCardPayments(sales: CardPaymentSaleInput[]): CardPaymentsSummary {
  const plans = new Map<number, CardPaymentPlanSummary>();
  let cardSalesCount = 0;
  let cashSalesCount = 0;
  let cardTotal = 0;
  let cashTotal = 0;
  let feesTotal = 0;

  for (const sale of sales) {
    const total = toFiniteNumber(sale.total);

    if (sale.payment_method !== "card") {
      cashSalesCount += 1;
      cashTotal += total;
      continue;
    }

    const fee = toFiniteNumber(sale.card_fee);
    const installments = isValidInstallments(toFiniteNumber(sale.installments))
      ? toFiniteNumber(sale.installments)
      : 1;
    const plan = plans.get(installments) ?? {
      installments,
      salesCount: 0,
      total: 0,
      fees: 0,
      net: 0,
    };

    plan.salesCount += 1;
    plan.total += total;
    plan.fees += fee;
    plans.set(installments, plan);

    cardSalesCount += 1;
    cardTotal += total;
    feesTotal += fee;
  }

  return {
    cardSalesCount,
    cashSalesCount,
    cardTotal: round2(cardTotal),
    cashTotal: round2(cashTotal),
    feesTotal: round2(feesTotal),
    netTotal: round2(cardTotal - feesTotal),
    effectiveFeePercent: cardTotal > 0 ? (feesTotal / cardTotal) * 100 : 0,
    plans: [...plans.values()]
      .map((plan) => ({
        ...plan,
        total: round2(plan.total),
        fees: round2(plan.fees),
        net: round2(plan.total - plan.fees),
      }))
      .sort((first, second) => first.installments - second.installments),
  };
}
