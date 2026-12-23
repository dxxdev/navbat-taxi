import { useRouteQueueRealtime } from "@/core/realtime";
import { useRouteQueue } from "@/data/passenger";

// Navbatdagi bitta mashina yozuvi (jonli yangilanadi)
export function useQueueEntry(routeId: string | undefined, entryId: string | undefined) {
  const queue = useRouteQueue(routeId);
  useRouteQueueRealtime(routeId);
  const item = queue.data?.items.find((i) => i.entry_id === entryId);
  return { queue, item };
}