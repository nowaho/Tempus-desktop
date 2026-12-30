import type { Socket } from "node:net";

export function getMcpChannelPath(): string {
  const { USER, USERNAME, TMPDIR } = process.env;
  // Windows terminals may set USER differently from the desktop process.
  const user =
    (process.platform === "win32" ? USERNAME || USER : USER || USERNAME) ||
    "user";
  if (process.platform === "win32") return `\\\\.\\pipe\\tempus-mcp-${user}`;
  return `${TMPDIR || "/tmp"}/tempus-mcp-${user}.sock`;
}

// A socket chunk can contain several lines or just part of a UTF-8 character.
export function readLines(socket: Socket, receive: (line: string) => void) {
  let pending = "";
  socket.setEncoding("utf8");
  socket.on("data", (chunk: string) => {
    const lines = (pending + chunk).split("\n");
    pending = lines.pop() ?? "";
    for (const line of lines) {
      if (line.trim()) receive(line);
    }
  });
}
