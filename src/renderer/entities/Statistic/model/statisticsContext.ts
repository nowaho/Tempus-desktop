import { createContext, useContext } from "react";
import type { Session } from "@/entities/Session";
import type { Selection } from "./filterSessions";

interface StatisticsData {
  sessions: Session[];
  activityIds: Selection;
  compare: boolean;
  isLoading: boolean;
  error: Error | null;
}

export const StatisticsContext = createContext<StatisticsData | null>(null);
export function useStatisticsContext() {
  const data = useContext(StatisticsContext);
  if (!data) throw new Error("Missing StatisticsContext provider");
  return data;
}
