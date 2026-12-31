import { useMemo } from "react";
import { useStatisticsContext } from "@/entities/Statistic";
import type { PeriodRange } from "@/entities/Statistic";
import { parseFocusIndex } from "./parseFocusIndex";
import type { FocusIndexResult } from "./types";

export interface UseFocusIndexResult extends FocusIndexResult {
  isLoading: boolean;
  error: Error | null;
}

export function useFocusIndex(range: PeriodRange): UseFocusIndexResult {
  const { sessions, isLoading, error } = useStatisticsContext();

  const statistic = useMemo(
    () => parseFocusIndex(sessions, range),
    [sessions, range],
  );

  return {
    ...statistic,
    isLoading,
    error,
  };
}
