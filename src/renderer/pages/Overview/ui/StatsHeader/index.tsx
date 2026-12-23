import { useTodayStatistic } from "@/entities/Statistic";
import { useCurrentSession } from "@/entities/Session";
import { StatsCard, type StatsCardProps } from "./StatsCard";

function formatFocusDuration(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
}

export function StatsHeader() {
  const { focusMs, isLoading, error } = useTodayStatistic();
  const currentSession = useCurrentSession();

  const isRunning = currentSession !== null && currentSession.endedAt === null;
  const focusNow = isRunning
    ? (currentSession.activity?.name ?? "No activity")
    : "No focus now";

  const timeToday = error
    ? "—"
    : isLoading
      ? "…"
      : formatFocusDuration(focusMs);

  const cards: StatsCardProps[] = [
    {
      icon: "CurrentTime",
      title: "Time today",
      contain: timeToday,
    },
    {
      icon: "fire",
      title: "Streak",
      contain: "4",
    },
    {
      title: "Focus now",
      contain: focusNow,
    },
  ];

  return (
    <ul className="grid w-full grid-cols-1 lg:grid-cols-3 gap-6">
      {cards.map((item, index) => (
        <li key={index} className="min-w-0">
          <StatsCard
            icon={item.icon}
            title={item.title}
            contain={item.contain}
            className="rounded-[24px] border border-border bg-surface p-5 sm:p-6"
          />
        </li>
      ))}
    </ul>
  );
}
