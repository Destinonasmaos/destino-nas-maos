
import { NextResponse } from "next/server";

const ASAAS_URL = "https://api.asaas.com/v3";

export async function POST(request: Request) {
  try {
    const apiKey = (process.env.ASAAS_API_KEY ?? "").replace(/[\r\n]/g, "").trim();
    console.log("ASAAS KEY CHECK:", {
  exists: !!apiKey,
  correctPrefix: apiKey.startsWith("$aact_prod_"),
  length: apiKey.length
});
    if (!apiKey) {
      return NextResponse.json(
        { error: "Chave do Asaas não configurada." },
        { status: 500 }
      );
    }

    const body = await request.json();

    const { name, email, cpfCnpj, value } = body;

    if (
      !name ||
      !email ||
      !cpfCnpj ||
      !Number.isFinite(Number(value)) ||
      Number(value) <= 0
    ) {
      return NextResponse.json(
        { error: "Dados inválidos." },
        { status: 400 }
      );
    }

    const headers = {
  "Content-Type": "application/json",
  "User-Agent": "Destino nas Maos",
  "access_token": apiKey,
};

    // 1. Criar cliente
    const customerResponse = await fetch(
      `${ASAAS_URL}/customers`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          name,
          email,
          cpfCnpj,
        }),
      }
    );

    const customer = await customerResponse.json();

    if (!customerResponse.ok) {
      return NextResponse.json(
        { error: customer.errors || "Erro ao criar cliente." },
        { status: customerResponse.status }
      );
    }

    // 2. Criar cobrança
    const paymentResponse = await fetch(
      `${ASAAS_URL}/payments`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          customer: customer.id,
          billingType: "UNDEFINED",
          value: 9.90,
          dueDate: new Date().toISOString().slice(0, 10),
          description: "Leitura completa - Destino nas Mãos",
        }),
      }
    );

    const payment = await paymentResponse.json();

    if (!paymentResponse.ok) {
      return NextResponse.json(
        { error: payment.errors || "Erro ao criar cobrança." },
        { status: paymentResponse.status }
      );
    }

    return NextResponse.json({
      success: true,
      paymentId: payment.id,
      invoiceUrl: payment.invoiceUrl,
      status: payment.status,
    });

  } catch (error) {
  console.error("ERRO ASAAS:", error);
    return NextResponse.json(
      { error: "Erro interno ao processar pagamento." },
      { status: 500 }
    );
  }
}

