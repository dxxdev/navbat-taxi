import {
  Redirect,
  useLocalSearchParams,
  useRouter,
  type Href,
} from "expo-router";

import { FlowScreen } from "@/components/FlowScreen";
import { Button } from "@/components/ui/Button";
import { InfoCard } from "@/components/ui/InfoCard";
import { ScreenIntro } from "@/components/ui/ScreenIntro";
import { useSession } from "@/core/auth";
import { colors } from "@/core/tokens";
import { useRouteInfo } from "@/data/catalog";
import { queryErrorText } from "@/data/passenger";
import { useQueueEntry } from "@/data/queueEntry";
import { EntryState, missingStatus } from "@/features/passenger/EntryState";
import { VehicleHero } from "@/features/passenger/VehicleHero";
import { strings } from "@/l10n/strings";
import { UserIcon } from "@/components/icons";

const f = strings.flow;

// "Band qilish uchun kiring": mashina tanlovi saqlanadi, kirgach band qilish ekraniga qaytadi
export default function LoginGateScreen() {
  const router = useRouter();
  const { session } = useSession();
  const { entryId, routeId } = useLocalSearchParams<{
    entryId: string;
    routeId?: string;
  }>();
  const route = useRouteInfo(routeId);
  const { queue, item } = useQueueEntry(routeId, entryId);

  if (!routeId) return <Redirect href="/passenger" />;

  const bookTarget = `/passenger/book/${entryId}?routeId=${routeId}`;
  const carTarget = `/passenger/car/${entryId}?routeId=${routeId}`;
  const toQueue = () => router.replace(`/passenger/queue/${routeId}` as Href);

  // Allaqachon kirgan bo'lsa, to'g'ridan-to'g'ri band qilish ekraniga
  if (session) return <Redirect href={bookTarget as Href} />;

  return (
    <FlowScreen
      title={f.bookTitle}
      onBack={() => (router.canGoBack() ? router.back() : toQueue())}
      footer={
        <>
          <Button
            variant="primary"
            size="large"
            fullWidth
            onPress={() =>
              router.push({
                pathname: "/login",
                params: { redirectTo: bookTarget },
              })
            }
          >
            {f.gateLogin}
          </Button>
          <Button
            variant="text"
            size="large"
            fullWidth
            onPress={() => router.replace(carTarget as Href)}
          >
            {f.gateBack}
          </Button>
        </>
      }
    >
      <ScreenIntro
        kicker={f.gateKicker}
        title={f.gateTitle}
        description={f.gateText}
      />

      {item ? (
        <VehicleHero
          origin={route.data?.stations?.cities?.name_uz}
          destination={route.data?.destination_name ?? ""}
          position={item.queue_position}
          model={item.vehicle.model}
          plate={item.vehicle.plate_number}
          color={item.vehicle.color}
        />
      ) : (
        <EntryState
          status={missingStatus(queue)}
          errorText={queryErrorText(queue.error)}
          onRetry={() => void queue.refetch()}
          onToQueue={toQueue}
        />
      )}

      <InfoCard
        icon={<UserIcon size={20} color={colors.primary} />}
        title={f.gateNoteTitle}
        description={f.gateNoteText}
      />
    </FlowScreen>
  );
}
