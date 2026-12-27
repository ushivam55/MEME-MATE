import { BrowserWindow, screen, shell } from 'electron'
import { join } from 'path'
import { AppSettings } from '@shared/types'

function loadRendererPage(win: BrowserWindow, page: 'index.html' | 'mascot.html'): void {
  if (process.env.ELECTRON_RENDERER_URL) {
    const base = process.env.ELECTRON_RENDERER_URL.replace(/\/+$/, '')
    void win.loadURL(`${base}/${page}`)
  } else {
    void win.loadFile(join(__dirname, '..', 'renderer', page))
  }
}

export class WindowManager {
  private mainWindow: BrowserWindow | null = null
  private mascotWindow: BrowserWindow | null = null
  private isQuitting = false

  public setQuitting(value: boolean): void {
    this.isQuitting = value
  }

  public getMainWindow(): BrowserWindow | null {
    return this.mainWindow && !this.mainWindow.isDestroyed() ? this.mainWindow : null
  }

  public getMascotWindow(): BrowserWindow | null {
    return this.mascotWindow && !this.mascotWindow.isDestroyed() ? this.mascotWindow : null
  }

  public createMainWindow(): BrowserWindow {
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      this.mainWindow.show()
      this.mainWindow.focus()
      return this.mainWindow
    }

    const win = new BrowserWindow({
      width: 1180,
      height: 780,
      minWidth: 920,
      minHeight: 620,
      show: false,
      title: 'MEME.MATE — Control Panel',
      backgroundColor: '#0a0a0f',
      autoHideMenuBar: true,
      webPreferences: {
        preload: join(__dirname, '..', 'preload', 'index.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        webSecurity: true
      }
    })

    win.webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('https://')) {
        void shell.openExternal(url)
      }
      return { action: 'deny' }
    })

    win.on('ready-to-show', () => {
      win.show()
    })

    win.on('close', (e) => {
      if (!this.isQuitting) {
        e.preventDefault()
        win.hide()
      }
    })

    win.on('closed', () => {
      this.mainWindow = null
    })

    loadRendererPage(win, 'index.html')
    this.mainWindow = win
    return win
  }

  public getMascotWindowDims(mascotSize: number): { width: number; height: number } {
    const clamped = Math.max(140, Math.min(280, Math.round(mascotSize)))
    return {
      width: clamped + 116,
      height: clamped + 260
    }
  }

  private clampToWorkArea(x: number, y: number, width: number, height: number): { x: number; y: number } {
    const display = screen.getDisplayNearestPoint({ x: Math.round(x), y: Math.round(y) })
    const wa = display.workArea
    const minX = wa.x - Math.floor(width * 0.25)
    const maxX = wa.x + wa.width - Math.floor(width * 0.75)
    const minY = wa.y
    const maxY = wa.y + wa.height - Math.floor(height * 0.55)
    return {
      x: Math.round(Math.max(minX, Math.min(maxX, x))),
      y: Math.round(Math.max(minY, Math.min(maxY, y)))
    }
  }

  public createMascotWindow(settings: AppSettings): BrowserWindow {
    if (this.mascotWindow && !this.mascotWindow.isDestroyed()) {
      return this.mascotWindow
    }

    const { width, height } = this.getMascotWindowDims(settings.mascotSize)
    const primary = screen.getPrimaryDisplay().workArea
    const defaultPos = {
      x: primary.x + primary.width - width - 16,
      y: primary.y + primary.height - height - 12
    }
    const rawPos = settings.mascotPosition ?? defaultPos
    const pos = this.clampToWorkArea(rawPos.x, rawPos.y, width, height)

    const win = new BrowserWindow({
      width,
      height,
      x: pos.x,
      y: pos.y,
      show: false,
      transparent: true,
      frame: false,
      resizable: false,
      maximizable: false,
      minimizable: false,
      skipTaskbar: true,
      hasShadow: false,
      alwaysOnTop: settings.mascotAlwaysOnTop,
      focusable: true,
      title: 'MEME.MATE Mascot',
      webPreferences: {
        preload: join(__dirname, '..', 'preload', 'index.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        webSecurity: true
      }
    })

    if (settings.mascotAlwaysOnTop) {
      win.setAlwaysOnTop(true, 'floating')
    }

    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))

    win.on('ready-to-show', () => {
      if (settings.mascotVisible) {
        win.showInactive()
      }
    })

    win.on('closed', () => {
      this.mascotWindow = null
    })

    loadRendererPage(win, 'mascot.html')
    this.mascotWindow = win
    return win
  }

  public applyMascotSettings(settings: AppSettings): void {
    const win = this.getMascotWindow()
    if (!win) return
    win.setAlwaysOnTop(settings.mascotAlwaysOnTop, settings.mascotAlwaysOnTop ? 'floating' : 'normal')
    const { width, height } = this.getMascotWindowDims(settings.mascotSize)
    const [cx, cy] = win.getPosition()
    const [cw, ch] = win.getSize()
    if (cw !== width || ch !== height) {
      const clamped = this.clampToWorkArea(cx + (cw - width), cy + (ch - height), width, height)
      win.setBounds({ x: clamped.x, y: clamped.y, width, height })
    }
    if (settings.mascotVisible) {
      if (!win.isVisible()) win.showInactive()
    } else if (win.isVisible()) {
      win.hide()
    }
  }

  public moveMascotBy(dx: number, dy: number): void {
    const win = this.getMascotWindow()
    if (!win) return
    const [x, y] = win.getPosition()
    const [w, h] = win.getSize()
    const next = this.clampToWorkArea(x + dx, y + dy, w, h)
    win.setPosition(next.x, next.y, false)
  }

  public roamMascotBy(dx: number): { moved: boolean; hitEdge: 'left' | 'right' | null } {
    const win = this.getMascotWindow()
    if (!win || !win.isVisible()) return { moved: false, hitEdge: null }
    const [x, y] = win.getPosition()
    const [w] = win.getSize()
    const display = screen.getDisplayNearestPoint({ x: Math.round(x + w / 2), y: Math.round(y) })
    const wa = display.workArea
    const minX = wa.x + 8
    const maxX = wa.x + wa.width - w - 8
    const targetX = Math.round(x + dx)

    if (targetX <= minX) {
      win.setPosition(minX, y, false)
      return { moved: x !== minX, hitEdge: 'left' }
    }
    if (targetX >= maxX) {
      win.setPosition(maxX, y, false)
      return { moved: x !== maxX, hitEdge: 'right' }
    }
    win.setPosition(targetX, y, false)
    return { moved: targetX !== x, hitEdge: null }
  }

  public moveCatTowardCorner(stepX: number, stepY: number): { arrived: boolean } {
    const win = this.getMascotWindow()
    if (!win || !win.isVisible()) return { arrived: true }
    const [x, y] = win.getPosition()
    const [w, h] = win.getSize()
    const display = screen.getDisplayNearestPoint({ x: Math.round(x + w / 2), y: Math.round(y + h / 2) })
    const wa = display.workArea
    const targetX = wa.x + wa.width - w - 12
    const targetY = wa.y + wa.height - h - 4

    const dx = targetX - x
    const dy = targetY - y
    const nextX = Math.abs(dx) <= stepX ? targetX : x + Math.sign(dx) * stepX
    const nextY = Math.abs(dy) <= stepY ? targetY : y + Math.sign(dy) * stepY
    win.setPosition(Math.round(nextX), Math.round(nextY), false)

    const arrived = Math.abs(targetX - nextX) <= 2 && Math.abs(targetY - nextY) <= 2
    return { arrived }
  }

  public getMascotPosition(): { x: number; y: number } | null {
    const win = this.getMascotWindow()
    if (!win) return null
    const [x, y] = win.getPosition()
    return { x, y }
  }

  public showMascot(): void {
    const win = this.getMascotWindow()
    if (win && !win.isVisible()) {
      win.showInactive()
    }
  }

  public hideMascot(): void {
    const win = this.getMascotWindow()
    if (win && win.isVisible()) {
      win.hide()
    }
  }

  public openControlPanel(tab?: string): void {
    const win = this.createMainWindow()
    if (win.isMinimized()) win.restore()
    win.show()
    win.focus()
    if (tab) {
      win.webContents.send('panel:navigate', tab)
    }
  }

  public broadcast(channel: string, payload: unknown): void {
    const main = this.getMainWindow()
    if (main) main.webContents.send(channel, payload)
    const mascot = this.getMascotWindow()
    if (mascot) mascot.webContents.send(channel, payload)
  }
}
