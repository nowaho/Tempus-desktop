export {
  initializePluginManager,
  reloadPlugins,
  restartPlugin,
  setPluginEnabled,
  shutdownPlugins,
} from "./model/lifecycle";
export { registerPluginIpcHandlers } from "./ipc/plugins";
