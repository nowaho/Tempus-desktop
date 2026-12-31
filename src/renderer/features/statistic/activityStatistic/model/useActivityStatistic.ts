import { useMemo } from "react";
import { useActivities } from "@/entities/Activity";
import { useStatisticsContext } from "@/entities/Statistic";
import type { PeriodRange } from "@/entities/Statistic";
import { parseActivityStatistic } from "./parseActivityStatistic";
import type { ActivityStatisticItem } from "./types";

export interface UseActivityStatisticResult {
  items: ActivityStatisticItem[];
  isLoading: boolean;
  error: Error | null;
}

export function useActivityStatistic(
  range: PeriodRange,
): UseActivityStatisticResult {
  const {
    data: activitiesData,
    isLoading: isActivitiesLoading,
    error: activitiesError,
  } = useActivities();
  const {
    sessions,
    isLoading: isSessionsLoading,
    error: sessionsError,
  } = useStatisticsContext();

  const items = useMemo(
    () => parseActivityStatistic(sessions, activitiesData?.items ?? [], range),
    [activitiesData, sessions, range],
  );

  return {
    items,
    isLoading: isActivitiesLoading || isSessionsLoading,
    error: activitiesError ?? sessionsError ?? null,
  };
}
