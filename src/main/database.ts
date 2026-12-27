import initSqlJs, { Database, SqlValue } from 'sql.js'
import { existsSync, readFileSync, writeFileSync, renameSync } from 'fs'
import { join } from 'path'
import { randomUUID } from 'crypto'
import {
  AppSettings,
  CreateMemeInput,
  DEFAULT_SETTINGS,
  MemeCategory,
  MemeRecord,
  TriggerType,
  UpdateMemeInput
} from '@shared/types'
import defaultMemesData from '../renderer/src/data/defaultMemes.json'
import { getDatabasePath, getMemesDir, resolveSafeChildPath, toMemeProtocolUrl, toSoundProtocolUrl } from './paths'
import { hasAiApiKey } from './secretStore'

interface RawMemeRow {
  id: string
  name: string
  file: string
  category: string
  triggers: string
  caption: string
  duration: number
  cooldown: number
  enabled: number
  sound_file: string | null
  source_url: string | null
  license: string | null
  is_default: number
  created_at: string
  updated_at: string
}

let db: Database | null = null
let dbPath = ''

function persistDb(): void {
  if (!db || !dbPath) return
  const data = db.export()
  const tmpPath = `${dbPath}.tmp`
  writeFileSync(tmpPath, Buffer.from(data))
  renameSync(tmpPath, dbPath)
}

function resolveWasmPath(): string {
  const candidates = [
    join(process.resourcesPath || '', 'app.asar.unpacked', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
    join(__dirname, '..', '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'),
    join(process.cwd(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm')
  ]
  for (const candidate of candidates) {
    if (candidate && existsSync(candidate)) return candidate
  }
  return candidates[candidates.length - 1]
}

function mapMemeRow(row: RawMemeRow): MemeRecord {
  const memesDir = getMemesDir()
  const fileExists = Boolean(row.file && resolveSafeChildPath(memesDir, row.file) && existsSync(resolveSafeChildPath(memesDir, row.file)!))
  let triggers: TriggerType[] = []
  try {
    const parsed = JSON.parse(row.triggers)
    if (Array.isArray(parsed)) triggers = parsed as TriggerType[]
  } catch {
    triggers = ['manual']
  }

  return {
    id: row.id,
    name: row.name,
    file: fileExists ? row.file : '',
    fileUrl: fileExists ? toMemeProtocolUrl(row.file) : null,
    category: row.category as MemeCategory,
    triggers,
    caption: row.caption,
    duration: row.duration,
    cooldown: row.cooldown,
    enabled: row.enabled === 1,
    soundFile: row.sound_file,
    soundUrl: row.sound_file ? toSoundProtocolUrl(row.sound_file) : null,
    sourceUrl: row.source_url,
    license: row.license,
    isDefault: row.is_default === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

export async function initDatabase(): Promise<void> {
  if (db) return
  dbPath = getDatabasePath()
  const wasmPath = resolveWasmPath()
  const SQL = await initSqlJs({
    locateFile: () => wasmPath
  })

  if (existsSync(dbPath)) {
    const buffer = readFileSync(dbPath)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS memes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      file TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      triggers TEXT NOT NULL DEFAULT '["manual"]',
      caption TEXT NOT NULL DEFAULT '',
      duration INTEGER NOT NULL DEFAULT 5000,
      cooldown INTEGER NOT NULL DEFAULT 120000,
      enabled INTEGER NOT NULL DEFAULT 1,
      sound_file TEXT,
      source_url TEXT,
      license TEXT,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reaction_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      meme_id TEXT NOT NULL,
      trigger_type TEXT NOT NULL,
      reason TEXT,
      triggered_at INTEGER NOT NULL
    );
  `)

  seedDefaultMemes()
  persistDb()
}

function seedDefaultMemes(): void {
  if (!db) return
  const countRes = db.exec('SELECT COUNT(*) FROM memes')
  const count = Number(countRes[0]?.values?.[0]?.[0] ?? 0)
  if (count > 0) return

  const now = new Date().toISOString()
  const stmt = db.prepare(`
    INSERT INTO memes (
      id, name, file, category, triggers, caption, duration, cooldown,
      enabled, sound_file, source_url, license, is_default, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, 1, ?, ?)
  `)

  for (const entry of defaultMemesData) {
    stmt.run([
      entry.id,
      entry.name,
      entry.file ?? '',
      entry.category,
      JSON.stringify(entry.triggers),
      entry.caption,
      entry.duration,
      entry.cooldown,
      entry.enabled ? 1 : 0,
      entry.sourceUrl ?? null,
      entry.license ?? null,
      now,
      now
    ])
  }
  stmt.free()
}

function queryAll<T>(sql: string, params: SqlValue[] = []): T[] {
  if (!db) return []
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const rows: T[] = []
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as unknown as T)
  }
  stmt.free()
  return rows
}

export function listMemes(): MemeRecord[] {
  const rows = queryAll<RawMemeRow>(
    'SELECT * FROM memes ORDER BY is_default DESC, created_at DESC'
  )
  return rows.map(mapMemeRow)
}

export function getMemeById(id: string): MemeRecord | null {
  const rows = queryAll<RawMemeRow>('SELECT * FROM memes WHERE id = ? LIMIT 1', [id])
  return rows[0] ? mapMemeRow(rows[0]) : null
}

export function createMeme(
  input: CreateMemeInput,
  storedFileRelPath: string,
  storedSoundRelPath: string | null
): MemeRecord {
  if (!db) throw new Error('Database not initialized')
  const id = `meme_${randomUUID().slice(0, 8)}`
  const now = new Date().toISOString()

  db.run(
    `INSERT INTO memes (
      id, name, file, category, triggers, caption, duration, cooldown,
      enabled, sound_file, source_url, license, is_default, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    [
      id,
      input.name.trim(),
      storedFileRelPath,
      input.category,
      JSON.stringify(input.triggers),
      input.caption.trim(),
      Math.max(1500, Math.min(30000, Math.round(input.duration))),
      Math.max(0, Math.min(3600000, Math.round(input.cooldown))),
      input.enabled ? 1 : 0,
      storedSoundRelPath,
      input.sourceUrl?.trim() || null,
      input.license?.trim() || null,
      now,
      now
    ]
  )
  persistDb()
  return getMemeById(id)!
}

export function updateMeme(
  input: UpdateMemeInput,
  nextFileRelPath?: string,
  nextSoundRelPath?: string | null
): MemeRecord {
  if (!db) throw new Error('Database not initialized')
  const existing = getMemeById(input.id)
  if (!existing) throw new Error('Meme not found')

  const file = nextFileRelPath !== undefined ? nextFileRelPath : existing.file
  const soundFile = nextSoundRelPath !== undefined ? nextSoundRelPath : existing.soundFile ?? null
  const now = new Date().toISOString()

  db.run(
    `UPDATE memes SET
      name = ?,
      file = ?,
      category = ?,
      triggers = ?,
      caption = ?,
      duration = ?,
      cooldown = ?,
      enabled = ?,
      sound_file = ?,
      source_url = ?,
      license = ?,
      updated_at = ?
    WHERE id = ?`,
    [
      (input.name ?? existing.name).trim(),
      file,
      input.category ?? existing.category,
      JSON.stringify(input.triggers ?? existing.triggers),
      (input.caption ?? existing.caption).trim(),
      Math.max(1500, Math.min(30000, Math.round(input.duration ?? existing.duration))),
      Math.max(0, Math.min(3600000, Math.round(input.cooldown ?? existing.cooldown))),
      (input.enabled ?? existing.enabled) ? 1 : 0,
      soundFile,
      (input.sourceUrl !== undefined ? input.sourceUrl : existing.sourceUrl)?.trim() || null,
      (input.license !== undefined ? input.license : existing.license)?.trim() || null,
      now,
      input.id
    ]
  )
  persistDb()
  return getMemeById(input.id)!
}

export function deleteMeme(id: string): MemeRecord | null {
  if (!db) throw new Error('Database not initialized')
  const existing = getMemeById(id)
  if (!existing) return null
  db.run('DELETE FROM memes WHERE id = ?', [id])
  persistDb()
  return existing
}

export function getSettings(): AppSettings {
  const rows = queryAll<{ key: string; value: string }>('SELECT key, value FROM settings')
  const merged: AppSettings = { ...DEFAULT_SETTINGS }
  for (const row of rows) {
    if (row.key in DEFAULT_SETTINGS && row.key !== 'aiApiKeyConfigured') {
      try {
        ;(merged as unknown as Record<string, unknown>)[row.key] = JSON.parse(row.value)
      } catch {
        // Ignore malformed setting entry
      }
    }
  }
  merged.aiApiKeyConfigured = hasAiApiKey()
  return merged
}

export function updateSettings(patch: Partial<AppSettings>): AppSettings {
  if (!db) throw new Error('Database not initialized')
  const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
  for (const [key, value] of Object.entries(patch)) {
    if (key in DEFAULT_SETTINGS && key !== 'aiApiKeyConfigured' && value !== undefined) {
      stmt.run([key, JSON.stringify(value)])
    }
  }
  stmt.free()
  persistDb()
  return getSettings()
}

export function logReaction(memeId: string, triggerType: string, reason?: string): void {
  if (!db) return
  db.run(
    'INSERT INTO reaction_logs (meme_id, trigger_type, reason, triggered_at) VALUES (?, ?, ?, ?)',
    [memeId, triggerType, reason ?? null, Date.now()]
  )
  // Keep log table tidy (last 250 entries)
  db.run(
    'DELETE FROM reaction_logs WHERE id NOT IN (SELECT id FROM reaction_logs ORDER BY id DESC LIMIT 250)'
  )
  persistDb()
}

export function getLastReactionLog(): { memeId: string; triggeredAt: number } | null {
  const rows = queryAll<{ meme_id: string; triggered_at: number }>(
    'SELECT meme_id, triggered_at FROM reaction_logs ORDER BY id DESC LIMIT 1'
  )
  if (!rows[0]) return null
  return { memeId: rows[0].meme_id, triggeredAt: rows[0].triggered_at }
}
