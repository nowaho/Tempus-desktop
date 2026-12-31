import { useMemo } from "react";
import { useStatisticsContext } from "@/entities/Statistic";
import type { PeriodRange } from "@/entities/Statistic";
import { parseSessionsActiveChart } from "./parseSessionsActiveChart";
import type { SessionsActiveChartItem } from "./types";

export interface UseSessionsActiveChartResult {
  items: SessionsActiveChartItem[];
  /** Total paused time of the sessions inside the period, in minutes. */
  totalPauseMinutes: number;
  isLoading: boolean;
  error: Error | null;
}

export function useSessionsActiveChart(
  range: PeriodRange,
): UseSessionsActiveChartResult {
  const { sessions, isLoading, error } = useStatisticsContext();

  const items = useMemo(
    () => parseSessionsActiveChart(sessions, range),
    [sessions, range],
  );

  const totalPauseMinutes = useMemo(
    () => items.reduce((sum, item) => sum + item.pauseMinutes, 0),
    [items],
  );

  return { items, totalPauseMinutes, isLoading, error };
}
