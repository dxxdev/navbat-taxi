import { act, renderHook } from "@testing-library/react-native";

import { formatMmSs, useCountdown } from "@/core/useCountdown";

const NOW = new Date("2026-12-03T10:00:00.000Z");
const inSeconds = (s: number) => new Date(NOW.getTime() + s * 1000).toISOString();

describe("formatMmSs", () => {
  it("soniyani yuqoriga yaxlitlaydi va manfiyni 0 qiladi", () => {
    expect(formatMmSs(0)).toBe("00:00");
    expect(formatMmSs(-500)).toBe("00:00");
    expect(formatMmSs(1)).toBe("00:01");
    expect(formatMmSs(59_001)).toBe("01:00");
    expect(formatMmSs(65_000)).toBe("01:05");
  });
});

describe("useCountdown", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });
  afterEach(() => jest.useRealTimers());

  const advance = async (ms: number) => {
    await act(async () => {
      jest.advanceTimersByTime(ms);
    });
  };

  it("har soniyada kamayadi va tugaganda onExpire ni BIR marta chaqiradi", async () => {
    const onExpire = jest.fn();
    const { result } = await renderHook(() => useCountdown(inSeconds(3), onExpire));

    expect(result.current.label).toBe("00:03");
    expect(result.current.expired).toBe(false);

    await advance(1000);
    expect(result.current.label).toBe("00:02");
    expect(onExpire).not.toHaveBeenCalled();

    await advance(2000);
    expect(result.current.label).toBe("00:00");
    expect(result.current.expired).toBe(true);
    expect(onExpire).toHaveBeenCalledTimes(1);

    await advance(5000);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("muddati allaqachon o'tgan bo'lsa, darhol expired", async () => {
    const onExpire = jest.fn();
    const { result } = await renderHook(() => useCountdown(inSeconds(-10), onExpire));
    expect(result.current.expired).toBe(true);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("expiresAt o'zgarsa, taymer qayta boshlanadi", async () => {
    const onExpire = jest.fn();
    const { result, rerender } = await renderHook(
      (p: { at: string }) => useCountdown(p.at, onExpire),
      { initialProps: { at: inSeconds(2) } },
    );
    await advance(2000);
    expect(onExpire).toHaveBeenCalledTimes(1);

    await rerender({ at: inSeconds(62) }); // 2 s o'tgan: yangi muddat = hozir + 60 s
    expect(result.current.expired).toBe(false);
    expect(result.current.label).toBe("01:00");
  });

  it("muddat yo'q (null/undefined/noto'g'ri) bo'lsa onExpire chaqirilmaydi", async () => {
    const onExpire = jest.fn();
    const a = await renderHook(() => useCountdown(null, onExpire));
    const b = await renderHook(() => useCountdown(undefined, onExpire));
    const c = await renderHook(() => useCountdown("noto'g'ri", onExpire));
    await advance(3000);
    expect(onExpire).not.toHaveBeenCalled();
    expect(a.result.current.expired).toBe(false);
    expect(b.result.current.expired).toBe(false);
    expect(c.result.current.expired).toBe(false);
  });
});