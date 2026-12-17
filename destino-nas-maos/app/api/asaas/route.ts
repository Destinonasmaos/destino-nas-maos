
import { NextResponse } from "next/server";
import { randomBytes, createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ASAAS_URL = "https://api.asaas.com/v3";
const PRODUCT_VALUE = 9.90;

type JsonObject = Record<string, unknown>;

function getError(data: unknown): string {
  if (data && typeof data === "object") {
    const obj = data as JsonObject;

    if (Array.isArray(obj.errors)) {
      return obj.errors.map((item: unknown) => {
        if (item && typeof item === "object") {
          return String(
            (item as JsonObject).description || "Erro na API Asaas"
          );
        }
        return "Erro na API Asaas";
      }).join("; ");
    }

    if (typeof obj.message === "string") return obj.message;
    if (typeof obj.error === "string") return obj.error;
  }

  return "Não foi possível concluir a operação no Asaas.";
}

async function asaasRequest(
  path: string,
  method: string,
  apiKey: string,
  body?: JsonObject
) {
  const response = await fetch(`${ASAAS_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "DestinoNasMaos/1.0",
      access_token: apiKey,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    cache: "no-store",
  });

  const text = await response.text();
  let data: unknown;

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text || "Resposta inválida do Asaas." };
  }

  return {
    ok: response.ok,
    status: response.status,
    data,
  };
}

function getString(data: unknown, key: string): string {
  if (!data || typeof data !== "object") return "";
  const value = (data as JsonObject)[key];
  return typeof value === "string" ? value : "";
}

function todayInBrazil(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value || "";

  return `${part("year")}-${part("month")}-${part("day")}`;
}

export async function POST(request: Request) {
  try {
    const apiKey = (process.env.ASAAS_API_KEY ?? "")
      .replace(/[\r\n]/g, "")
      .trim();

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "ASAAS_API_KEY não configurada na Vercel." },
        { status: 500 }
      );
    }

    if (!apiKey.startsWith("$aact_prod_")) {
      return NextResponse.json(
        { success: false, error: "A chave não corresponde ao ambiente de Produção." },
        { status: 500 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Dados enviados em formato inválido." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Dados do cliente inválidos." },
        { status: 400 }
      );
    }

    const input = body as JsonObject;

    const name = typeof input.name === "string" ? input.name.trim() : "";
    const email = typeof input.email === "string" ? input.email.trim() : "";
    const cpfCnpj = typeof input.cpfCnpj === "string"
      ? input.cpfCnpj.replace(/\D/g, "")
      : typeof input.cpf === "string"
        ? input.cpf.replace(/\D/g, "")
        : "";

    if (!name || !email || !cpfCnpj) {
      return NextResponse.json(
        { success: false, error: "Nome, e-mail e CPF/CNPJ são obrigatórios." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: "E-mail inválido." },
        { status: 400 }
      );
    }

    if (![11, 14].includes(cpfCnpj.length)) {
      return NextResponse.json(
        { success: false, error: "CPF/CNPJ inválido." },
        { status: 400 }
      );
    }

    // Criar cliente no Asaas
    const customerResponse = await asaasRequest(
      "/customers",
      "POST",
      apiKey,
      { name, email, cpfCnpj }
    );

    if (!customerResponse.ok) {
      return NextResponse.json(
        {
          success: false,
          stage: "customer",
          error: getError(customerResponse.data),
          asaasStatus: customerResponse.status,
        },
        { status: 502 }
      );
    }

    const customerId = getString(customerResponse.data, "id");

    if (!customerId) {
      return NextResponse.json(
        { success: false, error: "O Asaas não retornou o ID do cliente." },
        { status: 502 }
      );
    }

    // Criar cobrança PIX
    const paymentResponse = await asaasRequest(
      "/payments",
      "POST",
      apiKey,
      {
        customer: customerId,
        billingType: "PIX",
        value: PRODUCT_VALUE,
        dueDate: todayInBrazil(),
        description: "Leitura completa - Destino nas Mãos",
      }
    );

    if (!paymentResponse.ok) {
      return NextResponse.json(
        {
          success: false,
          stage: "payment",
          error: getError(paymentResponse.data),
          asaasStatus: paymentResponse.status,
        },
        { status: 502 }
      );
    }

    const paymentId = getString(paymentResponse.data, "id");

    if (!paymentId) {
      return NextResponse.json(
        { success: false, error: "O Asaas não retornou o ID da cobrança." },
        { status: 502 }
      );
    }

    // Obter QR Code PIX
    const pixResponse = await asaasRequest(
      `/payments/${encodeURIComponent(paymentId)}/pixQrCode`,
      "GET",
      apiKey
    );

    if (!pixResponse.ok) {
      return NextResponse.json(
        {
          success: false,
          stage: "pix_qrcode",
          error: getError(pixResponse.data),
          asaasStatus: pixResponse.status,
          paymentId,
          message: "A cobrança foi criada, mas não foi possível obter o QR Code. Não gere outra cobrança antes de verificar esta no Asaas.",
        },
        { status: 502 }
      );
    }

    const encodedImage = getString(pixResponse.data, "encodedImage");
    const payload = getString(pixResponse.data, "payload");
    const expirationDate = getString(pixResponse.data, "expirationDate");

    if (!encodedImage || !payload) {
      return NextResponse.json(
        {
          success: false,
          stage: "pix_qrcode",
          error: "O Asaas não retornou o QR Code ou o código Copia e Cola.",
          paymentId,
        },
        { status: 502 }
      );
    }

    // Criar token privado e guardar somente seu hash no Supabase
    const accessToken = randomBytes(32).toString("hex");

    const accessTokenHash = createHash("sha256")
      .update(accessToken)
      .digest("hex");

    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        payment_id: paymentId,
        amount: PRODUCT_VALUE,
        status: "PENDING",
        access_token_hash: accessTokenHash,
      })
      .select("id")
      .single();

    if (orderError || !order) {
      console.error(
        "Erro ao registrar pedido no Supabase:",
        orderError?.message
      );

      return NextResponse.json(
        {
          success: false,
          stage: "order_registration",
          paymentId,
          error: "A cobrança PIX foi criada, mas não foi possível registrar o pedido. Não gere outra cobrança. Entre em contato com o suporte.",
        },
        { status: 502 }
      );
    }

    // Retornar dados do PIX e credenciais privadas do pedido
    return NextResponse.json({
      success: true,
      message: "Cobrança PIX criada com sucesso!",
      customerId,
      paymentId,
      orderId: order.id,
      accessToken,
      value: PRODUCT_VALUE,
      encodedImage,
      qrCodeImage: `data:image/png;base64,${encodedImage}`,
      payload,
      expirationDate,
      pix: {
        encodedImage,
        image: `data:image/png;base64,${encodedImage}`,
        payload,
        expirationDate,
      },
      payment: {
        id: paymentId,
        status: getString(paymentResponse.data, "status"),
        value: PRODUCT_VALUE,
      },
    });

  } catch (error) {
    console.error(
      "Erro interno na integração Asaas:",
      error instanceof Error ? error.message : "Erro desconhecido"
    );

    return NextResponse.json(
      {
        success: false,
        error: "Erro interno ao processar o pagamento PIX.",
      },
      { status: 500 }
    );
  }
}
