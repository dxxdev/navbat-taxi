import {
  DRIVER_ENTRY,
  getDriverRedirect,
  getGuardRedirect,
  isPublicRoute,
  LOGIN_ROUTE,
  PASSENGER_HOME,
  ROLE_ROUTE,
  type GuardInput,
} from "@/core/guards";
import type { MyDriver } from "@/data/driver";

const base: GuardInput = {
  segments: [],
  hasSession: true,
  sessionLoading: false,
  profile: { role: "passenger" },
};
const g = (o: Partial<GuardInput>) => getGuardRedirect({ ...base, ...o });

describe("isPublicRoute", () => {
  it("faqat /passenger va /passenger/queue/* ochiq", () => {
    expect(isPublicRoute(["passenger"])).toBe(true);
    expect(isPublicRoute(["passenger", "queue", "[routeId]"])).toBe(true);
    expect(isPublicRoute(["passenger", "book", "[entryId]"])).toBe(false);
    expect(isPublicRoute(["passenger", "booking"])).toBe(false);
    expect(isPublicRoute(["driver"])).toBe(false);
    expect(isPublicRoute([])).toBe(false);
    expect(isPublicRoute(["passenger", "car", "[entryId]"])).toBe(true);
    expect(isPublicRoute(["passenger", "car", "[entryId]", "gate"])).toBe(true);
    expect(isPublicRoute(["passenger", "book", "[entryId]", "confirm"])).toBe(
      false,
    );
  });
});

describe("getGuardRedirect", () => {
  it("sessiya yuklanayotganda joyida qoladi", () => {
    expect(
      g({ sessionLoading: true, hasSession: false, segments: ["driver"] }),
    ).toBeNull();
  });

  describe("sessiya yo'q", () => {
    const s = (segments: string[]) =>
      g({ hasSession: false, profile: undefined, segments });
    it("kirish ekrani va ommaviy marshrutlar ochiq", () => {
      expect(s(["(auth)", "login"])).toBeNull();
      expect(s(["passenger"])).toBeNull();
      expect(s(["passenger", "queue", "[routeId]"])).toBeNull();
    });
    it("qolganlari kirishga yo'naltiriladi", () => {
      expect(s(["passenger", "book", "[entryId]"])).toBe(LOGIN_ROUTE);
      expect(s(["passenger", "booking"])).toBe(LOGIN_ROUTE);
      expect(s(["driver"])).toBe(LOGIN_ROUTE);
      expect(s(["(onboarding)", "role"])).toBe(LOGIN_ROUTE);
    });
    it("bosh sahifa ('/') yo'nalish tanlashga olib boradi", () => {
      expect(s([])).toBe(PASSENGER_HOME);
    });
  });

  it("profil hali yuklanmagan (undefined): kutadi", () => {
    expect(g({ profile: undefined, segments: ["driver"] })).toBeNull();
  });

  it("profil qatori yo'q (null): kirish ekranida qoladi, boshqa joydan kirishga", () => {
    expect(g({ profile: null, segments: ["(auth)", "otp"] })).toBeNull();
    expect(g({ profile: null, segments: ["passenger"] })).toBe(LOGIN_ROUTE);
  });

  describe("role = null", () => {
    const s = (segments: string[]) => g({ profile: { role: null }, segments });
    it("onboarding ichida qoladi", () => {
      expect(s(["(onboarding)", "role"])).toBeNull();
    });
    it("boshqa joydan rol tanlashga yo'naltiriladi", () => {
      expect(s(["passenger"])).toBe(ROLE_ROUTE);
      expect(s(["(auth)", "login"])).toBe(ROLE_ROUTE);
      expect(s([])).toBe(ROLE_ROUTE);
    });
  });

  describe("passenger", () => {
    it("/passenger ichida qoladi", () => {
      expect(g({ segments: ["passenger", "booking"] })).toBeNull();
    });
    it("boshqa joydan bosh sahifaga", () => {
      expect(g({ segments: ["(auth)", "otp"] })).toBe(PASSENGER_HOME);
      expect(g({ segments: ["driver"] })).toBe(PASSENGER_HOME);
      expect(g({ segments: [] })).toBe(PASSENGER_HOME);
    });
    it("redirectTo bo'lsa, shu yo'lga qaytariladi", () => {
      expect(
        g({
          segments: ["(auth)", "otp"],
          redirectTo: "/passenger/book/x?routeId=y",
        }),
      ).toBe("/passenger/book/x?routeId=y");
    });
    it("redirectTo bo'lsa ham, passenger bo'limida bo'lsa joyida qoladi", () => {
      expect(
        g({ segments: ["passenger"], redirectTo: "/passenger/booking" }),
      ).toBeNull();
    });
  });

  describe("driver", () => {
    const s = (segments: string[]) =>
      g({ profile: { role: "driver" }, segments });
    it("/driver ichida qoladi", () => {
      expect(s(["driver", "queue"])).toBeNull();
    });
    it("boshqa joydan haydovchi kirish nuqtasiga", () => {
      expect(s(["passenger"])).toBe(DRIVER_ENTRY);
      expect(s(["(auth)", "login"])).toBe(DRIVER_ENTRY);
    });
  });

  it("dispatcher/admin: prototipda tegmaydi", () => {
    expect(g({ profile: { role: "admin" }, segments: ["driver"] })).toBeNull();
    expect(g({ profile: { role: "dispatcher" }, segments: [] })).toBeNull();
  });
});

describe("getDriverRedirect", () => {
  const veh: MyDriver extends null ? never : never = undefined as never;
  void veh;
  const mk = (status: "pending" | "approved" | "blocked"): MyDriver => ({
    status,
    license_number: "X",
    vehicles: [],
  });

  it("yuklanmoqda (undefined): tegmaydi", () => {
    expect(getDriverRedirect("/driver", undefined)).toBeNull();
  });

  it("yozuv yo'q (null): ro'yxatdan o'tishga", () => {
    expect(getDriverRedirect("/driver", null)).toBe("/driver/register");
    expect(getDriverRedirect("/driver/register", null)).toBeNull();
  });

  it("approved: /driver va ichki sahifalar ochiq; register/status yopiq", () => {
    expect(getDriverRedirect("/driver", mk("approved"))).toBeNull();
    expect(getDriverRedirect("/driver/queue", mk("approved"))).toBeNull();
    expect(getDriverRedirect("/driver/register", mk("approved"))).toBe(
      "/driver",
    );
    expect(getDriverRedirect("/driver/status", mk("approved"))).toBe("/driver");
    expect(getDriverRedirect("/", mk("approved"))).toBe("/driver");
  });

  it.each(["pending", "blocked"] as const)("%s: faqat status ekrani", (st) => {
    expect(getDriverRedirect("/driver/status", mk(st))).toBeNull();
    expect(getDriverRedirect("/driver", mk(st))).toBe("/driver/status");
    expect(getDriverRedirect("/driver/queue", mk(st))).toBe("/driver/status");
    expect(getDriverRedirect("/driver/register", mk(st))).toBe(
      "/driver/status",
    );
  });
});
