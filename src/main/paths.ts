import { app } from 'electron'
import { mkdirSync, existsSync } from 'fs'
import { join, resolve, normalize, sep, extname } from 'path'
import {
  MEME_CATEGORIES,
  MemeCategory,
  SUPPORTED_AUDIO_EXTENSIONS,
  SUPPORTED_IMAGE_EXTENSIONS
} from '@shared/types'

export function getMemesDir(): string {
  const dir = join(app.getPath('userData'), 'memes')
  ensureMemeCategoryDirs(dir)
  return dir
}

export function getSoundsDir(): string {
  const dir = join(app.getPath('userData'), 'sounds')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return dir
}

export function getDatabasePath(): string {
  return join(app.getPath('userData'), 'mememate.sqlite')
}

export function getSecretsPath(): string {
  return join(app.getPath('userData'), 'secrets.json')
}

export function ensureMemeCategoryDirs(baseDir: string): void {
  if (!existsSync(baseDir)) mkdirSync(baseDir, { recursive: true })
  for (const cat of MEME_CATEGORIES) {
    const catDir = join(baseDir, cat.id)
    if (!existsSync(catDir)) mkdirSync(catDir, { recursive: true })
  }
}

export function isValidCategory(value: string): value is MemeCategory {
  return MEME_CATEGORIES.some((c) => c.id === value)
}

export function isAllowedImageExtension(filePath: string): boolean {
  const ext = extname(filePath).toLowerCase()
  return (SUPPORTED_IMAGE_EXTENSIONS as readonly string[]).includes(ext)
}

export function isAllowedAudioExtension(filePath: string): boolean {
  const ext = extname(filePath).toLowerCase()
  return (SUPPORTED_AUDIO_EXTENSIONS as readonly string[]).includes(ext)
}

/**
 * Safely resolves a relative path inside a root directory.
 * Returns null if the path escapes the root (prevents path traversal).
 */
export function resolveSafeChildPath(rootDir: string, relativePath: string): string | null {
  if (!relativePath || relativePath.includes('\0')) return null
  const normalizedRoot = resolve(rootDir)
  const cleaned = normalize(relativePath).replace(/^([/\\])+/, '')
  const target = resolve(normalizedRoot, cleaned)
  if (target === normalizedRoot) return null
  if (!target.startsWith(normalizedRoot + sep)) return null
  return target
}

export function toMemeProtocolUrl(relativePath: string | null | undefined): string | null {
  if (!relativePath) return null
  const unixPath = relativePath.replace(/\\/g, '/').replace(/^\/+/, '')
  return `mememate://memes/${encodeURI(unixPath)}`
}

export function toSoundProtocolUrl(relativePath: string | null | undefined): string | null {
  if (!relativePath) return null
  const unixPath = relativePath.replace(/\\/g, '/').replace(/^\/+/, '')
  return `mememate://sounds/${encodeURI(unixPath)}`
}

export function getMimeType(filePath: string): string {
  switch (extname(filePath).toLowerCase()) {
    case '.gif':
      return 'image/gif'
    case '.png':
      return 'image/png'
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg'
    case '.webp':
      return 'image/webp'
    case '.mp3':
      return 'audio/mpeg'
    case '.wav':
      return 'audio/wav'
    case '.ogg':
      return 'audio/ogg'
    case '.m4a':
      return 'audio/mp4'
    default:
      return 'application/octet-stream'
  }
}

export function sanitizeFileName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'meme'
}
