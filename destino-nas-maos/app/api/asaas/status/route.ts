
import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const apiKey = (process.env.ASAAS_API_KEY ?? "").trim();

    if (!apiKey.startsWith("$aact_prod_")) {
      return NextResponse.json(
        { success: false, error: "Configuração da API Asaas inválida." },
        { status: 500 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Dados inválidos." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Dados inválidos." },
        { status: 400 }
      );
    }

    const input = body as Record<string, unknown>;
    const orderId = typeof input.orderId === "string" ? input.orderId : "";
    const token = typeof input.token === "string" ? input.token : "";

    if (
      !/^[0-9a-f-]{36}$/i.test(orderId) ||
      !/^[a-f0-9]{64}$/i.test(token)
    ) {
      return NextResponse.json(
        { success: false, error: "Dados de acesso inválidos." },
        { status: 400 }
      );
    }

    const tokenHash = createHash("sha256").update(token).digest("hex");

    const { data: order, error: dbError } = await supabaseAdmin
      .from("orders")
      .select("id,payment_id,amount,status,access_token_hash")
      .eq("id", orderId)
      .maybeSingle();

    if (dbError) {
      console.error("Erro no Supabase:", dbError.message);
      return NextResponse.json(
        { success: false, error: "Erro ao consultar pedido." },
        { status: 500 }
      );
    }

    if (!order || !order.access_token_hash) {
      return NextResponse.json(
        { success: false, error: "Pedido não encontrado." },
        { status: 404 }
      );
    }

    const storedHash = Buffer.from(order.access_token_hash, "hex");
    const receivedHash = Buffer.from(tokenHash, "hex");

    if (
      storedHash.length !== receivedHash.length ||
      !timingSafeEqual(storedHash, receivedHash)
    ) {
      return NextResponse.json(
        { success: false, error: "Acesso não autorizado." },
        { status: 403 }
      );
    }

    const response = await fetch(
      `https://api.asaas.com/v3/payments/${encodeURIComponent(order.payment_id)}`,
      {
        method: "GET",
        headers: {
          accept: "application/json",
          access_token: apiKey,
        },
        cache: "no-store",
      }
    );

    const payment = await response.json();

    if (!response.ok || payment.id !== order.payment_id) {
      return NextResponse.json(
        { success: false, error: "Não foi possível validar o pagamento." },
        { status: 502 }
      );
    }

    const correctAmount =
      Math.round(Number(payment.value) * 100) ===
      Math.round(Number(order.amount) * 100);

    if (!correctAmount) {
      return NextResponse.json(
        { success: false, error: "Valor do pagamento divergente." },
        { status: 409 }
      );
    }

    const paid =
      payment.status === "RECEIVED" ||
      payment.status === "CONFIRMED";

    const newStatus = paid
      ? "PAID"
      : payment.status === "CANCELLED"
        ? "CANCELLED"
        : payment.status === "EXPIRED"
          ? "EXPIRED"
          : "PENDING";

    if (newStatus !== order.status) {
      const updateData: {
        status: string;
        paid_at?: string;
      } = { status: newStatus };

      if (paid) {
        updateData.paid_at = new Date().toISOString();
      }

      const { error: updateError } = await supabaseAdmin
        .from("orders")
        .update(updateData)
        .eq("id", order.id);

      if (updateError) {
        console.error("Erro ao atualizar pedido:", updateError.message);
        return NextResponse.json(
          { success: false, error: "Erro ao atualizar pedido." },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      status: newStatus,
      paid,
    });

  } catch (error) {
    console.error("Erro ao consultar pagamento:", error);

    return NextResponse.json(
      { success: false, error: "Erro interno ao consultar pagamento." },
      { status: 500 }
    );
  }
}
