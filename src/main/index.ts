import { app, BrowserWindow, dialog, ipcMain, protocol, shell } from 'electron'
import { copyFileSync, existsSync, readdirSync, readFileSync, statSync, unlinkSync } from 'fs'
import { basename, extname, join } from 'path'
import { randomUUID } from 'crypto'
import {
  ActiveWindowInfo,
  AppSettings,
  CompanionStatus,
  CreateMemeInput,
  IPC_CHANNELS,
  MEME_CATEGORIES,
  MemeCategory,
  PreviewFileResult,
  ReactionEvent,
  SendChatRequest,
  SUPPORTED_AUDIO_EXTENSIONS,
  SUPPORTED_IMAGE_EXTENSIONS,
  TriggerType,
  UpdateMemeInput
} from '@shared/types'
import {
  createMeme,
  deleteMeme,
  getLastReactionLog,
  getMemeById,
  getSettings,
  initDatabase,
  listMemes,
  logReaction,
  updateMeme,
  updateSettings
} from './database'
import {
  getMemesDir,
  getMimeType,
  getSoundsDir,
  isAllowedAudioExtension,
  isAllowedImageExtension,
  isValidCategory,
  resolveSafeChildPath,
  sanitizeFileName
} from './paths'
import { clearAiApiKey, setAiApiKey } from './secretStore'
import { generateChatResponse } from './aiService'
import { WindowsMonitor } from './windowsMonitor'
import { WindowManager } from './windowManager'
import { AppTray } from './tray'
import { ReactionEngine } from '../renderer/src/engine/reactionEngine'
import { EventDetector } from '../renderer/src/engine/eventDetector'

// Register privileged custom protocol BEFORE app is ready
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'mememate',
    privileges: {
      secure: true,
      standard: true,
      supportFetchAPI: true,
      stream: true
    }
  }
])

const windowManager = new WindowManager()
const reactionEngine = new ReactionEngine()
const eventDetector = new EventDetector()
let idleTimer: NodeJS.Timeout | null = null
let activeWindowInfo: ActiveWindowInfo | null = null

const windowsMonitor = new WindowsMonitor((info) => {
  activeWindowInfo = info
  windowManager.broadcast(IPC_CHANNELS.MONITOR_ACTIVE_WINDOW, info)

  const settings = getSettings()
  const detected = eventDetector.detectFromWindow(info, settings)
  if (detected) {
    dispatchReaction(detected)
  }
})

const tray = new AppTray({
  onOpenPanel: (tab) => windowManager.openControlPanel(tab),
  onToggleMascot: () => {
    const settings = getSettings()
    const next = updateSettings({ mascotVisible: !settings.mascotVisible })
    windowManager.applyMascotSettings(next)
    tray.updateMenu(next)
    windowManager.broadcast(IPC_CHANNELS.SETTINGS_CHANGED, next)
  },
  onTogglePause: () => {
    const settings = getSettings()
    const next = updateSettings({ paused: !settings.paused })
    tray.updateMenu(next)
    windowManager.broadcast(IPC_CHANNELS.SETTINGS_CHANGED, next)
  },
  onToggleDnd: () => {
    const settings = getSettings()
    const next = updateSettings({ doNotDisturb: !settings.doNotDisturb })
    tray.updateMenu(next)
    windowManager.broadcast(IPC_CHANNELS.SETTINGS_CHANGED, next)
  },
  onRandomReaction: () => {
    dispatchReaction({
      trigger: 'random_click',
      priority: 1,
      source: 'manual',
      reason: 'Tray random reaction',
      timestamp: Date.now()
    })
  },
  onQuit: () => {
    windowManager.setQuitting(true)
    app.quit()
  }
})

function registerMememateProtocol(): void {
  protocol.handle('mememate', (request) => {
    try {
      const parsed = new URL(request.url)
      const rootDir = parsed.hostname === 'sounds' ? getSoundsDir() : parsed.hostname === 'memes' ? getMemesDir() : null
      if (!rootDir) {
        return new Response('Forbidden', { status: 403 })
      }
      const relPath = decodeURIComponent(parsed.pathname).replace(/^\/+/, '')
      const fullPath = resolveSafeChildPath(rootDir, relPath)
      if (!fullPath || !existsSync(fullPath)) {
        return new Response('Not found', { status: 404 })
      }
      const data = readFileSync(fullPath)
      return new Response(data, {
        status: 200,
        headers: {
          'Content-Type': getMimeType(fullPath),
          'Cache-Control': 'no-cache'
        }
      })
    } catch {
      return new Response('Bad request', { status: 400 })
    }
  })
}

function dispatchReaction(event: ReactionEvent) {
  const settings = getSettings()
  const memes = listMemes()
  const result = reactionEngine.evaluate(event, memes, settings, activeWindowInfo)

  if (result.shown && result.reaction) {
    logReaction(result.reaction.meme.id, event.trigger, result.reaction.reason)
    if (event.source === 'manual' && !settings.mascotVisible) {
      windowManager.showMascot()
    }
    windowManager.broadcast(IPC_CHANNELS.REACTION_DISPLAY, result.reaction)
  }
  return result
}

function copyIntoMemesDir(sourceFilePath: string, category: string, memeName: string): string {
  if (!existsSync(sourceFilePath)) {
    throw new Error('Selected meme file does not exist.')
  }
  if (!isAllowedImageExtension(sourceFilePath)) {
    throw new Error(`Unsupported image format. Use: ${SUPPORTED_IMAGE_EXTENSIONS.join(', ')}`)
  }
  const ext = extname(sourceFilePath).toLowerCase()
  const safeBase = sanitizeFileName(memeName)
  const relPath = `${category}/${safeBase}-${randomUUID().slice(0, 6)}${ext}`
  const destPath = resolveSafeChildPath(getMemesDir(), relPath)
  if (!destPath) throw new Error('Invalid destination path.')
  copyFileSync(sourceFilePath, destPath)
  return relPath
}

function copyIntoSoundsDir(sourceFilePath: string, memeName: string): string {
  if (!existsSync(sourceFilePath)) {
    throw new Error('Selected sound file does not exist.')
  }
  if (!isAllowedAudioExtension(sourceFilePath)) {
    throw new Error(`Unsupported audio format. Use: ${SUPPORTED_AUDIO_EXTENSIONS.join(', ')}`)
  }
  const ext = extname(sourceFilePath).toLowerCase()
  const safeBase = sanitizeFileName(memeName)
  const relPath = `${safeBase}-${randomUUID().slice(0, 6)}${ext}`
  const destPath = resolveSafeChildPath(getSoundsDir(), relPath)
  if (!destPath) throw new Error('Invalid destination path.')
  copyFileSync(sourceFilePath, destPath)
  return relPath
}

function getProjectAssetsMemesDir(): string {
  const candidates = [
    join(process.resourcesPath || '', 'memes'),
    join(process.cwd(), 'assets', 'memes')
  ]
  for (const dir of candidates) {
    if (existsSync(dir)) return dir
  }
  return join(process.cwd(), 'assets', 'memes')
}

function defaultTriggersForCategory(cat: MemeCategory): TriggerType[] {
  switch (cat) {
    case 'confused':
      return ['unexpected_event', 'manual', 'random_click']
    case 'suspicious':
      return ['distraction_detected', 'questionable_decision', 'manual']
    case 'angry':
      return ['repeated_mistake', 'repeated_error', 'manual']
    case 'crying':
      return ['repeated_error', 'build_failed', 'manual']
    case 'laughing':
      return ['funny_mistake', 'feeling_bored', 'manual', 'random_click']
    case 'celebration':
      return ['task_completed', 'build_succeeded', 'manual']
    case 'college':
      return ['mode_studying', 'distraction_detected', 'manual', 'random_click']
    case 'developer':
      return ['mode_coding', 'repeated_error', 'build_failed', 'manual']
  }
}

function syncAssetsFolder(): { imported: number; linked: number; skipped: number; scannedDir: string } {
  const sourceRoot = getProjectAssetsMemesDir()
  let imported = 0
  let linked = 0
  let skipped = 0

  if (!existsSync(sourceRoot)) {
    return { imported, linked, skipped, scannedDir: sourceRoot }
  }

  const existingMemes = listMemes()
  const knownFiles = new Set(existingMemes.map((m) => basename(m.file).toLowerCase()).filter(Boolean))

  for (const cat of MEME_CATEGORIES) {
    const catDir = join(sourceRoot, cat.id)
    if (!existsSync(catDir)) continue
    let entries: string[] = []
    try {
      entries = readdirSync(catDir)
    } catch {
      continue
    }

    for (const fileName of entries) {
      const fullPath = join(catDir, fileName)
      try {
        if (!statSync(fullPath).isFile()) continue
      } catch {
        continue
      }
      if (!isAllowedImageExtension(fileName)) continue

      const lowerName = fileName.toLowerCase()
      const baseSlug = lowerName.replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, ' ').trim()

      // Try matching an existing placeholder entry in this category or by name keywords
      const placeholder = listMemes().find((m) => {
        if (m.file) return false
        const mSlug = m.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
        const firstWord = mSlug.split(' ')[0]
        return (
          (mSlug && (baseSlug.includes(mSlug) || mSlug.includes(baseSlug))) ||
          (firstWord && firstWord.length >= 4 && baseSlug.includes(firstWord))
        )
      })

      if (placeholder) {
        const storedRel = copyIntoMemesDir(fullPath, placeholder.category, placeholder.name)
        updateMeme({ id: placeholder.id }, storedRel, undefined)
        knownFiles.add(basename(storedRel).toLowerCase())
        linked += 1
        continue
      }

      // Skip files that look already imported by exact stem match
      const stem = sanitizeFileName(fileName.replace(/\.[^.]+$/, ''))
      const alreadyExists = listMemes().some(
        (m) => m.file && m.file.startsWith(`${cat.id}/${stem}-`)
      )
      if (alreadyExists || knownFiles.has(lowerName)) {
        skipped += 1
        continue
      }

      const prettyName = fileName
        .replace(/\.[^.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
        .slice(0, 60)
      const storedRel = copyIntoMemesDir(fullPath, cat.id, prettyName)
      createMeme(
        {
          name: prettyName,
          category: cat.id,
          triggers: defaultTriggersForCategory(cat.id),
          caption: `${prettyName}!`,
          duration: 5000,
          cooldown: 120000,
          enabled: true,
          license: 'Local assets/memes import'
        },
        storedRel,
        null
      )
      imported += 1
    }
  }

  return { imported, linked, skipped, scannedDir: sourceRoot }
}

function removeStoredFile(rootDir: string, relPath: string | null | undefined): void {
  if (!relPath) return
  const fullPath = resolveSafeChildPath(rootDir, relPath)
  if (fullPath && existsSync(fullPath)) {
    try {
      unlinkSync(fullPath)
    } catch {
      // Non-fatal cleanup
    }
  }
}

function syncBackgroundServices(settings: AppSettings): void {
  // Windows active-window & fullscreen monitoring (strictly opt-in)
  if (settings.activityMonitoring || settings.respectFullscreen) {
    windowsMonitor.start(settings.activityMonitoring ? 3500 : 8000)
  } else {
    windowsMonitor.stop()
  }

  // Idle check-in timer
  if (idleTimer) {
    clearInterval(idleTimer)
    idleTimer = null
  }
  const interval = Math.max(180000, Math.min(3600000, settings.idleCheckIntervalMs || 600000))
  idleTimer = setInterval(() => {
    const current = getSettings()
    if (!current.autoReactions || current.paused || current.doNotDisturb) return
    dispatchReaction({
      trigger: 'idle_activity',
      priority: 5,
      source: 'idle',
      reason: 'Periodic check-in',
      timestamp: Date.now()
    })
  }, interval)

  // Launch on Windows startup
  try {
    if (process.platform === 'win32' && app.isPackaged) {
      app.setLoginItemSettings({
        openAtLogin: settings.launchOnStartup,
        name: 'MEME.MATE'
      })
    }
  } catch {
    // Ignore in unpackaged dev environments
  }
}

function registerIpcHandlers(): void {
  // Memes CRUD
  ipcMain.handle(IPC_CHANNELS.MEMES_LIST, () => listMemes())

  ipcMain.handle(IPC_CHANNELS.MEMES_CREATE, (_e, input: CreateMemeInput) => {
    if (!input || typeof input.name !== 'string' || !input.name.trim()) {
      throw new Error('Meme name is required.')
    }
    if (!isValidCategory(input.category)) {
      throw new Error('Invalid meme category.')
    }
    const storedFile = input.sourceFilePath
      ? copyIntoMemesDir(input.sourceFilePath, input.category, input.name)
      : ''
    const storedSound = input.soundFilePath
      ? copyIntoSoundsDir(input.soundFilePath, input.name)
      : null
    return createMeme(input, storedFile, storedSound)
  })

  ipcMain.handle(IPC_CHANNELS.MEMES_UPDATE, (_e, input: UpdateMemeInput) => {
    if (!input || typeof input.id !== 'string') {
      throw new Error('Invalid meme ID.')
    }
    const existing = getMemeById(input.id)
    if (!existing) throw new Error('Meme not found.')

    const targetCategory = input.category && isValidCategory(input.category) ? input.category : existing.category
    const targetName = input.name ?? existing.name

    let nextFile: string | undefined
    if (input.sourceFilePath) {
      nextFile = copyIntoMemesDir(input.sourceFilePath, targetCategory, targetName)
      if (existing.file) removeStoredFile(getMemesDir(), existing.file)
    } else if (input.removeFile) {
      if (existing.file) removeStoredFile(getMemesDir(), existing.file)
      nextFile = ''
    }

    let nextSound: string | null | undefined
    if (input.soundFilePath) {
      nextSound = copyIntoSoundsDir(input.soundFilePath, targetName)
      if (existing.soundFile) removeStoredFile(getSoundsDir(), existing.soundFile)
    } else if (input.removeSound) {
      if (existing.soundFile) removeStoredFile(getSoundsDir(), existing.soundFile)
      nextSound = null
    }

    return updateMeme(input, nextFile, nextSound)
  })

  ipcMain.handle(IPC_CHANNELS.MEMES_DELETE, (_e, id: string) => {
    if (typeof id !== 'string') throw new Error('Invalid meme ID.')
    const deleted = deleteMeme(id)
    if (deleted) {
      if (deleted.file) removeStoredFile(getMemesDir(), deleted.file)
      if (deleted.soundFile) removeStoredFile(getSoundsDir(), deleted.soundFile)
    }
    return { ok: Boolean(deleted) }
  })

  ipcMain.handle(IPC_CHANNELS.MEMES_PICK_FILE, async (): Promise<PreviewFileResult | null> => {
    const parent = windowManager.getMainWindow() ?? undefined
    const res = await dialog.showOpenDialog(parent as BrowserWindow, {
      title: 'Import Indian Meme Image or GIF',
      properties: ['openFile'],
      filters: [
        { name: 'Meme Images & GIFs', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }
      ]
    })
    if (res.canceled || res.filePaths.length === 0) return null
    const filePath = res.filePaths[0]
    if (!isAllowedImageExtension(filePath)) {
      throw new Error('Unsupported image format.')
    }
    const stat = statSync(filePath)
    if (stat.size > 25 * 1024 * 1024) {
      throw new Error('File is too large (max 25 MB).')
    }
    const mimeType = getMimeType(filePath)
    const base64 = readFileSync(filePath).toString('base64')
    return {
      filePath,
      fileName: basename(filePath),
      mimeType,
      dataUrl: `data:${mimeType};base64,${base64}`,
      sizeBytes: stat.size
    }
  })

  ipcMain.handle(IPC_CHANNELS.MEMES_PICK_SOUND, async () => {
    const parent = windowManager.getMainWindow() ?? undefined
    const res = await dialog.showOpenDialog(parent as BrowserWindow, {
      title: 'Select Optional Reaction Sound Effect',
      properties: ['openFile'],
      filters: [{ name: 'Audio Files', extensions: ['mp3', 'wav', 'ogg', 'm4a'] }]
    })
    if (res.canceled || res.filePaths.length === 0) return null
    const filePath = res.filePaths[0]
    if (!isAllowedAudioExtension(filePath)) throw new Error('Unsupported audio format.')
    const stat = statSync(filePath)
    if (stat.size > 10 * 1024 * 1024) throw new Error('Audio file too large (max 10 MB).')
    return { filePath, fileName: basename(filePath), sizeBytes: stat.size }
  })

  ipcMain.handle(IPC_CHANNELS.MEMES_OPEN_FOLDER, async () => {
    await shell.openPath(getMemesDir())
    return { ok: true }
  })

  ipcMain.handle(IPC_CHANNELS.MEMES_SYNC_ASSETS, () => syncAssetsFolder())

  // Settings & Status
  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET, () => getSettings())

  ipcMain.handle(IPC_CHANNELS.SETTINGS_UPDATE, (_e, patch: Partial<AppSettings>) => {
    if (!patch || typeof patch !== 'object') throw new Error('Invalid settings patch.')
    const prev = getSettings()
    const next = updateSettings(patch)
    windowManager.applyMascotSettings(next)
    tray.updateMenu(next)
    syncBackgroundServices(next)
    windowManager.broadcast(IPC_CHANNELS.SETTINGS_CHANGED, next)

    // If mode changed manually, trigger its corresponding reaction
    if (patch.currentMode && patch.currentMode !== prev.currentMode && patch.currentMode !== 'idle') {
      const modeEvent = eventDetector.createManualModeEvent(patch.currentMode)
      if (modeEvent) dispatchReaction(modeEvent)
    }
    return next
  })

  ipcMain.handle(IPC_CHANNELS.AI_SET_KEY, (_e, apiKey: string) => {
    if (typeof apiKey !== 'string') throw new Error('Invalid API key.')
    const res = setAiApiKey(apiKey)
    const next = getSettings()
    windowManager.broadcast(IPC_CHANNELS.SETTINGS_CHANGED, next)
    return { ok: true, ...res }
  })

  ipcMain.handle(IPC_CHANNELS.AI_CLEAR_KEY, () => {
    clearAiApiKey()
    const next = getSettings()
    windowManager.broadcast(IPC_CHANNELS.SETTINGS_CHANGED, next)
    return { ok: true }
  })

  ipcMain.handle(IPC_CHANNELS.STATUS_GET, (): CompanionStatus => {
    const memes = listMemes()
    const last = getLastReactionLog()
    return {
      online: true,
      memeCount: memes.length,
      loadedAssetCount: memes.filter((m) => Boolean(m.fileUrl)).length,
      activeWindow: activeWindowInfo,
      lastReactionAt: last?.triggeredAt ?? null,
      lastMemeId: last?.memeId ?? null,
      platform: process.platform,
      isMonitoringSupported: windowsMonitor.isSupported(),
      memesDir: getMemesDir()
    }
  })

  // Reactions
  ipcMain.handle(IPC_CHANNELS.REACTION_TRIGGER, (_e, event: ReactionEvent) => {
    if (!event || typeof event.trigger !== 'string') throw new Error('Invalid reaction event.')
    return dispatchReaction({
      ...event,
      timestamp: event.timestamp || Date.now()
    })
  })

  ipcMain.handle(IPC_CHANNELS.REACTION_TEST, (_e, memeId: string) => {
    if (typeof memeId !== 'string') throw new Error('Invalid meme ID.')
    return dispatchReaction({
      trigger: 'manual',
      priority: 1,
      source: 'manual',
      memeId,
      bypassCooldown: true,
      reason: 'Manual test',
      timestamp: Date.now()
    })
  })

  // Mascot window controls
  ipcMain.handle(IPC_CHANNELS.MASCOT_SHOW, () => {
    const next = updateSettings({ mascotVisible: true })
    windowManager.applyMascotSettings(next)
    tray.updateMenu(next)
    windowManager.broadcast(IPC_CHANNELS.SETTINGS_CHANGED, next)
  })

  ipcMain.handle(IPC_CHANNELS.MASCOT_HIDE, () => {
    const next = updateSettings({ mascotVisible: false })
    windowManager.applyMascotSettings(next)
    tray.updateMenu(next)
    windowManager.broadcast(IPC_CHANNELS.SETTINGS_CHANGED, next)
  })

  ipcMain.handle(IPC_CHANNELS.MASCOT_TOGGLE, () => {
    const cur = getSettings()
    const next = updateSettings({ mascotVisible: !cur.mascotVisible })
    windowManager.applyMascotSettings(next)
    tray.updateMenu(next)
    windowManager.broadcast(IPC_CHANNELS.SETTINGS_CHANGED, next)
    return next.mascotVisible
  })

  ipcMain.handle(IPC_CHANNELS.MASCOT_MOVE_BY, (_e, dx: number, dy: number) => {
    if (typeof dx !== 'number' || typeof dy !== 'number' || !Number.isFinite(dx) || !Number.isFinite(dy)) {
      return
    }
    windowManager.moveMascotBy(dx, dy)
  })

  ipcMain.handle(IPC_CHANNELS.MASCOT_ROAM_BY, (_e, dx: number) => {
    if (typeof dx !== 'number' || !Number.isFinite(dx)) {
      return { moved: false, hitEdge: null }
    }
    return windowManager.roamMascotBy(dx)
  })

  ipcMain.handle(IPC_CHANNELS.MASCOT_TO_CORNER, (_e, stepX: number, stepY: number) => {
    if (typeof stepX !== 'number' || typeof stepY !== 'number' || !Number.isFinite(stepX) || !Number.isFinite(stepY)) {
      return { arrived: true }
    }
    return windowManager.moveCatTowardCorner(Math.max(1, stepX), Math.max(1, stepY))
  })

  ipcMain.handle(IPC_CHANNELS.MASCOT_PERSIST_POS, () => {
    const pos = windowManager.getMascotPosition()
    if (pos) {
      updateSettings({ mascotPosition: pos })
    }
  })

  ipcMain.handle(IPC_CHANNELS.PANEL_OPEN, (_e, tab?: string) => {
    windowManager.openControlPanel(typeof tab === 'string' ? tab : undefined)
  })

  // AI Chat
  ipcMain.handle(IPC_CHANNELS.AI_CHAT, (_e, req: SendChatRequest) => {
    if (!req || typeof req.message !== 'string') throw new Error('Invalid chat request.')
    const settings = getSettings()
    return generateChatResponse(req, settings, activeWindowInfo)
  })

  // External link allowlist
  ipcMain.handle(IPC_CHANNELS.OPEN_EXTERNAL, async (_e, url: string) => {
    if (typeof url !== 'string' || !/^https:\/\//i.test(url)) {
      return { ok: false }
    }
    await shell.openExternal(url)
    return { ok: true }
  })
}

// Single instance lock
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    windowManager.openControlPanel()
  })

  app.whenReady().then(async () => {
    // Ensure memes/sounds folders exist
    getMemesDir()
    getSoundsDir()

    registerMememateProtocol()
    await initDatabase()
    syncAssetsFolder()
    registerIpcHandlers()

    const settings = getSettings()
    windowManager.createMainWindow()
    windowManager.createMascotWindow(settings)
    tray.init(settings)
    syncBackgroundServices(settings)

    // Pre-seed bundled assets folder hint in logs if empty
    const assetsHint = join(process.cwd(), 'assets', 'memes')
    if (existsSync(assetsHint)) {
      // Ready for user-imported files
    }

    app.on('activate', () => {
      windowManager.openControlPanel()
    })
  })

  app.on('before-quit', () => {
    windowManager.setQuitting(true)
    windowsMonitor.stop()
    if (idleTimer) clearInterval(idleTimer)
    tray.destroy()
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit()
    }
  })
}
