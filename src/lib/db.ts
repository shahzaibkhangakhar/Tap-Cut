import "server-only";
import { mkdirSync } from "node:fs";
import { createClient, type Client, type InStatement } from "@libsql/client";

const store = globalThis as unknown as { tapcutDb?: Promise<Client> };

async function open() {
  let url = process.env.DATABASE_URL;
  if (!url) {
    mkdirSync("data", { recursive: true });
    url = "file:data/tapandcut.db";
  }
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        token TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL CHECK (status IN ('booked','done','no_show','cancelled','blocked')),
        service_id TEXT NOT NULL,
        stylist_id TEXT NOT NULL,
        date TEXT NOT NULL,
        start_min INTEGER NOT NULL,
        end_min INTEGER NOT NULL CHECK (end_min > start_min),
        price INTEGER NOT NULL DEFAULT 0,
        name TEXT NOT NULL,
        email TEXT NOT NULL DEFAULT '',
        phone TEXT NOT NULL DEFAULT '',
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
      `CREATE INDEX IF NOT EXISTS bookings_day ON bookings (date, stylist_id)`,
      `CREATE INDEX IF NOT EXISTS bookings_email ON bookings (email, date)`,
    ],
    "write",
  );
  return client;
}

export async function run(statement: InStatement) {
  store.tapcutDb ??= open().catch((error) => {
    store.tapcutDb = undefined;
    throw error;
  });
  const client = await store.tapcutDb;
  // Two writers can briefly collide on a local file. Wait and try again.
  for (let attempt = 0; ; attempt++) {
    try {
      return await client.execute(statement);
    } catch (error) {
      const busy = String((error as { code?: string }).code).startsWith("SQLITE_BUSY");
      if (!busy || attempt >= 6) throw error;
      await new Promise((r) => setTimeout(r, 20 * 2 ** attempt + Math.random() * 20));
    }
  }
}
