import "react-router-dom";

export const ROUTES = {
  OVERVIEW: "/",
  SESSIONS: "/sessions",
  SESSION: "/sessions/:sessionId",
  STATISTICS: "/statistics",
  ACTIVITIES: "/activities",
  SETTINGS: "/settings",
  PLUGIN_PAGE: "/plugins/:pluginId/:pageId",
} as const;

export function pluginPagePath(pluginId: string, pageId: string): string {
  return `/plugins/${encodeURIComponent(pluginId)}/${encodeURIComponent(pageId)}`;
}

export type Route = (typeof ROUTES)[keyof typeof ROUTES];

export type PathParams = {
  [ROUTES.SESSION]: {
    sessionId: string
  }
}

declare module "react-router-dom" {
  interface Register {
    Params: PathParams
  }
}
