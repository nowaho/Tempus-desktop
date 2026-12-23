import { z } from "zod";
import type {
  ActivityListQuery,
  CreateActivityDto,
  CreateSessionDto,
  SessionListQuery,
  UpdateActivityDto,
  UpdateSessionDto,
} from "shared/types";
import type {
  PluginCapability,
  PluginManifest,
} from "shared/plugins/types";
import {
  createActivity,
  deleteActivity,
  getAllActivities,
  getActivityById,
  updateActivity,
} from "#/entities/activity/model/repository";
import {
  createSession,
  deleteSession,
  getAllSessions,
  getSessionById,
  updateSession,
} from "#/entities/session/model/repository";
import { getPluginSettingValue } from "./manager";
import { getHoursToday } from "./stats";

const idSchema = z.string().min(1);

const sortRuleSchema = z.object({
  field: z.string(),
  direction: z.enum(["asc", "desc"]),
});

const rangeSchema = z.object({
  from: z.number().optional(),
  to: z.number().optional(),
});

const queryMetaSchema = z.object({
  page: z.number().optional(),
  perPage: z.number().optional(),
  sort: z.array(sortRuleSchema).optional(),
  range: rangeSchema.optional(),
});

const sessionListQuerySchema = z
  .object({ meta: queryMetaSchema.optional() })
  .optional();

const activityListQuerySchema = z
  .object({
    search: z.string().optional(),
    meta: queryMetaSchema.optional(),
  })
  .optional();

const sessionPauseDtoSchema = z.object({
  startedAt: z.number(),
  endedAt: z.number().nullable().optional(),
});

const createSessionDtoSchema = z.object({
  id: z.string().min(1).optional(),
  activityId: z.string().min(1).nullable(),
  title: z.string(),
  description: z.string().optional(),
  startedAt: z.number(),
  endedAt: z.number().nullable().optional(),
  pauses: z.array(sessionPauseDtoSchema).optional(),
});

const updateSessionDtoSchema = z.object({
  activityId: z.string().min(1).nullable().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  startedAt: z.number().optional(),
  endedAt: z.number().nullable().optional(),
  pauseAction: z.enum(["start", "stop"]).optional(),
});

const createActivityDtoSchema = z.object({
  id: z.string().min(1).optional(),
  name: z.string().min(1),
  icon: z.string().min(1),
  color: z.string().optional(),
  description: z.string().optional(),
  plannedMinutes: z.number().optional(),
  createdAt: z.string().optional(),
});

const updateActivityDtoSchema = z.object({
  name: z.string().min(1).optional(),
  icon: z.string().min(1).optional(),
  color: z.string().optional(),
  description: z.string().optional(),
  plannedMinutes: z.number().optional(),
});

export function assertCapability(
  manifest: PluginManifest,
  capability: PluginCapability,
): void {
  if (!manifest.capabilities.includes(capability)) {
    throw new Error(
      `Plugin "${manifest.id}" requires capability "${capability}"`,
    );
  }
}

function asParams(params: unknown): Record<string, unknown> {
  if (params === null || typeof params !== "object" || Array.isArray(params)) {
    throw new Error("RPC params must be an object");
  }
  return params as Record<string, unknown>;
}

/**
 * Execute permission-checked plugin API calls that only need the manifest
 * and main-process repositories. Subscription methods live in the host.
 */
export function callPluginApi(
  manifest: PluginManifest,
  method: string,
  params: unknown,
): unknown | Promise<unknown> {
  const input = asParams(params ?? {});

  switch (method) {
    case "settings.get": {
      const key = idSchema.parse(input.key);
      return getPluginSettingValue(manifest.id, key);
    }

    case "stats.hoursToday": {
      assertCapability(manifest, "sessions:read");
      return getHoursToday();
    }

    case "sessions.list": {
      assertCapability(manifest, "sessions:read");
      const query = sessionListQuerySchema.parse(
        input.query,
      ) as SessionListQuery | undefined;
      return getAllSessions(query);
    }

    case "sessions.get": {
      assertCapability(manifest, "sessions:read");
      return getSessionById(idSchema.parse(input.id));
    }

    case "sessions.create": {
      assertCapability(manifest, "sessions:write");
      const dto = createSessionDtoSchema.parse(
        input.dto,
      ) as CreateSessionDto;
      return createSession(dto);
    }

    case "sessions.update": {
      assertCapability(manifest, "sessions:write");
      const id = idSchema.parse(input.id);
      const dto = updateSessionDtoSchema.parse(
        input.dto,
      ) as UpdateSessionDto;
      return updateSession(id, dto);
    }

    case "sessions.delete": {
      assertCapability(manifest, "sessions:write");
      return deleteSession(idSchema.parse(input.id));
    }

    case "pauses.start": {
      assertCapability(manifest, "pauses:write");
      return updateSession(idSchema.parse(input.sessionId), {
        pauseAction: "start",
      });
    }

    case "pauses.stop": {
      assertCapability(manifest, "pauses:write");
      return updateSession(idSchema.parse(input.sessionId), {
        pauseAction: "stop",
      });
    }

    case "activities.list": {
      assertCapability(manifest, "activities:read");
      const query = activityListQuerySchema.parse(
        input.query,
      ) as ActivityListQuery | undefined;
      return getAllActivities(query);
    }

    case "activities.get": {
      assertCapability(manifest, "activities:read");
      return getActivityById(idSchema.parse(input.id));
    }

    case "activities.create": {
      assertCapability(manifest, "activities:write");
      const dto = createActivityDtoSchema.parse(
        input.dto,
      ) as CreateActivityDto;
      return createActivity(dto);
    }

    case "activities.update": {
      assertCapability(manifest, "activities:write");
      const id = idSchema.parse(input.id);
      const dto = updateActivityDtoSchema.parse(
        input.dto,
      ) as UpdateActivityDto;
      return updateActivity(id, dto);
    }

    case "activities.delete": {
      assertCapability(manifest, "activities:write");
      return deleteActivity(idSchema.parse(input.id));
    }

    default:
      throw new Error(`Unknown plugin method "${method}"`);
  }
}
