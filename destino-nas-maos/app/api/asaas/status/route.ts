
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const apiKey = process.env.ASAAS_API_KEY;

    if (!apiKey || !apiKey.startsWith("$aact_prod_")) {
      return NextResponse.json(
        { success: false, error: "Configuração da API Asaas inválida." },
        { status: 500 }
      );
    }

    const paymentId = request.nextUrl.searchParams.get("paymentId");

    if (
      !paymentId ||
      !/^pay_[a-zA-Z0-9_-]+$/.test(paymentId)
    ) {
      return NextResponse.json(
        { success: false, error: "Identificador de pagamento inválido." },
        { status: 400 }
      );
    }

    const response = await fetch(
      `https://api.asaas.com/v3/payments/${encodeURIComponent(paymentId)}`,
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

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          error: "Não foi possível consultar o pagamento no Asaas.",
        },
        { status: 502 }
      );
    }

    const status = payment.status;

    return NextResponse.json({
      success: true,
      paymentId: payment.id,
      status,
      paid: status === "RECEIVED" || status === "CONFIRMED",
    });
  } catch (error) {
    console.error("Erro ao consultar pagamento Asaas:", error);

    return NextResponse.json(
      { success: false, error: "Erro interno ao consultar pagamento." },
      { status: 500 }
    );
  }
}
