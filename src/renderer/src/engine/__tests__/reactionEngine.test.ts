import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, MemeRecord } from '@shared/types'
import { CooldownManager } from '../cooldownManager'
import { EventDetector } from '../eventDetector'
import { ReactionEngine } from '../reactionEngine'

function makeMeme(overrides: Partial<MemeRecord> = {}): MemeRecord {
  return {
    id: 'm1',
    name: 'Aayein',
    file: 'confused/aayein.gif',
    fileUrl: 'mememate://memes/confused/aayein.gif',
    category: 'confused',
    triggers: ['unexpected_event', 'manual'],
    caption: 'Bhai AAYEIN?!',
    duration: 5000,
    cooldown: 120000,
    enabled: true,
    isDefault: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides
  }
}

describe('CooldownManager', () => {
  it('enforces minimum global gap between reactions', () => {
    const cm = new CooldownManager()
    expect(cm.canFireGlobal(1000, 30000)).toBe(true)
    cm.record('m1', 1000)
    expect(cm.canFireGlobal(15000, 30000)).toBe(false)
    expect(cm.canFireGlobal(31000, 30000)).toBe(true)
  })

  it('tracks per-meme cooldown and consecutive repeats', () => {
    const cm = new CooldownManager()
    cm.record('m1', 1000)
    expect(cm.isConsecutiveRepeat('m1')).toBe(true)
    expect(cm.isConsecutiveRepeat('m2')).toBe(false)
    expect(cm.canFireMeme('m1', 60000, 30000)).toBe(false)
    expect(cm.canFireMeme('m1', 60000, 61000)).toBe(true)
  })
})

describe('ReactionEngine', () => {
  it('blocks automatic reactions during fullscreen, DND, pause, and cooldowns', () => {
    const engine = new ReactionEngine()
    const memes = [makeMeme({ id: 'd1', triggers: ['distraction_detected'] })]
    const event = {
      trigger: 'distraction_detected' as const,
      priority: 4 as const,
      source: 'monitor' as const,
      timestamp: 10000
    }

    expect(engine.evaluate(event, memes, { ...DEFAULT_SETTINGS, doNotDisturb: true }, null).shown).toBe(false)
    expect(engine.evaluate(event, memes, { ...DEFAULT_SETTINGS, paused: true }, null).shown).toBe(false)
    expect(
      engine.evaluate(event, memes, DEFAULT_SETTINGS, {
        processName: 'game',
        title: 'Game',
        isFullscreen: true,
        timestamp: 10000
      }).shown
    ).toBe(false)

    // Allowed when active
    const first = engine.evaluate(event, memes, DEFAULT_SETTINGS, null)
    expect(first.shown).toBe(true)

    // Blocked by 30s global gap immediately after
    const second = engine.evaluate({ ...event, timestamp: 15000 }, memes, DEFAULT_SETTINGS, null)
    expect(second.shown).toBe(false)
  })

  it('prefers imported memes over placeholders and avoids consecutive repeats', () => {
    const engine = new ReactionEngine()
    const memes = [
      makeMeme({ id: 'placeholder', file: '', fileUrl: null, triggers: ['random_click'] }),
      makeMeme({ id: 'real1', triggers: ['random_click'] }),
      makeMeme({ id: 'real2', triggers: ['random_click'] })
    ]

    const first = engine.evaluate(
      { trigger: 'random_click', priority: 1, source: 'manual', timestamp: 1000 },
      memes,
      DEFAULT_SETTINGS,
      null
    )
    expect(first.shown).toBe(true)
    expect(first.reaction?.meme.id).not.toBe('placeholder')

    const second = engine.evaluate(
      { trigger: 'random_click', priority: 1, source: 'manual', timestamp: 2000 },
      memes,
      DEFAULT_SETTINGS,
      null
    )
    expect(second.shown).toBe(true)
    expect(second.reaction?.meme.id).not.toBe(first.reaction?.meme.id)
    expect(second.reaction?.meme.id).not.toBe('placeholder')
  })

  it('respects disabled triggers for automatic events', () => {
    const engine = new ReactionEngine()
    const memes = [makeMeme({ triggers: ['idle_activity'] })]
    const res = engine.evaluate(
      { trigger: 'idle_activity', priority: 5, source: 'idle', timestamp: 5000 },
      memes,
      { ...DEFAULT_SETTINGS, disabledTriggers: ['idle_activity'] },
      null
    )
    expect(res.shown).toBe(false)
  })
})

describe('EventDetector', () => {
  it('detects possible distraction only during focus modes when monitoring is enabled', () => {
    const detector = new EventDetector()
    const ytWindow = {
      processName: 'chrome',
      title: 'Funny Cat Video - YouTube',
      isFullscreen: false,
      timestamp: 100000
    }

    // Monitoring off -> no event
    expect(detector.detectFromWindow(ytWindow, { ...DEFAULT_SETTINGS, currentMode: 'studying', activityMonitoring: false })).toBeNull()

    // Idle mode -> no distraction event
    expect(detector.detectFromWindow(ytWindow, { ...DEFAULT_SETTINGS, currentMode: 'idle', activityMonitoring: true })).toBeNull()

    // Studying mode + monitoring on -> triggers distraction_detected
    const event = detector.detectFromWindow(ytWindow, { ...DEFAULT_SETTINGS, currentMode: 'studying', activityMonitoring: true })
    expect(event?.trigger).toBe('distraction_detected')
    expect(event?.context?.appLabel).toBe('YouTube (Browser)')

    // Duplicate spam suppressed within 3 min window
    expect(
      detector.detectFromWindow(
        { ...ytWindow, timestamp: 120000 },
        { ...DEFAULT_SETTINGS, currentMode: 'studying', activityMonitoring: true }
      )
    ).toBeNull()
  })
})
