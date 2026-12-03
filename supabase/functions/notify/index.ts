// Edge Function: notify (stub)
// POST { notification_id } — outbox yozuvini "yuboradi" (hozircha faqat jurnalga yozadi).
// Himoya: x-webhook-secret sarlavhasi (env NOTIFY_WEBHOOK_SECRET). JWT tekshiruvi o'chiq
// (config.jsonc: functions.notify.verify_jwt = false), chunki chaqiruvchi — pg_net.
import { createClient } from "jsr:@supabase/supabase-js@2";

type NotificationRow = {
  id: string;
  user_id: string;
  type: string;
  payload: Record<string, unknown>;
  status: "pending" | "sent" | "failed";
  attempts: number;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

// ---------------------------------------------------------------------------
// Yetkazish nuqtasi. Hozircha faqat jurnal.
// TODO: push — FCM / Expo Push shu yerda ulanadi:
//   1) n.user_id bo'yicha qurilma tokenlarini o'qing (keyingi qismda jadval qo'shiladi);
//   2) n.type va n.payload dan sarlavha/matn yasang (ilovadagi matnlar bilan bir xil);
//   3) push provayderiga yuboring; xato bo'lsa throw qiling (chaqiruvchi 'failed' qiladi).
// ---------------------------------------------------------------------------
async function deliver(n: NotificationRow): Promise<void> {
  console.log(
    `[notify] ${n.type} -> user ${n.user_id} (xabar ${n.id}, urinish ${n.attempts})`,
    JSON.stringify(n.payload),
  );
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405);

  const expected = Deno.env.get("NOTIFY_WEBHOOK_SECRET");
  if (!expected) {
    console.error("[notify] NOTIFY_WEBHOOK_SECRET sozlanmagan");
    return json({ error: "SERVER_MISCONFIGURED" }, 500);
  }
  const given = req.headers.get("x-webhook-secret") ?? "";
  if (!safeEqual(given, expected)) return json({ error: "UNAUTHORIZED" }, 401);

  let id: unknown;
  try {
    id = (await req.json())?.notification_id;
  } catch {
    return json({ error: "BAD_REQUEST" }, 400);
  }
  if (typeof id !== "string" || !UUID_RE.test(id)) {
    return json({ error: "BAD_REQUEST" }, 400);
  }

  // Edge Functions muhitida avtomatik beriladigan o'zgaruvchilar (secret kalit mijozga tushmaydi)
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return json({ error: "SERVER_MISCONFIGURED" }, 500);

  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: row, error: readError } = await db
    .from("notifications")
    .select("id, user_id, type, payload, status, attempts")
    .eq("id", id)
    .maybeSingle();
  if (readError) {
    console.error("[notify] o'qishda xato:", readError.message);
    return json({ error: "DB_ERROR" }, 500);
  }
  if (!row) return json({ error: "NOT_FOUND" }, 404);
  if (row.status !== "pending") return json({ ok: true, skipped: row.status });

  // "Egallash": attempts += 1, faqat hali 'pending' va attempts o'zgarmagan bo'lsa.
  // Trigger va cron bir vaqtda chaqirsa, faqat bittasi o'tadi (ikki marta yuborilmaydi).
  const { data: claimed, error: claimError } = await db
    .from("notifications")
    .update({ attempts: row.attempts + 1 })
    .eq("id", id)
    .eq("status", "pending")
    .eq("attempts", row.attempts)
    .select("id")
    .maybeSingle();
  if (claimError) {
    console.error("[notify] egallashda xato:", claimError.message);
    return json({ error: "DB_ERROR" }, 500);
  }
  if (!claimed) return json({ ok: true, skipped: "claimed" });

  const current: NotificationRow = { ...(row as NotificationRow), attempts: row.attempts + 1 };

  try {
    await deliver(current);
    const { error } = await db
      .from("notifications")
      .update({ status: "sent", sent_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw new Error(error.message);
    return json({ ok: true, status: "sent" });
  } catch (e) {
    console.error("[notify] yuborilmadi:", e);
    await db.from("notifications").update({ status: "failed" }).eq("id", id);
    return json({ error: "DELIVERY_FAILED" }, 500);
  }
});