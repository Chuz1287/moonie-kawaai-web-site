import { NextResponse } from "next/server";
import { denyUnauthorizedApi } from "@/lib/auth-server";
import { createClient } from "@supabase/supabase-js";
import { fetchSalesFromSupabase } from "@/services/sales";
import { fetchProductsFromSupabase } from "@/services/catalog";
import {
  calculatePaymentFee,
  canOfferMsi,
  isValidInstallments,
  sanitizeCardFeeConfig,
  MSI_MIN_AMOUNT,
} from "@/services/card-fees";
import type { Product } from "@/types/store";

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function GET() {
  const denied = await denyUnauthorizedApi();
  if (denied) return denied;
  const sales = await fetchSalesFromSupabase();

  return NextResponse.json({
    sales,
    total: sales.length,
  });
}

export async function POST(request: Request) {
  const denied = await denyUnauthorizedApi();
  if (denied) return denied;
  try {
    const body = (await request.json()) as {
      cart?: Array<{ productId: string; quantity: number; unitPrice?: number; price?: number; note?: string }>;
      eventId?: string;
      payment?: { method?: string; installments?: number };
      feeConfig?: unknown;
    };

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return NextResponse.json(
        {
          ok: false,
          message: "Supabase no está configurado.",
        },
        { status: 500 }
      );
    }

    const cart = Array.isArray(body.cart) ? body.cart : [];

    if (cart.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "El carrito está vacío.",
        },
        { status: 400 }
      );
    }

    const client = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { error: saleSchemaError } = await client
      .from("sales")
      .select("items")
      .limit(1);

    if (saleSchemaError) {
      console.error("Sale items column is unavailable:", saleSchemaError);
      return NextResponse.json(
        {
          ok: false,
          message:
            "No se puede registrar la venta porque Supabase aún no tiene el detalle de productos (columna sales.items). Ejecuta la migración 20261008_add_sales_items.sql.",
        },
        { status: 503 }
      );
    }

    const eventId = String(body.eventId || "default");
    if (eventId !== "default") {
      const { data: event, error: eventError } = await client
        .from("events")
        .select("id, is_active")
        .eq("id", eventId)
        .maybeSingle();

      if (eventError) {
        throw new Error(`No se pudo validar el evento seleccionado: ${eventError.message}`);
      }
      if (!event) {
        return NextResponse.json({ ok: false, message: "El evento seleccionado ya no existe." }, { status: 404 });
      }
      if (!event.is_active) {
        return NextResponse.json({ ok: false, message: "Este evento está cerrado y ya no acepta ventas." }, { status: 409 });
      }
    }

    const productIds = cart
      .map((item) => String(item.productId ?? ""))
      .filter(Boolean);

    if (productIds.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message: "No hay productos válidos en el carrito.",
        },
        { status: 400 }
      );
    }

    const numericIds = productIds.map((id) => Number(id)).filter(Number.isFinite);

    const { data: products, error: productsError } = await client
      .from("products")
      .select("id, personaje, serie, stock, costo, precio")
      .in("id", numericIds);

    if (productsError || !products) {
      return NextResponse.json(
        {
          ok: false,
          message: productsError?.message ?? "No se pudo consultar el inventario.",
        },
        { status: 500 }
      );
    }

    const productMap = new Map(
      products.map((product) => [String(product.id ?? ""), product])
    );

    const saleItems = cart.map((item) => {
      const product = productMap.get(String(item.productId ?? ""));
      const quantity = Number(item.quantity ?? 0);
      const productPrice = Number(product?.precio ?? 0);
      const requestedPrice = item.unitPrice ?? item.price;
      const parsedPrice = Number(requestedPrice ?? productPrice);
      const unitPrice = Number.isFinite(parsedPrice) ? parsedPrice : productPrice;
      const productCost = Number(product?.costo ?? product?.precio ?? unitPrice * 0.7);
      const note = typeof item.note === "string" ? item.note.trim().slice(0, 200) : "";

      return {
        productId: String(item.productId ?? ""),
        productName: product?.personaje ?? "Producto",
        character: product?.personaje ?? "Producto",
        series: product?.serie ?? "",
        quantity,
        unitPrice,
        costo_unitario: productCost,
        ...(note ? { note } : {}),
      };
    });

    const total = saleItems.reduce(
      (sum, item) => sum + Number(item.unitPrice ?? 0) * Number(item.quantity ?? 0),
      0
    );
    const totalCost = saleItems.reduce(
      (sum, item) => sum + Number(item.costo_unitario ?? 0) * Number(item.quantity ?? 0),
      0
    );

    const paymentMethod = body.payment?.method === "card" ? "card" : "cash";
    const installments = paymentMethod === "card" ? Number(body.payment?.installments ?? 1) : 1;
    if (!isValidInstallments(installments)) {
      return NextResponse.json(
        { ok: false, message: "El plazo de meses sin intereses no es válido." },
        { status: 400 }
      );
    }
    if (installments > 1 && !canOfferMsi(total)) {
      return NextResponse.json(
        { ok: false, message: `Los meses sin intereses requieren una venta mínima de $${MSI_MIN_AMOUNT}.` },
        { status: 400 }
      );
    }
    const cardFee = calculatePaymentFee(
      total,
      { method: paymentMethod, installments },
      sanitizeCardFeeConfig(body.feeConfig)
    ).total;

    if (paymentMethod === "card") {
      const { error: paymentSchemaError } = await client
        .from("sales")
        .select("payment_method, card_fee, installments")
        .limit(1);

      if (paymentSchemaError) {
        console.error("Card fee columns are unavailable:", paymentSchemaError);
        return NextResponse.json(
          {
            ok: false,
            message:
              "No se puede registrar el cobro con tarjeta porque Supabase aún no tiene las columnas de comisión. Ejecuta la migración 20261215_add_sale_card_fees.sql.",
          },
          { status: 503 }
        );
      }
    }

    for (const item of cart) {
      const productId = String(item.productId ?? "");
      const product = productMap.get(productId);

      if (!product) {
        continue;
      }

      const currentStock = Number(product.stock ?? 0);
      const quantity = Number(item.quantity ?? 0);
      const nextStock = Math.max(0, currentStock - quantity);

      const { error: updateError } = await client
        .from("products")
        .update({ stock: nextStock })
        .eq("id", Number(productId));

      if (updateError) {
        throw new Error(updateError.message || "No se pudo descontar el stock.");
      }
    }

    const saleId = `sale-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const now = new Date();
    const firstLine = saleItems[0];
    const legacySalePayload = {
      id: saleId,
      personaje: firstLine?.productName ?? "Venta",
      serie: firstLine?.series ?? "General",
      tipo: "Venta",
      cantidad: firstLine ? Number(firstLine.quantity ?? 0) : 0,
      precio_venta_unitario: firstLine ? Number(firstLine.unitPrice ?? 0) : 0,
      costo_unitario: firstLine ? Number(firstLine.costo_unitario ?? 0) : 0,
      total,
      ganancia: total - totalCost - cardFee,
      fecha: now.toLocaleDateString("en-CA"),
      hora: now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }),
      event_id: eventId,
      created_at: now.toISOString(),
    };
    const salePayload = {
      ...legacySalePayload,
      items: saleItems,
      ...(paymentMethod === "card"
        ? { payment_method: "card", card_fee: cardFee, installments }
        : {}),
    };

    const { data: createdSale, error: saleError } = await client
      .from("sales")
      .insert(salePayload)
      .select()
      .single();

    if (saleError || !createdSale) {
      console.error("Sale insert failed:", saleError);
      return NextResponse.json(
        {
          ok: false,
          message: saleError?.message ?? "No se pudo registrar la venta.",
        },
        { status: 500 }
      );
    }

    let refreshedProducts: Product[] | undefined;
    let refreshWarning = "";
    try {
      refreshedProducts = await fetchProductsFromSupabase();
    } catch (refreshError) {
      // The sale is already persisted. Do not report it as failed just because
      // the follow-up catalog refresh failed.
      console.error("Sale succeeded but inventory refresh failed:", refreshError);
      refreshWarning = "No se pudo actualizar el catálogo; actualiza la página.";
    }

    return NextResponse.json({
      ok: true,
      sale: createdSale,
      products: refreshedProducts,
      message: refreshWarning
        ? `Venta registrada. ${refreshWarning}`
        : "Venta registrada y stock actualizado en vivo.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : "Error inesperado al cerrar la venta.",
      },
      { status: 500 }
    );
  }
}
