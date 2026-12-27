export type MemeCategory =
  | 'confused'
  | 'suspicious'
  | 'angry'
  | 'crying'
  | 'laughing'
  | 'celebration'
  | 'college'
  | 'developer'

export type TriggerType =
  | 'manual'
  | 'unexpected_event'
  | 'questionable_decision'
  | 'distraction_detected'
  | 'repeated_error'
  | 'repeated_mistake'
  | 'funny_mistake'
  | 'task_completed'
  | 'idle_activity'
  | 'mode_studying'
  | 'mode_coding'
  | 'mode_working'
  | 'mode_break'
  | 'feeling_bored'
  | 'build_failed'
  | 'build_succeeded'
  | 'random_click'

export type UserMode = 'idle' | 'studying' | 'coding' | 'working' | 'break' | 'bored'

export type CatColor = 'ginger' | 'tuxedo' | 'calico' | 'black' | 'white'

export type CatBehavior =
  | 'idle'
  | 'walking'
  | 'going_to_corner'
  | 'sleeping'
  | 'grooming'
  | 'stretching'
  | 'curious'
  | 'playing'
  | 'happy'
  | 'angry'

export type MemeDisplayMode = 'on_trigger_only' | 'always'

export type ReactionPriority = 1 | 2 | 3 | 4 | 5
// 1 = Manual user interaction
// 2 = Important achievements
// 3 = Repeated errors
// 4 = Distraction events
// 5 = Random idle interactions

export interface MemeCategoryMeta {
  id: MemeCategory
  label: string
  hint: string
  accent: string
}

export const MEME_CATEGORIES: MemeCategoryMeta[] = [
  { id: 'confused', label: 'Confused', hint: 'Aayein, Baigan', accent: '#f59e0b' },
  { id: 'suspicious', label: 'Suspicious', hint: 'Side eye, Jethalal', accent: '#a855f7' },
  { id: 'angry', label: 'Angry', hint: 'Nana Patekar reactions', accent: '#ef4444' },
  { id: 'crying', label: 'Crying', hint: 'Emotional Damage', accent: '#3b82f6' },
  { id: 'laughing', label: 'Laughing', hint: 'Bollywood reaction memes', accent: '#eab308' },
  { id: 'celebration', label: 'Celebration', hint: 'Victory & achievements', accent: '#22c55e' },
  { id: 'college', label: 'College Life', hint: 'Attendance, assignments, placements', accent: '#06b6d4' },
  { id: 'developer', label: 'Developer Life', hint: 'Bugs, errors, debugging', accent: '#ec4899' }
]

export interface TriggerMeta {
  id: TriggerType
  label: string
  description: string
  priority: ReactionPriority
}

export const TRIGGER_OPTIONS: TriggerMeta[] = [
  { id: 'manual', label: 'Manual', description: 'Triggered manually by you', priority: 1 },
  { id: 'random_click', label: 'Mascot Click', description: 'Random reaction when clicking the mascot', priority: 1 },
  { id: 'task_completed', label: 'Task Completed', description: 'When you finish a task or milestone', priority: 2 },
  { id: 'build_succeeded', label: 'Build Succeeded', description: 'Future VS Code / dev success hook', priority: 2 },
  { id: 'repeated_error', label: 'Repeated Error', description: 'Repeated coding or build errors', priority: 3 },
  { id: 'build_failed', label: 'Build Failed', description: 'Future VS Code / dev failure hook', priority: 3 },
  { id: 'repeated_mistake', label: 'Repeated Mistake', description: 'Same mistake again bhai', priority: 3 },
  { id: 'distraction_detected', label: 'Possible Distraction', description: 'Entertainment app opened during focus mode', priority: 4 },
  { id: 'questionable_decision', label: 'Questionable Decision', description: 'Hey maa mataji moments', priority: 4 },
  { id: 'unexpected_event', label: 'Unexpected Event', description: 'Wait what just happened?', priority: 4 },
  { id: 'funny_mistake', label: 'Funny Mistake', description: 'Self-roast comedy moments', priority: 4 },
  { id: 'mode_studying', label: 'Studying Mode', description: 'When entering Studying mode', priority: 1 },
  { id: 'mode_coding', label: 'Coding Mode', description: 'When entering Coding mode', priority: 1 },
  { id: 'mode_working', label: 'Working Mode', description: 'When entering Working mode', priority: 1 },
  { id: 'mode_break', label: 'Break Mode', description: 'When taking a break', priority: 1 },
  { id: 'feeling_bored', label: 'Feeling Bored', description: 'Boredom alert roast', priority: 1 },
  { id: 'idle_activity', label: 'Idle / Unusual Activity', description: 'Random idle check-in', priority: 5 }
]

export const SUPPORTED_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.gif'] as const
export const SUPPORTED_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.m4a'] as const

export interface MemeRecord {
  id: string
  name: string
  /** Relative path under memes folder (e.g. "confused/aayein.gif"), or empty string for metadata placeholder */
  file: string
  /** Resolved safe URL using mememate:// protocol, or null if placeholder without imported file */
  fileUrl?: string | null
  category: MemeCategory
  triggers: TriggerType[]
  caption: string
  duration: number // milliseconds
  cooldown: number // milliseconds
  enabled: boolean
  soundFile?: string | null
  soundUrl?: string | null
  sourceUrl?: string | null
  license?: string | null
  isDefault: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateMemeInput {
  name: string
  category: MemeCategory
  triggers: TriggerType[]
  caption: string
  duration: number
  cooldown: number
  enabled: boolean
  sourceFilePath?: string | null
  soundFilePath?: string | null
  sourceUrl?: string | null
  license?: string | null
}

export interface UpdateMemeInput {
  id: string
  name?: string
  category?: MemeCategory
  triggers?: TriggerType[]
  caption?: string
  duration?: number
  cooldown?: number
  enabled?: boolean
  sourceFilePath?: string | null
  removeFile?: boolean
  soundFilePath?: string | null
  removeSound?: boolean
  sourceUrl?: string | null
  license?: string | null
}

export interface MonitoredAppRule {
  id: string
  label: string
  /** Process name without extension, e.g. "code", "chrome", "spotify" */
  processMatch: string
  /** Optional window title substring match, e.g. "YouTube", "Instagram" */
  titleMatch?: string
  role: 'focus' | 'entertainment' | 'neutral'
  enabled: boolean
}

export interface AppSettings {
  autoReactions: boolean
  activityMonitoring: boolean
  doNotDisturb: boolean
  paused: boolean
  mascotVisible: boolean
  mascotSize: number // px width/height target (140 - 280)
  mascotAlwaysOnTop: boolean
  mascotPosition: { x: number; y: number } | null
  memeDisplayMode: MemeDisplayMode
  catEnabled: boolean
  catColor: CatColor
  catRoamEnabled: boolean
  catSleepAfterMs: number // idle time before walking to bottom-right corner to sleep
  savageIntensity: number // 1 (soft) to 5 (full desi bully)
  soundEnabled: boolean
  soundVolume: number // 0 to 1
  minReactionGapMs: number // default 30000
  respectFullscreen: boolean
  launchOnStartup: boolean
  currentMode: UserMode
  disabledTriggers: TriggerType[]
  monitoredApps: MonitoredAppRule[]
  idleCheckIntervalMs: number // default 600000 (10 min)
  aiEnabled: boolean
  aiProvider: 'offline' | 'openai_compatible'
  aiBaseUrl: string
  aiModel: string
  /** Explicit consent required before sending current mode/app to any external AI API */
  aiShareDesktopContext: boolean
  aiApiKeyConfigured?: boolean
}

export interface ActiveWindowInfo {
  processName: string
  title: string
  isFullscreen: boolean
  timestamp: number
}

export interface ReactionEvent {
  trigger: TriggerType
  priority: ReactionPriority
  source: 'manual' | 'monitor' | 'idle' | 'external'
  reason?: string
  context?: {
    mode?: UserMode
    appLabel?: string
  }
  memeId?: string // optional explicit meme test
  bypassCooldown?: boolean
  timestamp: number
}

export interface ActiveReactionPayload {
  meme: MemeRecord
  caption: string
  reason?: string
  trigger: TriggerType
  priority: ReactionPriority
  triggeredAt: number
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  source: 'offline' | 'ai'
  timestamp: number
}

export interface SendChatRequest {
  message: string
  history: Pick<ChatMessage, 'role' | 'content'>[]
}

export interface SendChatResponse {
  reply: string
  source: 'offline' | 'ai'
  warning?: string
}

export interface CompanionStatus {
  online: boolean
  memeCount: number
  loadedAssetCount: number
  activeWindow: ActiveWindowInfo | null
  lastReactionAt: number | null
  lastMemeId: string | null
  platform: string
  isMonitoringSupported: boolean
  memesDir: string
}

export interface PreviewFileResult {
  filePath: string
  fileName: string
  dataUrl: string
  mimeType: string
  sizeBytes: number
}

export interface MemeMateAPI {
  // Memes
  listMemes: () => Promise<MemeRecord[]>
  createMeme: (input: CreateMemeInput) => Promise<MemeRecord>
  updateMeme: (input: UpdateMemeInput) => Promise<MemeRecord>
  deleteMeme: (id: string) => Promise<{ ok: boolean }>
  pickMemeFile: () => Promise<PreviewFileResult | null>
  pickSoundFile: () => Promise<{ filePath: string; fileName: string; sizeBytes: number } | null>
  openMemesFolder: () => Promise<{ ok: boolean }>
  syncAssetsFolder: () => Promise<{ imported: number; linked: number; skipped: number; scannedDir: string }>

  // Settings & Status
  getSettings: () => Promise<AppSettings>
  updateSettings: (patch: Partial<AppSettings>) => Promise<AppSettings>
  setAiApiKey: (apiKey: string) => Promise<{ ok: boolean; configured: boolean; encrypted: boolean }>
  clearAiApiKey: () => Promise<{ ok: boolean }>
  getStatus: () => Promise<CompanionStatus>
  onSettingsChanged: (cb: (settings: AppSettings) => void) => () => void

  // Reactions & Events
  triggerReaction: (event: ReactionEvent) => Promise<{ shown: boolean; reason?: string; reaction?: ActiveReactionPayload }>
  testMeme: (memeId: string) => Promise<{ shown: boolean; reason?: string; reaction?: ActiveReactionPayload }>
  onDisplayReaction: (cb: (payload: ActiveReactionPayload) => void) => () => void
  onTriggerFromMain: (cb: (event: ReactionEvent) => void) => () => void

  // Mascot Window Controls
  showMascot: () => Promise<void>
  hideMascot: () => Promise<void>
  toggleMascot: () => Promise<boolean>
  moveMascotBy: (dx: number, dy: number) => Promise<void>
  roamMascotBy: (dx: number) => Promise<{ moved: boolean; hitEdge: 'left' | 'right' | null }>
  moveCatTowardCorner: (stepX: number, stepY: number) => Promise<{ arrived: boolean }>
  persistMascotPosition: () => Promise<void>
  openControlPanel: (tab?: string) => Promise<void>
  onNavigateTab: (cb: (tab: string) => void) => () => void

  // Activity Monitoring
  onActiveWindow: (cb: (info: ActiveWindowInfo) => void) => () => void

  // AI Chat
  sendChatMessage: (req: SendChatRequest) => Promise<SendChatResponse>

  // External Links (validated allowlist)
  openExternalUrl: (url: string) => Promise<{ ok: boolean }>
}

export const DISCOVERY_SOURCES = [
  { name: 'GIPHY Developers', url: 'https://developers.giphy.com/', note: 'Official GIF API (for future online search)' },
  { name: 'r/IndianDankMemes', url: 'https://www.reddit.com/r/IndianDankMemes/', note: 'Community discovery only — import files you have rights to use' },
  { name: 'Know Your Meme', url: 'https://knowyourmeme.com/', note: 'Reference meme origins and context' },
  { name: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/', note: 'Appropriately licensed open media' }
] as const

export const DEFAULT_MONITORED_APPS: MonitoredAppRule[] = [
  { id: 'vscode', label: 'VS Code', processMatch: 'code', role: 'focus', enabled: true },
  { id: 'visualstudio', label: 'Visual Studio', processMatch: 'devenv', role: 'focus', enabled: true },
  { id: 'chrome', label: 'Chrome', processMatch: 'chrome', role: 'neutral', enabled: false },
  { id: 'youtube', label: 'YouTube (Browser)', processMatch: 'chrome', titleMatch: 'youtube', role: 'entertainment', enabled: true },
  { id: 'youtube_edge', label: 'YouTube (Edge)', processMatch: 'msedge', titleMatch: 'youtube', role: 'entertainment', enabled: true },
  { id: 'instagram', label: 'Instagram (Browser)', processMatch: 'chrome', titleMatch: 'instagram', role: 'entertainment', enabled: true },
  { id: 'instagram_edge', label: 'Instagram (Edge)', processMatch: 'msedge', titleMatch: 'instagram', role: 'entertainment', enabled: true },
  { id: 'spotify', label: 'Spotify', processMatch: 'spotify', role: 'entertainment', enabled: true }
]

export const DEFAULT_SETTINGS: AppSettings = {
  autoReactions: true,
  activityMonitoring: false, // explicit opt-in for privacy
  doNotDisturb: false,
  paused: false,
  mascotVisible: true,
  mascotSize: 190,
  mascotAlwaysOnTop: true,
  mascotPosition: null,
  memeDisplayMode: 'on_trigger_only',
  catEnabled: true,
  catColor: 'ginger',
  catRoamEnabled: true,
  catSleepAfterMs: 45000,
  savageIntensity: 3,
  soundEnabled: false,
  soundVolume: 0.65,
  minReactionGapMs: 30000,
  respectFullscreen: true,
  launchOnStartup: false,
  currentMode: 'idle',
  disabledTriggers: [],
  monitoredApps: DEFAULT_MONITORED_APPS,
  idleCheckIntervalMs: 600000,
  aiEnabled: true,
  aiProvider: 'offline',
  aiBaseUrl: 'https://api.openai.com/v1',
  aiModel: 'gpt-4o-mini',
  aiShareDesktopContext: false,
  aiApiKeyConfigured: false
}

export const IPC_CHANNELS = {
  MEMES_LIST: 'memes:list',
  MEMES_CREATE: 'memes:create',
  MEMES_UPDATE: 'memes:update',
  MEMES_DELETE: 'memes:delete',
  MEMES_PICK_FILE: 'memes:pick-file',
  MEMES_PICK_SOUND: 'memes:pick-sound',
  MEMES_OPEN_FOLDER: 'memes:open-folder',
  MEMES_SYNC_ASSETS: 'memes:sync-assets',
  SETTINGS_GET: 'settings:get',
  SETTINGS_UPDATE: 'settings:update',
  SETTINGS_CHANGED: 'settings:changed',
  AI_SET_KEY: 'ai:set-key',
  AI_CLEAR_KEY: 'ai:clear-key',
  AI_CHAT: 'ai:chat',
  STATUS_GET: 'status:get',
  REACTION_TRIGGER: 'reaction:trigger',
  REACTION_TEST: 'reaction:test',
  REACTION_DISPLAY: 'reaction:display',
  REACTION_FROM_MAIN: 'reaction:from-main',
  MASCOT_SHOW: 'mascot:show',
  MASCOT_HIDE: 'mascot:hide',
  MASCOT_TOGGLE: 'mascot:toggle',
  MASCOT_MOVE_BY: 'mascot:move-by',
  MASCOT_ROAM_BY: 'mascot:roam-by',
  MASCOT_TO_CORNER: 'mascot:to-corner',
  MASCOT_PERSIST_POS: 'mascot:persist-pos',
  PANEL_OPEN: 'panel:open',
  PANEL_NAVIGATE: 'panel:navigate',
  MONITOR_ACTIVE_WINDOW: 'monitor:active-window',
  OPEN_EXTERNAL: 'shell:open-external'
} as const
