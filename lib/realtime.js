/**
 * Lightweight in-process realtime hub.
 *
 * Order and reservation changes are pushed to connected browsers over
 * Server-Sent Events. This is intentionally dependency-free and works within a
 * single Node instance — see README for the multi-instance note.
 */
const hub = (globalThis.__saffronRealtimeHub ||= {
  clients: new Set(),
  nextId: 0,
});

export function addRealtimeClient({ userId, role, send }) {
  const client = {
    id: ++hub.nextId,
    userId: String(userId),
    role,
    send,
  };
  hub.clients.add(client);
  return () => hub.clients.delete(client);
}

export function realtimeClientCount() {
  return hub.clients.size;
}

function matches(client, channel) {
  if (channel === "global") return true;
  if (channel === `user:${client.userId}`) return true;
  if (channel === `role:${client.role}`) return true;
  if (channel === "ops" && (client.role === "admin" || client.role === "staff")) return true;
  return false;
}

export function broadcast(channel, event, data) {
  const payload = { event, data, at: new Date().toISOString() };
  for (const client of hub.clients) {
    if (!matches(client, channel)) continue;
    try {
      client.send(payload);
    } catch {
      hub.clients.delete(client);
    }
  }
}
