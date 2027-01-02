// Edge Function: send-sms
// Supabase Auth send_sms hook orqali chaqiriladi.
// Standardwebhooks yordamida imzoni tekshiradi va Supabase Auth yaratgan OTP kodni Telegram chat_id siga yuboradi.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { Webhook } from "npm:standardwebhooks@1.0.0";

const BOT_API_BASE = "https://api.telegram.org/bot";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405);

  const secret = Deno.env.get("SEND_SMS_HOOK_SECRET");
  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  if (!secret || !botToken) {
    console.error("[send-sms] Server konfiguratsiyasida xatolik");
    return json({ error: { message: "SERVER_MISCONFIGURED" } }, 500);
  }

  console.log("[send-sms] Hook request received");

  // Standardwebhooks imzosini tekshirish
  const headers = Object.fromEntries(req.headers.entries());
  const rawBody = await req.text();

  try {
    const wh = new Webhook(secret);
    wh.verify(rawBody, headers);
    console.log("[send-sms] Webhook signature verified");
  } catch (err) {
    console.error("[send-sms] Imzoni tekshirishda xato");
    return json({ error: { message: "UNAUTHORIZED" } }, 401);
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return json({ error: { message: "BAD_REQUEST" } }, 400);
  }

  const phoneRaw = payload?.user?.phone;
  const otp = payload?.sms?.otp;

  if (!phoneRaw || !otp) {
    return json({ error: { message: "BAD_REQUEST" } }, 400);
  }

  // Telefon raqamini normallashtirish (998XXXXXXXXX)
  let phoneDigits = String(phoneRaw).replace(/\D/g, "");
  if (phoneDigits.startsWith("998") && phoneDigits.length === 12) {
    // to'g'ri format
  } else if (phoneDigits.length === 9) {
    phoneDigits = "998" + phoneDigits;
  }

  if (!/^998[0-9]{9}$/.test(phoneDigits)) {
    console.warn("[send-sms] Noto'g'ri telefon formati");
    return json({ error: { message: "INVALID_PHONE" } }, 400);
  }

  console.log("[send-sms] Phone validation passed");

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("[send-sms] Supabase env sozlanmagan");
    return json({ error: { message: "SERVER_MISCONFIGURED" } }, 500);
  }

  const db = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // telegram_contacts jadvalidan chat_id ni aniq qidirish
  const { data: contact, error: dbError } = await db
    .from("telegram_contacts")
    .select("chat_id")
    .eq("phone", phoneDigits)
    .maybeSingle();

  if (dbError || !contact) {
    console.warn("[send-sms] Telegram kontakt topilmadi (bog'lanmagan raqam)");
    return json({ error: { message: "TELEGRAM_NOT_LINKED" } }, 400);
  }

  console.log("[send-sms] Telegram contact found");

  const chatId = contact.chat_id;
  const text = `🔑 NavbatTaxi tasdiqlash kodingiz: *${otp}*\n\nBu kodni hech kimga bermang.`;

  try {
    const res = await fetch(`${BOT_API_BASE}${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "Markdown",
      }),
    });

    const resJson = await res.json().catch(() => null);

    console.log("[send-sms] Telegram HTTP status:", res.status);
    console.log("[send-sms] Telegram API ok:", resJson?.ok);
    console.log(
      "[send-sms] Telegram API description:",
      resJson?.description ?? "No description",
    );

    if (!res.ok || !resJson?.ok) {
      return json({ error: { message: "TELEGRAM_SEND_FAILED" } }, 500);
    }
  } catch {
    console.error("[send-sms] Telegram ga yuborishda tarmoq xatosi");
    return json({ error: { message: "TELEGRAM_SEND_FAILED" } }, 500);
  }

  return json({ ok: true });
});
