import { useMemo, useState } from "react";
import { Layers, ListChecks, RotateCcw } from "lucide-react";
import type { Session } from "@/entities/Session";
import {
  getSessionFocusIntervals,
  getFocusIntervalsMs,
  unassignedId,
  type PeriodRange,
  type Selection,
} from "@/entities/Statistic";
import { DatePeriodPicker } from "@/features/statistic/datePeriodPicker";
import { Button } from "@/shared/ui";
import { SelectionPicker, type Option } from "./SelectionPicker";

interface Props {
  filters: {
    range: PeriodRange;
    activityIds: Selection;
    sessionIds: Selection;
  };
  periodSessions: Session[];
  activitySessions: Session[];
  count: number;
  disabled: boolean;
  changeRange: (range: PeriodRange) => void;
  changeActivities: (ids: Selection) => void;
  changeSessions: (ids: Selection) => void;
  reset: () => PeriodRange;
}
const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const time = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
});

function activityOptions(sessions: Session[]) {
  const groups = new Map<string, Option>();
  for (const { activity } of sessions) {
    const id = activity?.id ?? unassignedId;
    const item = groups.get(id) ?? {
      id,
      label: activity?.name ?? "No activity",
      color: activity?.color,
      value: "0",
    };
    item.value = String(Number(item.value) + 1);
    groups.set(id, item);
  }
  return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
}
function sessionOptions(sessions: Session[], range: PeriodRange) {
  return sessions.map((s) => {
    const activity = s.activity?.name ?? "No activity";
    const minutes = Math.floor(
      getFocusIntervalsMs(getSessionFocusIntervals(s, range)) / 60000,
    );
    return {
      id: s.id,
      label: s.title.trim() || activity,
      color: s.activity?.color,
      group: date.format(s.startedAt),
      detail:
        time.format(s.startedAt) + (s.title.trim() ? " · " + activity : ""),
      value:
        minutes >= 60
          ? Math.floor(minutes / 60) + "h " + (minutes % 60) + "m"
          : minutes + "m",
    };
  });
}
export function StatisticsFilters({
  filters,
  periodSessions,
  activitySessions,
  count,
  disabled,
  changeRange,
  changeActivities,
  changeSessions,
  reset,
}: Props) {
  const { range, activityIds, sessionIds } = filters;
  const activities = useMemo(
    () => activityOptions(periodSessions),
    [periodSessions],
  );
  const sessions = useMemo(
    () => sessionOptions(activitySessions, range),
    [activitySessions, range],
  );

  const [tab, setTab] = useState<"Activities" | "Sessions">("Activities");
  const filtered = activityIds !== null || sessionIds !== null;
  return (
    <div className="sticky top-0 z-10 flex justify-center">
      <DatePeriodPicker
        range={range}
        onChange={changeRange}
        className="shadow-[var(--shadow-sticky)]"
        summary={
          filtered && !disabled
            ? count + " / " + periodSessions.length
            : undefined
        }
        footer={(close, resetCalendar) => (
          <div className="sticky bottom-0 flex items-center gap-3 border-t border-border bg-popover px-3 py-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-20 gap-1.5 rounded-lg px-2 py-1 text-sm font-medium"
              onClick={() => {
                resetCalendar(reset());
                setTab("Activities");
              }}
            >
              <RotateCcw className="size-4" />
              Reset
            </Button>
            <span
              role="status"
              className="ml-auto text-xs text-muted-foreground"
            >
              {!disabled &&
                count + " of " + periodSessions.length + " sessions selected"}
            </span>
            <Button
              variant="default"
              size="sm"
              className="h-8 w-20 rounded-lg px-3 py-1 text-sm font-medium"
              onClick={close}
            >
              Done
            </Button>
          </div>
        )}
      >
        <section className="flex h-80 flex-col gap-3 border-t border-border p-3 lg:h-auto lg:w-80 lg:border-t-0 lg:border-l">
          <div className="flex rounded-xl bg-surface p-1">
            {(["Activities", "Sessions"] as const).map((name) => {
              const Icon = name === "Activities" ? Layers : ListChecks;
              const ids = name === "Activities" ? activityIds : sessionIds;
              return (
                <Button
                  key={name}
                  variant="ghost"
                  size="sm"
                  aria-pressed={tab === name}
                  className="flex-1 gap-1.5 rounded-lg px-2 font-normal aria-pressed:bg-accent aria-pressed:text-accent-foreground"
                  onClick={() => setTab(name)}
                >
                  <Icon className="size-4" />
                  {name}
                  {ids !== null && (
                    <span className="text-xs">{ids.length}</span>
                  )}
                </Button>
              );
            })}
          </div>
          <div className="relative min-h-0 flex-1">
            <div className="absolute inset-0 flex flex-col">
              <SelectionPicker
                key={tab}
                label={tab}
                selection={tab === "Activities" ? activityIds : sessionIds}
                options={tab === "Activities" ? activities : sessions}
                onApply={
                  tab === "Activities" ? changeActivities : changeSessions
                }
                disabled={disabled}
              />
            </div>
          </div>
        </section>
      </DatePeriodPicker>
    </div>
  );
}
