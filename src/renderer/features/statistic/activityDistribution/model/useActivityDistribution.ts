import { useMemo } from "react";
import { useActivities } from "@/entities/Activity";
import { useStatisticsContext } from "@/entities/Statistic";
import type { PeriodRange } from "@/entities/Statistic";
import { parseActivityDistribution } from "./parseActivityDistribution";
import type { ActivityAndTime } from "./types";

export interface UseActivityDistributionResult {
  items: ActivityAndTime[];
  /** Total activity time in minutes. */
  totalTimeActivity: number;
  isLoading: boolean;
  error: Error | null;
}

export function useActivityDistribution(
  range: PeriodRange,
): UseActivityDistributionResult {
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
    () =>
      parseActivityDistribution(sessions, activitiesData?.items ?? [], range),
    [activitiesData, sessions, range],
  );

  const totalTimeActivity = useMemo(
    () => items.reduce((sum, item) => sum + item.time, 0),
    [items],
  );

  return {
    items,
    totalTimeActivity,
    isLoading: isActivitiesLoading || isSessionsLoading,
    error: activitiesError ?? sessionsError ?? null,
  };
}
