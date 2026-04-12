import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_PATH = path.resolve(__dirname, "../../data/stream-bot.sqlite");

function ensureDirectory(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function nowIso() {
  return new Date().toISOString();
}

function isLockedError(error) {
  return (
    error &&
    (error.errcode === 5 || String(error.message || error).toLowerCase().includes("database is locked"))
  );
}

function sleepSync(ms) {
  const buffer = new SharedArrayBuffer(4);
  const view = new Int32Array(buffer);
  Atomics.wait(view, 0, 0, ms);
}

export class StreamBotStateStore {
  constructor(dbPath = process.env.STREAM_BOT_DB_PATH || DEFAULT_DB_PATH) {
    ensureDirectory(dbPath);
    this.dbPath = dbPath;
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS stream_bot_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_type TEXT NOT NULL,
        source TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS stream_bot_snapshots (
        snapshot_key TEXT PRIMARY KEY,
        payload_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS stream_bot_commands (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        command_type TEXT NOT NULL,
        payload_json TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL,
        claimed_at TEXT,
        completed_at TEXT,
        result_json TEXT
      );
    `);

    this.insertEventStatement = this.db.prepare(`
      INSERT INTO stream_bot_events (event_type, source, payload_json, created_at)
      VALUES (?, ?, ?, ?)
    `);

    this.upsertSnapshotStatement = this.db.prepare(`
      INSERT INTO stream_bot_snapshots (snapshot_key, payload_json, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(snapshot_key) DO UPDATE SET
        payload_json = excluded.payload_json,
        updated_at = excluded.updated_at
    `);

    this.selectSnapshotStatement = this.db.prepare(`
      SELECT payload_json, updated_at
      FROM stream_bot_snapshots
      WHERE snapshot_key = ?
    `);

    this.selectRecentEventsStatement = this.db.prepare(`
      SELECT id, event_type, source, payload_json, created_at
      FROM stream_bot_events
      ORDER BY id DESC
      LIMIT ?
    `);

    this.insertCommandStatement = this.db.prepare(`
      INSERT INTO stream_bot_commands (command_type, payload_json, status, created_at)
      VALUES (?, ?, 'pending', ?)
    `);

    this.selectPendingCommandsStatement = this.db.prepare(`
      SELECT id, command_type, payload_json, created_at
      FROM stream_bot_commands
      WHERE status = 'pending'
      ORDER BY id ASC
      LIMIT ?
    `);

    this.markCommandClaimedStatement = this.db.prepare(`
      UPDATE stream_bot_commands
      SET status = 'claimed', claimed_at = ?
      WHERE id = ? AND status = 'pending'
    `);

    this.markCommandCompletedStatement = this.db.prepare(`
      UPDATE stream_bot_commands
      SET status = ?, completed_at = ?, result_json = ?
      WHERE id = ?
    `);

    this.selectRecentCommandsStatement = this.db.prepare(`
      SELECT id, command_type, payload_json, status, created_at, claimed_at, completed_at, result_json
      FROM stream_bot_commands
      ORDER BY id DESC
      LIMIT ?
    `);

    this.selectCommandStatsStatement = this.db.prepare(`
      SELECT
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
        SUM(CASE WHEN status = 'claimed' THEN 1 ELSE 0 END) AS claimed_count,
        SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done_count,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed_count,
        MIN(CASE WHEN status = 'pending' THEN created_at END) AS oldest_pending_at,
        MIN(CASE WHEN status = 'claimed' THEN claimed_at END) AS oldest_claimed_at
      FROM stream_bot_commands
    `);

    this.selectStaleClaimedCommandsStatement = this.db.prepare(`
      SELECT id, command_type, payload_json, created_at, claimed_at
      FROM stream_bot_commands
      WHERE status = 'claimed' AND claimed_at <= ?
      ORDER BY id ASC
    `);

    this.requeueCommandStatement = this.db.prepare(`
      UPDATE stream_bot_commands
      SET status = 'pending', claimed_at = NULL, completed_at = NULL, result_json = NULL
      WHERE id = ? AND status = 'claimed'
    `);
  }

  runWrite(task, attempts = 25, delayMs = 40) {
    let lastError = null;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      try {
        return task();
      } catch (error) {
        if (!isLockedError(error) || attempt === attempts - 1) {
          throw error;
        }
        lastError = error;
        sleepSync(delayMs);
      }
    }

    throw lastError;
  }

  appendEvent(eventType, payload = {}, source = "runtime") {
    const createdAt = nowIso();
    this.runWrite(() => this.insertEventStatement.run(eventType, source, JSON.stringify(payload), createdAt));
    return { createdAt };
  }

  setSnapshot(key, payload) {
    const updatedAt = nowIso();
    this.runWrite(() => this.upsertSnapshotStatement.run(key, JSON.stringify(payload), updatedAt));
    return { updatedAt };
  }

  getSnapshot(key, fallback = null) {
    const row = this.selectSnapshotStatement.get(key);
    if (!row) {
      return fallback;
    }

    return {
      ...JSON.parse(row.payload_json),
      updatedAt: row.updated_at,
    };
  }

  listRecentEvents(limit = 80) {
    return this.selectRecentEventsStatement
      .all(Math.max(1, Math.min(500, Number(limit) || 80)))
      .map((row) => ({
        id: row.id,
        type: row.event_type,
        source: row.source,
        createdAt: row.created_at,
        payload: JSON.parse(row.payload_json),
      }));
  }

  enqueueCommand(commandType, payload = {}) {
    const createdAt = nowIso();
    const result = this.runWrite(() =>
      this.insertCommandStatement.run(commandType, JSON.stringify(payload), createdAt),
    );
    return {
      id: Number(result.lastInsertRowid),
      type: commandType,
      payload,
      createdAt,
    };
  }

  claimPendingCommands(limit = 10) {
    const claimedAt = nowIso();
    const rows = this.selectPendingCommandsStatement.all(Math.max(1, Math.min(50, Number(limit) || 10)));
    const commands = [];

    for (const row of rows) {
      const result = this.runWrite(() => this.markCommandClaimedStatement.run(claimedAt, row.id));
      if (!result.changes) {
        continue;
      }

      commands.push({
        id: row.id,
        type: row.command_type,
        payload: JSON.parse(row.payload_json),
        createdAt: row.created_at,
        claimedAt,
      });
    }

    return commands;
  }

  completeCommand(id, status = "done", result = {}) {
    this.runWrite(() => this.markCommandCompletedStatement.run(status, nowIso(), JSON.stringify(result), id));
  }

  listRecentCommands(limit = 20) {
    return this.selectRecentCommandsStatement
      .all(Math.max(1, Math.min(100, Number(limit) || 20)))
      .map((row) => ({
        id: row.id,
        type: row.command_type,
        status: row.status,
        createdAt: row.created_at,
        claimedAt: row.claimed_at,
        completedAt: row.completed_at,
        payload: JSON.parse(row.payload_json),
        result: row.result_json ? JSON.parse(row.result_json) : null,
      }));
  }

  getCommandStats(staleAfterMs = 45_000) {
    const row = this.selectCommandStatsStatement.get();
    const now = Date.now();
    const oldestPendingAt = row?.oldest_pending_at || null;
    const oldestClaimedAt = row?.oldest_claimed_at || null;
    const staleCutoffIso = new Date(now - Math.max(1_000, Number(staleAfterMs) || 45_000)).toISOString();
    const staleClaimedCount = this.selectStaleClaimedCommandsStatement.all(staleCutoffIso).length;

    return {
      pendingCount: Number(row?.pending_count || 0),
      claimedCount: Number(row?.claimed_count || 0),
      doneCount: Number(row?.done_count || 0),
      failedCount: Number(row?.failed_count || 0),
      oldestPendingAt,
      oldestClaimedAt,
      oldestPendingAgeMs: oldestPendingAt ? Math.max(0, now - new Date(oldestPendingAt).getTime()) : 0,
      oldestClaimedAgeMs: oldestClaimedAt ? Math.max(0, now - new Date(oldestClaimedAt).getTime()) : 0,
      staleClaimedCount,
      staleAfterMs: Math.max(1_000, Number(staleAfterMs) || 45_000),
    };
  }

  requeueStaleClaimedCommands(staleAfterMs = 45_000) {
    const cutoffIso = new Date(Date.now() - Math.max(1_000, Number(staleAfterMs) || 45_000)).toISOString();
    const rows = this.selectStaleClaimedCommandsStatement.all(cutoffIso);
    const recovered = [];

    for (const row of rows) {
      const result = this.runWrite(() => this.requeueCommandStatement.run(row.id));
      if (!result.changes) {
        continue;
      }

      recovered.push({
        id: row.id,
        type: row.command_type,
        payload: JSON.parse(row.payload_json),
        createdAt: row.created_at,
        claimedAt: row.claimed_at,
      });
    }

    return recovered;
  }

  getDashboardState() {
    const runtime = this.getSnapshot("runtime", {});
    const supervisor = this.getSnapshot("supervisor", {});
    const observability = this.getSnapshot("observability", {});
    const show = this.getSnapshot("show", {});
    const providers = this.getSnapshot("providers", {});
    const kick = this.getSnapshot("kick", {});
    const stage = this.getSnapshot("stage", {});
    const voice = this.getSnapshot("voice", {});
    const memory = this.getSnapshot("memory", {});
    const moderation = this.getSnapshot("moderation", {});
    const game = this.getSnapshot("game", {});
    const audience = this.getSnapshot("audience", {});

    return {
      runtime,
      supervisor,
      observability,
      show,
      providers,
      kick,
      stage,
      voice,
      memory,
      moderation,
      game,
      audience,
      commandStats: this.getCommandStats(),
      recentEvents: this.listRecentEvents(80),
      recentCommands: this.listRecentCommands(20),
    };
  }
}

let singleton = null;

export function getStreamBotStateStore() {
  if (!singleton) {
    singleton = new StreamBotStateStore();
  }
  return singleton;
}
