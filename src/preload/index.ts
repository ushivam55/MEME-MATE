import { contextBridge, ipcRenderer } from 'electron'
import {
  ActiveReactionPayload,
  ActiveWindowInfo,
  AppSettings,
  IPC_CHANNELS,
  MemeMateAPI,
  ReactionEvent
} from '@shared/types'

function subscribe<T>(channel: string, cb: (payload: T) => void): () => void {
  const listener = (_event: Electron.IpcRendererEvent, data: T): void => cb(data)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const api: MemeMateAPI = {
  listMemes: () => ipcRenderer.invoke(IPC_CHANNELS.MEMES_LIST),
  createMeme: (input) => ipcRenderer.invoke(IPC_CHANNELS.MEMES_CREATE, input),
  updateMeme: (input) => ipcRenderer.invoke(IPC_CHANNELS.MEMES_UPDATE, input),
  deleteMeme: (id) => ipcRenderer.invoke(IPC_CHANNELS.MEMES_DELETE, id),
  pickMemeFile: () => ipcRenderer.invoke(IPC_CHANNELS.MEMES_PICK_FILE),
  pickSoundFile: () => ipcRenderer.invoke(IPC_CHANNELS.MEMES_PICK_SOUND),
  openMemesFolder: () => ipcRenderer.invoke(IPC_CHANNELS.MEMES_OPEN_FOLDER),
  syncAssetsFolder: () => ipcRenderer.invoke(IPC_CHANNELS.MEMES_SYNC_ASSETS),

  getSettings: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET),
  updateSettings: (patch) => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_UPDATE, patch),
  setAiApiKey: (apiKey) => ipcRenderer.invoke(IPC_CHANNELS.AI_SET_KEY, apiKey),
  clearAiApiKey: () => ipcRenderer.invoke(IPC_CHANNELS.AI_CLEAR_KEY),
  getStatus: () => ipcRenderer.invoke(IPC_CHANNELS.STATUS_GET),
  onSettingsChanged: (cb) => subscribe<AppSettings>(IPC_CHANNELS.SETTINGS_CHANGED, cb),

  triggerReaction: (event) => ipcRenderer.invoke(IPC_CHANNELS.REACTION_TRIGGER, event),
  testMeme: (memeId) => ipcRenderer.invoke(IPC_CHANNELS.REACTION_TEST, memeId),
  onDisplayReaction: (cb) => subscribe<ActiveReactionPayload>(IPC_CHANNELS.REACTION_DISPLAY, cb),
  onTriggerFromMain: (cb) => subscribe<ReactionEvent>(IPC_CHANNELS.REACTION_FROM_MAIN, cb),

  showMascot: () => ipcRenderer.invoke(IPC_CHANNELS.MASCOT_SHOW),
  hideMascot: () => ipcRenderer.invoke(IPC_CHANNELS.MASCOT_HIDE),
  toggleMascot: () => ipcRenderer.invoke(IPC_CHANNELS.MASCOT_TOGGLE),
  moveMascotBy: (dx, dy) => ipcRenderer.invoke(IPC_CHANNELS.MASCOT_MOVE_BY, dx, dy),
  roamMascotBy: (dx) => ipcRenderer.invoke(IPC_CHANNELS.MASCOT_ROAM_BY, dx),
  moveCatTowardCorner: (stepX, stepY) => ipcRenderer.invoke(IPC_CHANNELS.MASCOT_TO_CORNER, stepX, stepY),
  persistMascotPosition: () => ipcRenderer.invoke(IPC_CHANNELS.MASCOT_PERSIST_POS),
  openControlPanel: (tab) => ipcRenderer.invoke(IPC_CHANNELS.PANEL_OPEN, tab),
  onNavigateTab: (cb) => subscribe<string>(IPC_CHANNELS.PANEL_NAVIGATE, cb),

  onActiveWindow: (cb) => subscribe<ActiveWindowInfo>(IPC_CHANNELS.MONITOR_ACTIVE_WINDOW, cb),

  sendChatMessage: (req) => ipcRenderer.invoke(IPC_CHANNELS.AI_CHAT, req),

  openExternalUrl: (url) => ipcRenderer.invoke(IPC_CHANNELS.OPEN_EXTERNAL, url)
}

contextBridge.exposeInMainWorld('memeMate', api)
