// Edge Function: telegram-bot
// Telegram webhook orqali foydalanuvchi kontaktini qabul qilib, telegram_contacts jadvaliga saqlaydi.
import { createClient } from "jsr:@supabase/supabase-js@2";

const BOT_API_BASE = "https://api.telegram.org/bot";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// Vaqtga bog'liq bo'lmagan taqqoslash (sirni sekin-asta topib olishdan himoya)
function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

async function sendTelegramMessage(token: string, chatId: number, text: string, replyMarkup?: unknown) {
  const url = `${BOT_API_BASE}${token}/sendMessage`;
  const body: Record<string, unknown> = {
    chat_id: chatId,
    text,
    parse_mode: "Markdown",
  };
  if (replyMarkup) {
    body.reply_markup = replyMarkup;
  }
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405);

  const expectedSecret = Deno.env.get("TELEGRAM_WEBHOOK_SECRET");
  const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  if (!expectedSecret || !botToken) {
    console.error("[telegram-bot] TELEGRAM_WEBHOOK_SECRET yoki TELEGRAM_BOT_TOKEN sozlanmagan");
    return json({ error: "SERVER_MISCONFIGURED" }, 500);
  }

  const givenSecret = req.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
  if (!safeEqual(givenSecret, expectedSecret)) {
    return json({ error: "UNAUTHORIZED" }, 401);
  }

  let update: any;
  try {
    update = await req.json();
  } catch {
    return json({ error: "BAD_REQUEST" }, 400);
  }

  const message = update?.message;
  if (!message) return json({ ok: true });

  const chatId = message.chat?.id;
  const chatType = message.chat?.type;
  const fromId = message.from?.id;

  if (!chatId || !fromId) return json({ ok: true });

  // /start buyrug'i
  if (message.text && message.text.startsWith("/start")) {
    const welcomeText =
      "Assalomu alaykum! NavbatTaxi ilovasida ro'yxatdan o'tish uchun telefon raqamingizni yuboring.";
    const keyboard = {
      keyboard: [[{ text: "📱 Telefon raqamni ulashish", request_contact: true }]],
      resize_keyboard: true,
      one_time_keyboard: true,
    };
    await sendTelegramMessage(botToken, chatId, welcomeText, keyboard);
    return json({ ok: true });
  }

  // Kontakt kelganda
  if (message.contact) {
    // Faqat private chat va contact.user_id === message.from.id tekshiruvi
    if (chatType !== "private" || message.contact.user_id !== fromId) {
      await sendTelegramMessage(
        botToken,
        chatId,
        "❌ Xatolik: Kontakt faqat shaxsiy chatda va o'zingizning raqamingiz bo'lishi kerak.",
      );
      return json({ ok: true });
    }

    let rawPhone = String(message.contact.phone_number || "").replace(/\D/g, "");
    // +998 bilan boshlangan yoki 998 bilan boshlangan 12 xonali raqam
    if (rawPhone.startsWith("998") && rawPhone.length === 12) {
      // to'g'ri format
    } else if (rawPhone.length === 9) {
      rawPhone = "998" + rawPhone;
    }

    if (!/^998[0-9]{9}$/.test(rawPhone)) {
      await sendTelegramMessage(
        botToken,
        chatId,
        "❌ Faqat O'zbekiston raqami (+998...) qabul qilinadi.",
      );
      return json({ ok: true });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      console.error("[telegram-bot] Supabase env sozlanmagan");
      return json({ error: "SERVER_MISCONFIGURED" }, 500);
    }

    const db = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Shu telegram_user_id ning eski yozuvini o'chirish (agar boshqa raqam bilan bog'langan bo'lsa)
    await db.from("telegram_contacts").delete().eq("telegram_user_id", fromId);

    // phone bo'yicha upsert
    const { error: upsertError } = await db.from("telegram_contacts").upsert(
      {
        phone: rawPhone,
        chat_id: chatId,
        telegram_user_id: fromId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "phone" },
    );

    if (upsertError) {
      console.error("[telegram-bot] Saqlashda xato");
      await sendTelegramMessage(
        botToken,
        chatId,
        "❌ Ma'lumotlarni saqlashda xatolik yuz berdi. Qayta urinib ko'ring.",
      );
      return json({ ok: true });
    }

    await sendTelegramMessage(
      botToken,
      chatId,
      "✅ Telefon raqamingiz muvaffaqiyatli tasdiqlandi! Endi ilovaga qaytib ro'yxatdan o'tishingiz mumkin.",
      { remove_keyboard: true },
    );
    return json({ ok: true });
  }

  return json({ ok: true });
});
