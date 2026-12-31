import { useMemo } from "react";
import { useSessions } from "@/entities/Session";
import { useStatisticsContext, filterActivities } from "@/entities/Statistic";
import { getPreviousPeriodRange, type PeriodRange } from "@/entities/Statistic";
import { parseSessionsCreated } from "./parseSessionsCreated";
import type { SessionsCreatedStatisticResult } from "./types";

export interface UseSessionsCreatedResult extends SessionsCreatedStatisticResult {
  compare: boolean;
  isLoading: boolean;
  error: Error | null;
}

export function useSessionsCreated(
  range: PeriodRange,
): UseSessionsCreatedResult {
  const previousRange = useMemo(() => getPreviousPeriodRange(range), [range]);

  const {
    sessions,
    activityIds,
    compare,
    isLoading: isCurrentLoading,
    error: currentError,
  } = useStatisticsContext();
  const {
    data: previousSessionsData,
    isLoading: isPreviousLoading,
    error: previousError,
  } = useSessions({
    meta: { range: { from: previousRange.from, to: previousRange.to } },
  });

  const statistic = useMemo(
    () =>
      parseSessionsCreated(
        sessions,
        compare
          ? filterActivities(previousSessionsData?.items ?? [], activityIds)
          : [],
        range,
      ),
    [sessions, previousSessionsData, range, activityIds, compare],
  );

  return {
    ...statistic,
    compare,
    isLoading: isCurrentLoading || (compare && isPreviousLoading),
    error: currentError ?? (compare ? previousError : null),
  };
}
