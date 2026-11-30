// Barcha query kalitlari shu yerda
export const queryKeys = {
  catalog: {
    cities: ["catalog", "cities"] as const,
    stations: (cityId: unknown) => ["catalog", "stations", cityId] as const,
    routes: (stationId: unknown) => ["catalog", "routes", stationId] as const,
    route: (routeId: unknown) => ["catalog", "route", routeId] as const,
  },
  driver: {
    me: ["driver", "me"] as const,
    queue: ["driver", "queue"] as const,
  },
  passenger: {
    routeQueue: (routeId: unknown) => ["passenger", "route-queue", routeId] as const,
    activeBooking: (userId: unknown) => ["passenger", "active-booking", userId] as const,
    latestBooking: (userId: unknown) => ["passenger", "latest-booking", userId] as const,
    bookingSettings: ["passenger", "booking-settings"] as const,
  },
};