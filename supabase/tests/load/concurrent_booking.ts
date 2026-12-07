// Parallel band qilish sinovi (FAQAT lokal Supabase'ga qarshi).
// Kerakli env (scripts/run-load-test.sh ularni `supabase status` dan oladi):
//   SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_KEY
// Secret kalit faqat shu jarayon xotirasida; hech qayerga yozilmaydi.
// Ishga tushirish: ./scripts/run-load-test.sh

import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { assert, assertEquals } from "jsr:@std/assert@1";

const API_URL = Deno.env.get("SUPABASE_URL") ?? "";
const PUBLISHABLE_KEY = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_KEY") ?? "";

if (!API_URL || !PUBLISHABLE_KEY || !SERVICE_KEY) {
  throw new Error(
    "SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY va SUPABASE_SERVICE_KEY kerak (scripts/run-load-test.sh orqali ishga tushiring)",
  );
}
// Xavfsizlik: secret kalit bilan faqat lokal bazaga ulanamiz
const host = new URL(API_URL).hostname;
if (!["127.0.0.1", "localhost"].includes(host)) {
  throw new Error(`Yuk testi faqat lokal Supabase uchun (host: ${host})`);
}

const RUN = crypto.randomUUID().slice(0, 8);
const PASSWORD = `Load-${RUN}-Pw1!`;
const noPersist = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};
const admin = createClient(API_URL, SERVICE_KEY, noPersist);

let phoneSeq = 1_000_000 + Math.floor(Math.random() * 8_000_000);
const nextPhone = () => `99899${String(phoneSeq++).padStart(7, "0")}`; // 998 99 xxxxxxx

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------- yordamchilar ----------

function must<T>(r: { data: T | null; error: { message: string } | null }, what: string): T {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data as T;
}

// Bir vaqtda cheklangan sondagi vazifa
async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (x: T, i: number) => Promise<R>,
): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (true) {
        const i = next++;
        if (i >= items.length) return;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}

// Hamma vazifa tayyor bo'lgach bir vaqtda ishga tushadi
async function fireTogether<T>(tasks: (() => Promise<T>)[]): Promise<T[]> {
  let open!: () => void;
  const gate = new Promise<void>((r) => (open = r));
  const running = tasks.map(async (t) => {
    await gate;
    return t();
  });
  open();
  return await Promise.all(running);
}

async function signIn(phone: string): Promise<SupabaseClient> {
  const c = createClient(API_URL, PUBLISHABLE_KEY, noPersist);
  for (let attempt = 1; attempt <= 4; attempt++) {
    const { error } = await c.auth.signInWithPassword({ phone, password: PASSWORD });
    if (!error) return c;
    // Auth rate limit (config.jsonc: auth.rate_limit.sign_in_sign_ups)
    if (error.status === 429 && attempt < 4) {
      await sleep(2000 * attempt);
      continue;
    }
    throw new Error(`signIn xatosi: ${error.message}`);
  }
  throw new Error("signIn: urinishlar tugadi");
}

type Outcome =
  | { ok: true; bookingId: string }
  | { ok: false; code: string; pgCode?: string };

async function tryBook(
  c: SupabaseClient,
  entryId: string,
  key: string,
  seats = 1,
  wait = 15,
): Promise<Outcome> {
  const { data, error } = await c.rpc("book_seat", {
    p_queue_entry_id: entryId,
    p_seats: seats,
    p_wait_minutes: wait,
    p_idempotency_key: key,
  });
  if (error) return { ok: false, code: error.message, pgCode: error.code };
  return { ok: true, bookingId: (data as { booking_id: string }).booking_id };
}

// ---------- test ma'lumotlari ----------

class Fixture {
  userIds: string[] = [];
  entryIds: string[] = [];
  cityId = "";
  stationId = "";
  routeId = "";
  private seq = 0;

  async init() {
    const city = must(
      await admin.from("cities").insert({ name_uz: `Yuk ${RUN}`, is_active: true }).select("id").single(),
      "city",
    ) as { id: string };
    this.cityId = city.id;
    const station = must(
      await admin
        .from("stations")
        .insert({
          city_id: this.cityId,
          name: `Yuk vokzal ${RUN}`,
          address: "Yuk",
          location: "SRID=4326;POINT(59.6 42.46)",
          is_active: true,
        })
        .select("id")
        .single(),
      "station",
    ) as { id: string };
    this.stationId = station.id;
    const route = must(
      await admin
        .from("routes")
        .insert({
          station_id: this.stationId,
          destination_name: `Yuk manzil ${RUN}`,
          fare_min: 40000,
          fare_max: 80000,
          duration_min: 120,
          is_active: true,
        })
        .select("id")
        .single(),
      "route",
    ) as { id: string };
    this.routeId = route.id;
  }

  async createUser(role: "driver" | "passenger", name: string) {
    const phone = nextPhone();
    const { data, error } = await admin.auth.admin.createUser({
      phone,
      password: PASSWORD,
      phone_confirm: true,
    });
    if (error) throw new Error(`createUser: ${error.message}`);
    const id = data.user.id;
    this.userIds.push(id);
    // Trigger profilni (role = null) yaratgan; rol va ismni belgilaymiz
    must(await admin.from("profiles").update({ role, full_name: name }).eq("id", id).select("id"), "profile");
    return { id, phone };
  }

  // Bo'sh joyi `freeSeats` ta qolgan faol navbat yozuvi (jami 4)
  async createEntry(freeSeats: number) {
    const n = ++this.seq;
    const driver = await this.createUser("driver", `Yuk haydovchi ${n}`);
    must(
      await admin
        .from("drivers")
        .insert({ user_id: driver.id, license_number: `LOAD-${RUN}-${n}`, status: "approved" })
        .select("user_id"),
      "driver",
    );
    const vehicle = must(
      await admin
        .from("vehicles")
        .insert({
          driver_id: driver.id,
          model: "Cobalt",
          color: "Oq",
          plate_number: `LD${RUN}${n}`,
          seats_total: 4,
        })
        .select("id")
        .single(),
      "vehicle",
    ) as { id: string };
    const entry = must(
      await admin
        .from("queue_entries")
        .insert({
          route_id: this.routeId,
          vehicle_id: vehicle.id,
          driver_id: driver.id,
          status: "active",
          seats_total: 4,
          seats_occupied: 4 - freeSeats,
          fare: 50000,
        })
        .select("id")
        .single(),
      "entry",
    ) as { id: string };
    this.entryIds.push(entry.id);
    return { entryId: entry.id, driverId: driver.id };
  }

  // Tartib: bandlar -> navbat yozuvlari -> foydalanuvchilar (cascade) -> katalog
  async cleanup() {
    try {
      if (this.entryIds.length) {
        await admin.from("bookings").delete().in("queue_entry_id", this.entryIds);
        await admin.from("queue_entries").delete().in("id", this.entryIds);
      }
      await mapLimit(this.userIds, 10, (id) => admin.auth.admin.deleteUser(id));
      if (this.routeId) await admin.from("routes").delete().eq("id", this.routeId);
      if (this.stationId) await admin.from("stations").delete().eq("id", this.stationId);
      if (this.cityId) await admin.from("cities").delete().eq("id", this.cityId);
    } catch (e) {
      console.error("[load] tozalashda xato (qo'lda tekshiring):", e);
    }
  }
}

type BookingRow = { id: string; seats: number; status: string; expires_at: string; passenger_id: string };

async function bookingsOf(entryId: string): Promise<BookingRow[]> {
  return must(
    await admin
      .from("bookings")
      .select("id, seats, status, expires_at, passenger_id")
      .eq("queue_entry_id", entryId),
    "bookings",
  ) as BookingRow[];
}

async function newBookingNotifications(driverId: string): Promise<number> {
  const rows = must(
    await admin.from("notifications").select("id").eq("user_id", driverId).eq("type", "booking.new"),
    "notifications",
  ) as unknown[];
  return rows.length;
}

// ---------- testlar ----------

Deno.test({
  name: "50 yo'lovchi bir vaqtda 1 ta bo'sh joyga band qiladi: aynan 1 ta muvaffaqiyat",
  sanitizeOps: false,
  sanitizeResources: false,
  fn: async () => {
    const fx = new Fixture();
    try {
      await fx.init();
      const { entryId, driverId } = await fx.createEntry(1);

      const N = 50;
      const passengers = await mapLimit(Array.from({ length: N }), 10, (_, i) =>
        fx.createUser("passenger", `Yuk yolovchi ${i + 1}`));
      const clients = await mapLimit(passengers, 10, (p) => signIn(p.phone));

      const t0 = performance.now();
      const results = await fireTogether(
        clients.map((c) => () => tryBook(c, entryId, crypto.randomUUID())),
      );
      const ms = Math.round(performance.now() - t0);

      const ok = results.filter((r) => r.ok);
      const fail = results.filter((r): r is Extract<Outcome, { ok: false }> => !r.ok);
      console.log(`[load] ${N} so'rov, ${ms} ms: ${ok.length} muvaffaqiyat, ${fail.length} rad etildi`);

      assertEquals(ok.length, 1, "aynan 1 ta muvaffaqiyat kutilgan");
      for (const f of fail) {
        assertEquals(f.code, "SEATS_UNAVAILABLE", `kutilmagan xato: ${f.code}`);
        assertEquals(f.pgCode, "PT409");
      }

      // Bazadagi holat
      const rows = await bookingsOf(entryId);
      assertEquals(rows.length, 1, "bazada aynan 1 ta band bo'lishi kerak");
      const entry = must(
        await admin.from("queue_entries").select("seats_total, seats_occupied").eq("id", entryId).single(),
        "entry",
      ) as { seats_total: number; seats_occupied: number };
      const activeSeats = rows
        .filter((r) => r.status === "active" && Date.parse(r.expires_at) > Date.now())
        .reduce((s, r) => s + r.seats, 0);
      assert(
        activeSeats <= entry.seats_total - entry.seats_occupied,
        `faol bandlar (${activeSeats}) bo'sh joydan (${entry.seats_total - entry.seats_occupied}) oshdi`,
      );
      assertEquals(await newBookingNotifications(driverId), 1, "haydovchiga 1 ta booking.new");
    } finally {
      await fx.cleanup();
    }
  },
});

Deno.test({
  name: "bir xil idempotency_key bilan 10 ta bir vaqtdagi book_seat: 1 ta band, hammasi bir xil natija",
  sanitizeOps: false,
  sanitizeResources: false,
  fn: async () => {
    const fx = new Fixture();
    try {
      await fx.init();
      // Aynan 1 ta bo'sh joy: qulfdan keyingi qayta tekshiruv bo'lmasa, g'olibdan keyingilar
      // o'z bandini "joy yo'q" deb rad etardi
      const { entryId, driverId } = await fx.createEntry(1);
      const p = await fx.createUser("passenger", "Yuk idempotent");
      const key = crypto.randomUUID();

      // Bitta yo'lovchi, 10 ta alohida klient (10 ta parallel ulanish)
      const clients = await mapLimit(Array.from({ length: 10 }), 5, () => signIn(p.phone));
      const results = await fireTogether(clients.map((c) => () => tryBook(c, entryId, key)));

      const failures = results.filter((r) => !r.ok);
      assertEquals(
        failures.length,
        0,
        `hammasi muvaffaqiyatli bo'lishi kerak, xatolar: ${JSON.stringify(failures)}`,
      );
      const ids = new Set(results.map((r) => (r as { bookingId: string }).bookingId));
      assertEquals(ids.size, 1, "hammasi bir xil booking_id qaytarishi kerak");

      const rows = await bookingsOf(entryId);
      assertEquals(rows.length, 1, "bazada 1 ta band");
      assertEquals(await newBookingNotifications(driverId), 1, "haydovchiga 1 ta booking.new");
    } finally {
      await fx.cleanup();
    }
  },
});