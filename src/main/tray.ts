import { Menu, Tray, nativeImage } from 'electron'
import { AppSettings } from '@shared/types'

/**
 * Generates a simple 16x16 monochrome-accented tray icon buffer (pure PNG/RGBA data).
 * This is strictly a tiny OS tray indicator icon — NOT a mascot image or generated meme artwork.
 */
function createTrayIcon() {
  const size = 16
  const buf = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4
      const dx = x - 7.5
      const dy = y - 7.5
      const r = Math.sqrt(dx * dx + dy * dy)
      if (r <= 6.8) {
        // Vibrant amber-orange pill badge with dark "M" stripe
        const isBorder = r > 5.7
        const isM =
          y >= 4 &&
          y <= 11 &&
          (x === 4 || x === 11 || (y <= 7 && ((x === 5 && y === 5) || (x === 10 && y === 5) || (x === 6 && y === 6) || (x === 9 && y === 6) || ((x === 7 || x === 8) && y === 7))))
        if (isBorder) {
          buf[idx] = 249
          buf[idx + 1] = 115
          buf[idx + 2] = 22
          buf[idx + 3] = 255
        } else if (isM) {
          buf[idx] = 255
          buf[idx + 1] = 255
          buf[idx + 2] = 255
          buf[idx + 3] = 255
        } else {
          buf[idx] = 24
          buf[idx + 1] = 24
          buf[idx + 2] = 32
          buf[idx + 3] = 255
        }
      } else {
        buf[idx + 3] = 0
      }
    }
  }
  return nativeImage.createFromBitmap(buf, { width: size, height: size })
}

export interface TrayCallbacks {
  onOpenPanel: (tab?: string) => void
  onToggleMascot: () => void
  onTogglePause: () => void
  onToggleDnd: () => void
  onRandomReaction: () => void
  onQuit: () => void
}

export class AppTray {
  private tray: Tray | null = null
  private callbacks: TrayCallbacks

  constructor(callbacks: TrayCallbacks) {
    this.callbacks = callbacks
  }

  public init(settings: AppSettings): void {
    if (this.tray) return
    this.tray = new Tray(createTrayIcon())
    this.tray.setToolTip('MEME.MATE — Your desktop meme bully')
    this.tray.on('click', () => this.callbacks.onOpenPanel())
    this.updateMenu(settings)
  }

  public updateMenu(settings: AppSettings): void {
    if (!this.tray) return
    const menu = Menu.buildFromTemplate([
      { label: 'MEME.MATE v1.0', enabled: false },
      { type: 'separator' },
      { label: 'Open Control Panel', click: () => this.callbacks.onOpenPanel('dashboard') },
      { label: 'Meme Manager', click: () => this.callbacks.onOpenPanel('memes') },
      { label: 'Activity Rules', click: () => this.callbacks.onOpenPanel('rules') },
      { type: 'separator' },
      {
        label: settings.mascotVisible ? 'Hide Mascot' : 'Show Mascot',
        click: () => this.callbacks.onToggleMascot()
      },
      {
        label: 'Random Reaction',
        click: () => this.callbacks.onRandomReaction()
      },
      {
        label: 'Pause Auto-Reactions',
        type: 'checkbox',
        checked: settings.paused,
        click: () => this.callbacks.onTogglePause()
      },
      {
        label: 'Do Not Disturb',
        type: 'checkbox',
        checked: settings.doNotDisturb,
        click: () => this.callbacks.onToggleDnd()
      },
      { type: 'separator' },
      { label: 'Quit MEME.MATE', click: () => this.callbacks.onQuit() }
    ])
    this.tray.setContextMenu(menu)
  }

  public destroy(): void {
    this.tray?.destroy()
    this.tray = null
  }
}
