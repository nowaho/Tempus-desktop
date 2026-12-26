export type PluginRuntimeStatus =
  | "starting"
  | "active"
  | "stopping"
  | "crashed";

export interface RuntimePluginState {
  status: PluginRuntimeStatus;
  error?: string;
}

const runtimeStates = new Map<string, RuntimePluginState>();

export function getRuntimeState(
  pluginId: string,
): RuntimePluginState | undefined {
  return runtimeStates.get(pluginId);
}

export function setRuntimeState(
  pluginId: string,
  state: RuntimePluginState,
): void {
  runtimeStates.set(pluginId, state);
}

export function clearRuntimeStates(): void {
  runtimeStates.clear();
}

export function clearPluginRuntimeStatus(pluginId: string): void {
  runtimeStates.delete(pluginId);
}

export function pruneRuntimeStates(keepIds: ReadonlySet<string>): void {
  for (const pluginId of [...runtimeStates.keys()]) {
    if (!keepIds.has(pluginId)) runtimeStates.delete(pluginId);
  }
}
