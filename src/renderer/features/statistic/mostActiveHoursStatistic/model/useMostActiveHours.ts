import { useMemo } from "react";
import { useStatisticsContext } from "@/entities/Statistic";
import type { PeriodRange } from "@/entities/Statistic";
import { parseMostActiveHours } from "./parseMostActiveHours";
import type { MostActiveHoursResult } from "./types";

export interface UseMostActiveHoursResult extends MostActiveHoursResult {
  isLoading: boolean;
  error: Error | null;
}

export function useMostActiveHours(
  range: PeriodRange,
): UseMostActiveHoursResult {
  const { sessions, isLoading, error } = useStatisticsContext();

  const statistic = useMemo(
    () => parseMostActiveHours(sessions, range),
    [sessions, range],
  );

  return {
    ...statistic,
    isLoading,
    error,
  };
}
