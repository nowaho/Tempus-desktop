export interface AppCommand<TArgs = unknown, TResult = unknown> {
  id: string;
  title?: string;
  /** Feature or plugin that owns the command. */
  owner?: string;
  execute: (args: TArgs) => TResult | Promise<TResult>;
}

export interface AppCommandInfo {
  id: string;
  title?: string;
  owner?: string;
}

type AnyCommand = AppCommand<never, unknown>;

const commands = new Map<string, AnyCommand>();

/** Register a command. Throws when the id is already taken. */
export function registerCommand<TArgs, TResult>(
  command: AppCommand<TArgs, TResult>,
): () => void {
  if (commands.has(command.id)) {
    throw new Error(`Command "${command.id}" is already registered`);
  }

  commands.set(command.id, command as AnyCommand);

  return () => {
    if (commands.get(command.id) === (command as AnyCommand)) {
      commands.delete(command.id);
    }
  };
}

/** Register multiple commands and return a single unregister function. */
export function registerCommands(
  definitions: readonly AppCommand<never, unknown>[],
): () => void {
  const unsubscribers: (() => void)[] = [];
  try {
    for (const definition of definitions) {
      unsubscribers.push(registerCommand(definition));
    }
  } catch (error) {
    for (const unsubscribe of unsubscribers) unsubscribe();
    throw error;
  }

  return () => {
    for (const unsubscribe of unsubscribers) unsubscribe();
  };
}

export function unregisterCommand(id: string): boolean {
  return commands.delete(id);
}

/** Remove all commands belonging to a feature or plugin. */
export function unregisterOwnerCommands(owner: string): void {
  for (const [id, command] of commands) {
    if (command.owner === owner) commands.delete(id);
  }
}

export function listCommands(): AppCommandInfo[] {
  return [...commands.values()].map(({ id, title, owner }) => ({
    id,
    ...(title !== undefined ? { title } : {}),
    ...(owner !== undefined ? { owner } : {}),
  }));
}

export async function executeCommand<TResult = unknown>(
  id: string,
  args?: unknown,
): Promise<TResult> {
  const command = commands.get(id);
  if (!command) throw new Error(`Command "${id}" is not registered`);
  return (await command.execute(args as never)) as TResult;
}
