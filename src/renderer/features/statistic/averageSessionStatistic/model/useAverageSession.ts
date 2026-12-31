import { useMemo } from "react";
import { useStatisticsContext } from "@/entities/Statistic";
import type { PeriodRange } from "@/entities/Statistic";
import { parseAverageSession } from "./parseAverageSession";
import type { AverageSessionResult } from "./types";

export interface UseAverageSessionResult extends AverageSessionResult {
  isLoading: boolean;
  error: Error | null;
}

export function useAverageSession(range: PeriodRange): UseAverageSessionResult {
  const { sessions, isLoading, error } = useStatisticsContext();

  const statistic = useMemo(
    () => parseAverageSession(sessions, range),
    [sessions, range],
  );

  return {
    ...statistic,
    isLoading,
    error,
  };
}
