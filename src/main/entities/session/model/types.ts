export interface SessionJoinedRow {
  id: string;
  activity_id: string | null;
  title: string;
  description: string | null;
  started_at: number;
  ended_at: number | null;
  focus_ms: number;
  act_id: string | null;
  act_name: string | null;
  act_icon: string | null;
  act_color: string | null;
  act_description: string | null;
  act_planned_minutes: number | null;
  act_total_minutes: number | null;
  act_created_at: string | null;
}

export interface SessionPauseRow {
  id: string;
  session_id: string;
  started_at: number;
  ended_at: number | null;
}

export interface OpenPauseRow {
  id: string;
  started_at: number;
}

export interface SqlFilter {
  where: string;
  params: Record<string, number>;
}
