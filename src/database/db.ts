import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SCHEMA_SQL } from './schema.ts';

let dbInstance: DatabaseSync | null = null;

export function getDatabasePath(): string {
  const configured = process.env.DATABASE_PATH?.trim();
  if (configured && configured.length > 0) {
    return configured;
  }
  return path.resolve(process.cwd(), 'data', 'world_core_x.db');
}

export function initDatabase(customPath?: string): DatabaseSync {
  if (dbInstance && !customPath) {
    return dbInstance;
  }

  const targetPath = customPath || getDatabasePath();
  if (targetPath !== ':memory:') {
    const dir = path.dirname(path.resolve(targetPath));
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(targetPath);
  db.exec(SCHEMA_SQL);

  if (!customPath) {
    dbInstance = db;
  }
  return db;
}

export function getDatabase(): DatabaseSync {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
