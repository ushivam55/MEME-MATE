import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActiveReactionPayload,
  AppSettings,
  CatBehavior,
  CatColor,
  MemeRecord
} from '@shared/types'
import { DesktopCat } from './DesktopCat'

const CAT_BEHAVIOR_POOL: Array<{ state: CatBehavior; weight: number; minMs: number; maxMs: number }> = [
  { state: 'idle', weight: 30, minMs: 4000, maxMs: 7500 },
  { state: 'walking', weight: 28, minMs: 3500, maxMs: 7000 },
  { state: 'grooming', weight: 14, minMs: 4000, maxMs: 6500 },
  { state: 'curious', weight: 12, minMs: 3500, maxMs: 6000 },
  { state: 'stretching', weight: 8, minMs: 3200, maxMs: 5200 },
  { state: 'playing', weight: 8, minMs: 2800, maxMs: 4600 }
]

const BEHAVIOR_LABELS: Record<CatBehavior, string> = {
  idle: 'Chilling',
  walking: 'Strolling',
  going_to_corner: 'Heading to bed...',
  sleeping: 'Napping...',
  grooming: 'Grooming',
  stretching: 'Big stretch!',
  curious: 'Watching you',
  playing: 'Zoomies!',
  happy: 'Purring ♥',
  angry: 'Hiss!! Grumpy!'
}

const CAT_COLOR_SWATCHES: Array<{ id: CatColor; bg: string; label: string }> = [
  { id: 'ginger', bg: '#f59e42', label: 'Ginger Desi' },
  { id: 'tuxedo', bg: '#2d3142', label: 'Tuxedo' },
  { id: 'calico', bg: '#fcf2e3', label: 'Calico' },
  { id: 'black', bg: '#252837', label: 'Void Black' },
  { id: 'white', bg: '#f6f8fd', label: 'Snowy White' }
]

function pickNextBehavior(current: CatBehavior, allowWalk: boolean): { state: CatBehavior; duration: number } {
  const pool = CAT_BEHAVIOR_POOL.filter((item) => {
    if (!allowWalk && item.state === 'walking') return false
    return item.state !== current || current === 'idle'
  })
  const total = pool.reduce((sum, item) => sum + item.weight, 0)
  let r = Math.random() * total
  for (const item of pool) {
    r -= item.weight
    if (r <= 0) {
      return {
        state: item.state,
        duration: item.minMs + Math.random() * (item.maxMs - item.minMs)
      }
    }
  }
  return { state: 'idle', duration: 5000 }
}

export const FloatingMascot: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [activeReaction, setActiveReaction] = useState<ActiveReactionPayload | null>(null)
  const [lastMeme, setLastMeme] = useState<MemeRecord | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  const [catBehavior, setCatBehavior] = useState<CatBehavior>('idle')
  const [catFacing, setCatFacing] = useState<'left' | 'right'>('left')

  const dragStateRef = useRef<{
    active: boolean
    moved: boolean
    lastX: number
    lastY: number
  }>({ active: false, moved: false, lastX: 0, lastY: 0 })

  const reactionTimerRef = useRef<number | null>(null)
  const behaviorTimerRef = useRef<number | null>(null)
  const moodTimerRef = useRef<number | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const settingsRef = useRef<AppSettings | null>(null)
  const facingRef = useRef<'left' | 'right'>('left')
  const lastInteractionRef = useRef<number>(Date.now())
  const cornerSleepActiveRef = useRef(false)
  const manualMoodLockRef = useRef(false)
  const pokeTimesRef = useRef<number[]>([])

  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  useEffect(() => {
    facingRef.current = catFacing
  }, [catFacing])

  const markInteraction = useCallback((wakeIfSleeping = true) => {
    lastInteractionRef.current = Date.now()
    if (wakeIfSleeping && cornerSleepActiveRef.current) {
      cornerSleepActiveRef.current = false
      setCatBehavior('stretching')
    }
  }, [])

  const triggerAngryMood = useCallback((durationMs = 4200) => {
    manualMoodLockRef.current = true
    cornerSleepActiveRef.current = false
    setCatBehavior('angry')
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current)
    moodTimerRef.current = window.setTimeout(() => {
      manualMoodLockRef.current = false
      setCatBehavior('idle')
    }, durationMs)
  }, [])

  const dismissReaction = useCallback(() => {
    if (reactionTimerRef.current) {
      window.clearTimeout(reactionTimerRef.current)
      reactionTimerRef.current = null
    }
    setActiveReaction(null)
  }, [])

  // Initial load + IPC subscriptions
  useEffect(() => {
    const loadInitial = async () => {
      const [loadedSettings, loadedMemes] = await Promise.all([
        window.memeMate.getSettings(),
        window.memeMate.listMemes()
      ])
      setSettings(loadedSettings)
      const withFile = loadedMemes.find((m) => m.enabled && Boolean(m.fileUrl))
      setLastMeme(withFile ?? loadedMemes.find((m) => m.enabled) ?? loadedMemes[0] ?? null)
    }

    void loadInitial()

    const unsubSettings = window.memeMate.onSettingsChanged((next) => {
      setSettings(next)
    })

    const unsubReaction = window.memeMate.onDisplayReaction((payload: ActiveReactionPayload) => {
      markInteraction(false)
      cornerSleepActiveRef.current = false
      setMenuOpen(false)
      setActiveReaction(payload)
      setLastMeme(payload.meme)

      // Cat reacts matching the meme's mood!
      if (
        payload.meme.category === 'angry' ||
        payload.trigger === 'repeated_error' ||
        payload.trigger === 'repeated_mistake' ||
        payload.trigger === 'build_failed'
      ) {
        setCatBehavior('angry')
      } else if (payload.trigger === 'task_completed' || payload.trigger === 'build_succeeded') {
        setCatBehavior('happy')
      } else if (payload.trigger === 'distraction_detected' || payload.trigger === 'unexpected_event') {
        setCatBehavior('curious')
      } else {
        setCatBehavior('playing')
      }

      const curSettings = settingsRef.current
      if (curSettings?.soundEnabled && payload.meme.soundUrl) {
        try {
          if (audioRef.current) {
            audioRef.current.pause()
            audioRef.current.currentTime = 0
          }
          const audio = new Audio(payload.meme.soundUrl)
          audio.volume = Math.max(0, Math.min(1, curSettings.soundVolume))
          audioRef.current = audio
          void audio.play().catch(() => {
            // Ignore autoplay restriction errors
          })
        } catch {
          // Ignore sound playback failures
        }
      }

      if (reactionTimerRef.current) window.clearTimeout(reactionTimerRef.current)
      const duration = Math.max(2200, payload.meme.duration || 5000)
      reactionTimerRef.current = window.setTimeout(() => {
        setActiveReaction(null)
        setCatBehavior('idle')
      }, duration)
    })

    return () => {
      unsubSettings()
      unsubReaction()
      if (reactionTimerRef.current) window.clearTimeout(reactionTimerRef.current)
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current)
    }
  }, [markInteraction])

  const isCatMode =
    (settings?.memeDisplayMode ?? 'on_trigger_only') === 'on_trigger_only' &&
    (settings?.catEnabled ?? true)

  // Idle inactivity monitor -> walks to bottom-right corner & sleeps!
  useEffect(() => {
    if (!isCatMode) return
    const timer = window.setInterval(() => {
      if (isDragging || menuOpen || activeReaction || manualMoodLockRef.current || cornerSleepActiveRef.current) {
        return
      }
      const sleepAfter = Math.max(15000, settingsRef.current?.catSleepAfterMs ?? 45000)
      if (Date.now() - lastInteractionRef.current >= sleepAfter) {
        cornerSleepActiveRef.current = true
        setCatFacing('right')
        setCatBehavior('going_to_corner')
      }
    }, 2000)
    return () => window.clearInterval(timer)
  }, [isCatMode, isDragging, menuOpen, activeReaction])

  // Actually walk toward the bottom-right corner, then curl up and sleep!
  useEffect(() => {
    if (!isCatMode || catBehavior !== 'going_to_corner' || isDragging || menuOpen || activeReaction) {
      return
    }
    let cancelled = false
    setCatFacing('right')
    const timer = window.setInterval(() => {
      if (cancelled) return
      void window.memeMate.moveCatTowardCorner(4.5, 3.5).then((res) => {
        if (cancelled) return
        if (res.arrived) {
          setCatFacing('left')
          setCatBehavior('sleeping')
          void window.memeMate.persistMascotPosition()
        }
      })
    }, 45)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [isCatMode, catBehavior, isDragging, menuOpen, activeReaction])

  // Natural real-life cat behavior scheduler (only when awake & not heading to corner)
  useEffect(() => {
    if (
      !isCatMode ||
      isDragging ||
      menuOpen ||
      activeReaction ||
      catBehavior === 'going_to_corner' ||
      catBehavior === 'sleeping' ||
      manualMoodLockRef.current
    ) {
      if (behaviorTimerRef.current) {
        window.clearTimeout(behaviorTimerRef.current)
        behaviorTimerRef.current = null
      }
      return
    }

    const scheduleNext = (current: CatBehavior) => {
      if (behaviorTimerRef.current) window.clearTimeout(behaviorTimerRef.current)
      const next = pickNextBehavior(current, settingsRef.current?.catRoamEnabled ?? true)
      if (next.state === 'walking' && Math.random() < 0.45) {
        setCatFacing((prev) => (prev === 'left' ? 'right' : 'left'))
      }
      behaviorTimerRef.current = window.setTimeout(() => {
        if (!manualMoodLockRef.current && !cornerSleepActiveRef.current) {
          setCatBehavior(next.state)
        }
        scheduleNext(next.state)
      }, next.duration)
    }

    scheduleNext(catBehavior)
    return () => {
      if (behaviorTimerRef.current) {
        window.clearTimeout(behaviorTimerRef.current)
        behaviorTimerRef.current = null
      }
    }
  }, [isCatMode, settings?.catRoamEnabled, isDragging, menuOpen, activeReaction, catBehavior])

  // Real desktop horizontal roaming while walking
  useEffect(() => {
    const shouldRoam =
      isCatMode &&
      (settings?.catRoamEnabled ?? true) &&
      catBehavior === 'walking' &&
      !isDragging &&
      !menuOpen &&
      !activeReaction &&
      !cornerSleepActiveRef.current

    if (!shouldRoam) return

    let cancelled = false
    const timer = window.setInterval(() => {
      if (cancelled) return
      const step = facingRef.current === 'left' ? -3 : 3
      void window.memeMate.roamMascotBy(step).then((res) => {
        if (cancelled) return
        if (res.hitEdge === 'left') setCatFacing('right')
        if (res.hitEdge === 'right') setCatFacing('left')
      })
    }, 55)

    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [catBehavior, settings?.catRoamEnabled, isCatMode, isDragging, menuOpen, activeReaction])

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return
    if (e.button !== 0) return
    markInteraction(true)
    dragStateRef.current = {
      active: true,
      moved: false,
      lastX: e.screenX,
      lastY: e.screenY
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current
    if (!state.active) return
    const dx = e.screenX - state.lastX
    const dy = e.screenY - state.lastY
    if (!state.moved && Math.abs(dx) + Math.abs(dy) < 4) return
    state.moved = true
    state.lastX = e.screenX
    state.lastY = e.screenY
    if (dx > 1) setCatFacing('right')
    if (dx < -1) setCatFacing('left')
    setIsDragging(true)
    setMenuOpen(false)
    void window.memeMate.moveMascotBy(dx, dy)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current
    if (!state.active) return
    state.active = false
    setIsDragging(false)
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      // Ignore release errors
    }

    if (state.moved) {
      void window.memeMate.persistMascotPosition()
    } else {
      // Rapid triple-poke makes the cat grumpy & angry!
      const now = Date.now()
      pokeTimesRef.current = [...pokeTimesRef.current.filter((t) => now - t < 1800), now]
      if (pokeTimesRef.current.length >= 3) {
        pokeTimesRef.current = []
        setMenuOpen(false)
        triggerAngryMood(4500)
        return
      }
      manualMoodLockRef.current = false
      setMenuOpen((prev) => !prev)
    }
  }

  const petTheCat = () => {
    markInteraction(true)
    setMenuOpen(false)
    manualMoodLockRef.current = true
    setCatBehavior('happy')
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current)
    moodTimerRef.current = window.setTimeout(() => {
      manualMoodLockRef.current = false
      setCatBehavior('idle')
    }, 3800)
  }

  const annoyTheCat = () => {
    markInteraction(true)
    setMenuOpen(false)
    triggerAngryMood(4800)
  }

  const sendToCornerNap = () => {
    setMenuOpen(false)
    manualMoodLockRef.current = false
    cornerSleepActiveRef.current = true
    setCatFacing('right')
    setCatBehavior('going_to_corner')
  }

  const toggleRoaming = async () => {
    markInteraction(true)
    setMenuOpen(false)
    if (!settings) return
    await window.memeMate.updateSettings({ catRoamEnabled: !settings.catRoamEnabled })
  }

  const triggerRandom = async () => {
    markInteraction(true)
    setMenuOpen(false)
    await window.memeMate.triggerReaction({
      trigger: 'random_click',
      priority: 1,
      source: 'manual',
      reason: 'Mascot clicked',
      timestamp: Date.now()
    })
  }

  const triggerTaskDone = async () => {
    markInteraction(true)
    setMenuOpen(false)
    await window.memeMate.triggerReaction({
      trigger: 'task_completed',
      priority: 2,
      source: 'manual',
      reason: 'Task completed!',
      timestamp: Date.now()
    })
  }

  const togglePause = async () => {
    markInteraction(true)
    setMenuOpen(false)
    if (!settings) return
    await window.memeMate.updateSettings({ paused: !settings.paused })
  }

  const changeCatColor = async (color: CatColor) => {
    markInteraction(true)
    await window.memeMate.updateSettings({ catColor: color })
  }

  const mascotSize = Math.max(140, Math.min(280, settings?.mascotSize ?? 190))

  return (
    <div className="mascot-stage">
      {/* Triggered Meme Popup (ONLY visible when a reaction triggers!) */}
      {isCatMode && activeReaction && (
        <div className="meme-popup-card">
          <div className="caption-bubble reacting">{activeReaction.caption}</div>
          <div
            className="meme-popup-media"
            style={{ width: mascotSize, height: Math.round(mascotSize * 0.85) }}
          >
            {activeReaction.meme.fileUrl ? (
              <img src={activeReaction.meme.fileUrl} alt={activeReaction.meme.name} draggable={false} />
            ) : (
              <div className="meme-popup-placeholder">
                <div className="meme-popup-title">{activeReaction.meme.name}</div>
                <div className="meme-popup-sub">
                  Drop meme file in <strong>assets/memes/{activeReaction.meme.category}/</strong> or import in Meme Manager
                </div>
              </div>
            )}
            <button className="meme-dismiss-btn" title="Dismiss meme" onClick={dismissReaction}>
              ×
            </button>
          </div>
        </div>
      )}

      {/* Quick Interaction Menu */}
      {menuOpen && (
        <div
          className="mascot-menu"
          style={{ bottom: isCatMode ? Math.round(mascotSize * 0.72) : mascotSize + 18 }}
          onClick={(e) => e.stopPropagation()}
        >
          {isCatMode && (
            <>
              <button className="mascot-menu-btn" onClick={petTheCat}>
                🐾 Pet the Cat
              </button>
              <button className="mascot-menu-btn" onClick={annoyTheCat}>
                💢 Annoy Cat (Angry!)
              </button>
              <button className="mascot-menu-btn" onClick={sendToCornerNap}>
                💤 Sleep in Corner
              </button>
              <button className="mascot-menu-btn" onClick={() => void toggleRoaming()}>
                {settings?.catRoamEnabled ? '🛑 Pause Roaming' : '🚶 Let Cat Roam'}
              </button>
              <div className="color-dots-row" title="Switch cat coat color">
                {CAT_COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.id}
                    type="button"
                    className={`color-dot-btn ${settings?.catColor === swatch.id ? 'active' : ''}`}
                    style={{ background: swatch.bg }}
                    title={swatch.label}
                    onClick={() => void changeCatColor(swatch.id)}
                  />
                ))}
              </div>
              <div className="mascot-menu-sep" />
            </>
          )}
          <button className="mascot-menu-btn" onClick={() => void triggerRandom()}>
            🎭 Trigger Meme Reaction
          </button>
          <button className="mascot-menu-btn" onClick={() => void triggerTaskDone()}>
            🎉 Task Completed!
          </button>
          <div className="mascot-menu-sep" />
          <button
            className="mascot-menu-btn"
            onClick={() => {
              setMenuOpen(false)
              void window.memeMate.openControlPanel('memes')
            }}
          >
            🗂️ Import / Manage Memes
          </button>
          <button
            className="mascot-menu-btn"
            onClick={() => {
              setMenuOpen(false)
              void window.memeMate.openControlPanel('dashboard')
            }}
          >
            ⚙️ Open Control Panel
          </button>
          <button className="mascot-menu-btn" onClick={() => void togglePause()}>
            {settings?.paused ? '▶️ Resume Reactions' : '⏸️ Pause Reactions'}
          </button>
          <button
            className="mascot-menu-btn"
            onClick={() => {
              setMenuOpen(false)
              void window.memeMate.hideMascot()
            }}
          >
            🙈 Hide Pet
          </button>
        </div>
      )}

      {/* Default Mode: Living Real-Life Desktop Cat */}
      {isCatMode ? (
        <div
          className={`cat-hitbox ${isDragging ? 'dragging' : ''}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onMouseEnter={() => {
            if (catBehavior !== 'sleeping' && catBehavior !== 'going_to_corner') {
              lastInteractionRef.current = Date.now()
            }
          }}
          onDoubleClick={petTheCat}
          title="Drag to move · Click for menu · Double-click to pet · Triple-click to annoy"
        >
          <DesktopCat
            color={settings?.catColor ?? 'ginger'}
            behavior={isDragging ? 'curious' : catBehavior}
            facing={catFacing}
            size={mascotSize}
            label={menuOpen ? undefined : BEHAVIOR_LABELS[catBehavior]}
          />
          {(settings?.doNotDisturb || settings?.paused) && (
            <span className="cat-status-badge">
              {settings.doNotDisturb ? 'DND' : 'PAUSED'}
            </span>
          )}
        </div>
      ) : (
        <>
          {activeReaction?.caption && !menuOpen && (
            <div className="caption-bubble reacting">{activeReaction.caption}</div>
          )}
          <div
            className={`mascot-frame ${isDragging ? 'dragging' : ''} ${activeReaction ? 'reacting' : ''}`}
            style={{ width: mascotSize, height: mascotSize }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            title="Drag to move · Click for menu"
          >
            {(activeReaction?.meme ?? lastMeme)?.fileUrl ? (
              <img
                src={(activeReaction?.meme ?? lastMeme)!.fileUrl!}
                alt={(activeReaction?.meme ?? lastMeme)!.name}
                draggable={false}
              />
            ) : (
              <div className="mascot-placeholder">
                <div className="mascot-placeholder-title">
                  {(activeReaction?.meme ?? lastMeme)?.name ?? 'MEME.MATE'}
                </div>
                <div className="mascot-placeholder-sub">
                  Import your Indian meme PNG/GIF in Meme Manager!
                </div>
              </div>
            )}
            <button
              className="mascot-close-btn"
              title="Hide mascot"
              onClick={(e) => {
                e.stopPropagation()
                void window.memeMate.hideMascot()
              }}
            >
              ×
            </button>
          </div>
        </>
      )}
    </div>
  )
}
