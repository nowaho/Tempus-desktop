import { useMemo, useState } from "react";
import { useSessions, type Session } from "@/entities/Session";
import {
  filterActivities,
  filterSessions,
  type PeriodRange,
  type Selection,
} from "@/entities/Statistic";
import { getDefaultPeriodRange } from "./getDefaultPeriodRange";

interface Filters {
  range: PeriodRange;
  activityIds: Selection;
  sessionIds: Selection;
}
function defaults(): Filters {
  return {
    range: getDefaultPeriodRange(),
    activityIds: null,
    sessionIds: null,
  };
}
const empty: Session[] = [];
export function useStatisticsData() {
  const [filters, setFilters] = useState(defaults);
  const { range, activityIds, sessionIds } = filters;
  const { data, isLoading, error } = useSessions({ meta: { range } });
  const periodSessions = data?.items ?? empty;
  const activitySessions = useMemo(
    () => filterActivities(periodSessions, activityIds),
    [periodSessions, activityIds],
  );
  const sessions = useMemo(
    () => filterSessions(activitySessions, sessionIds),
    [activitySessions, sessionIds],
  );
  return {
    filters,
    periodSessions,
    activitySessions,
    context: {
      sessions,
      activityIds,
      compare: sessionIds === null,
      isLoading,
      error,
    },
    reset: () => {
      const next = defaults();
      setFilters(next);
      return next.range;
    },
    changeRange: (next: PeriodRange) => {
      if (next.from !== range.from || next.to !== range.to)
        setFilters({ ...filters, range: next, sessionIds: null });
    },
    changeActivities: (ids: Selection) =>
      setFilters({ ...filters, activityIds: ids, sessionIds: null }),
    changeSessions: (ids: Selection) =>
      setFilters({ ...filters, sessionIds: ids }),
  };
}
