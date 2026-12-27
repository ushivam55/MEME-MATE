import { ActiveWindowInfo, AppSettings, MonitoredAppRule, ReactionEvent, UserMode } from '@shared/types'

export class EventDetector {
  private lastDistractionKey: string | null = null
  private distractionDetectedAt = 0

  public matchAppRule(info: ActiveWindowInfo, rules: MonitoredAppRule[]): MonitoredAppRule | null {
    const proc = info.processName.toLowerCase()
    const title = info.title.toLowerCase()

    // Prefer more specific rules (those with titleMatch) first
    const ordered = [...rules].filter((r) => r.enabled).sort((a, b) => {
      const aScore = a.titleMatch?.trim() ? 1 : 0
      const bScore = b.titleMatch?.trim() ? 1 : 0
      return bScore - aScore
    })

    for (const rule of ordered) {
      const procMatch = rule.processMatch.trim().toLowerCase()
      if (!procMatch) continue
      const matchesProcess = proc === procMatch || proc.includes(procMatch)
      if (!matchesProcess) continue

      const titleMatch = rule.titleMatch?.trim().toLowerCase()
      if (titleMatch && !title.includes(titleMatch)) continue
      return rule
    }
    return null
  }

  /**
   * Converts an active window update into an optional ReactionEvent.
   * Note: We do NOT assume opening an app proves distraction; we phrase it
   * as a *possible* distraction only while in a focus mode (studying/coding/working).
   */
  public detectFromWindow(info: ActiveWindowInfo, settings: AppSettings): ReactionEvent | null {
    if (!settings.activityMonitoring) return null

    const rule = this.matchAppRule(info, settings.monitoredApps)
    const isFocusMode: boolean =
      settings.currentMode === 'studying' ||
      settings.currentMode === 'coding' ||
      settings.currentMode === 'working'

    if (rule && rule.role === 'entertainment' && isFocusMode) {
      const key = `${settings.currentMode}:${rule.id}`
      const now = info.timestamp || Date.now()
      // Avoid firing repeatedly while user stays on the exact same app window
      if (this.lastDistractionKey === key && now - this.distractionDetectedAt < 180000) {
        return null
      }
      this.lastDistractionKey = key
      this.distractionDetectedAt = now
      return {
        trigger: 'distraction_detected',
        priority: 4,
        source: 'monitor',
        reason: `Possible distraction: ${rule.label} opened during ${settings.currentMode} mode`,
        context: {
          mode: settings.currentMode,
          appLabel: rule.label
        },
        timestamp: now
      }
    }

    if (rule && rule.role === 'focus') {
      this.lastDistractionKey = null
    }

    return null
  }

  public createManualModeEvent(mode: UserMode): ReactionEvent | null {
    const now = Date.now()
    switch (mode) {
      case 'studying':
        return { trigger: 'mode_studying', priority: 1, source: 'manual', reason: 'Switched to Studying mode', context: { mode }, timestamp: now }
      case 'coding':
        return { trigger: 'mode_coding', priority: 1, source: 'manual', reason: 'Switched to Coding mode', context: { mode }, timestamp: now }
      case 'working':
        return { trigger: 'mode_working', priority: 1, source: 'manual', reason: 'Switched to Working mode', context: { mode }, timestamp: now }
      case 'break':
        return { trigger: 'mode_break', priority: 1, source: 'manual', reason: 'Taking a break', context: { mode }, timestamp: now }
      case 'bored':
        return { trigger: 'feeling_bored', priority: 1, source: 'manual', reason: 'Feeling bored', context: { mode }, timestamp: now }
      default:
        return null
    }
  }
}
