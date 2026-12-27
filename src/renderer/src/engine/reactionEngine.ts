import {
  ActiveReactionPayload,
  ActiveWindowInfo,
  AppSettings,
  MemeRecord,
  ReactionEvent
} from '@shared/types'
import { CooldownManager } from './cooldownManager'

export interface EvaluationResult {
  shown: boolean
  reason?: string
  reaction?: ActiveReactionPayload
}

export class ReactionEngine {
  private cooldowns: CooldownManager

  constructor(cooldowns = new CooldownManager()) {
    this.cooldowns = cooldowns
  }

  public getCooldownManager(): CooldownManager {
    return this.cooldowns
  }

  public evaluate(
    event: ReactionEvent,
    memes: MemeRecord[],
    settings: AppSettings,
    activeWindow: ActiveWindowInfo | null
  ): EvaluationResult {
    const now = event.timestamp || Date.now()
    const isManual = event.source === 'manual' || Boolean(event.memeId)

    // Explicit manual meme test bypasses automatic protections (still respects DND only if not forced)
    if (event.memeId) {
      const target = memes.find((m) => m.id === event.memeId)
      if (!target) {
        return { shown: false, reason: 'Meme not found.' }
      }
      const payload: ActiveReactionPayload = {
        meme: target,
        caption: target.caption,
        reason: event.reason ?? 'Manual test',
        trigger: event.trigger,
        priority: 1,
        triggeredAt: now
      }
      this.cooldowns.record(target.id, now)
      return { shown: true, reaction: payload }
    }

    // Protections for automatic reactions
    if (!isManual) {
      if (!settings.autoReactions) {
        return { shown: false, reason: 'Auto-reactions are disabled.' }
      }
      if (settings.paused) {
        return { shown: false, reason: 'Companion is paused.' }
      }
      if (settings.doNotDisturb) {
        return { shown: false, reason: 'Do Not Disturb mode is active.' }
      }
      if (settings.respectFullscreen && activeWindow?.isFullscreen) {
        return { shown: false, reason: 'Suppressed during full-screen application.' }
      }
      if (settings.disabledTriggers.includes(event.trigger)) {
        return { shown: false, reason: `Trigger "${event.trigger}" is disabled.` }
      }
      if (!event.bypassCooldown && !this.cooldowns.canFireGlobal(now, settings.minReactionGapMs)) {
        const waitSec = Math.ceil(this.cooldowns.remainingGlobalMs(now, settings.minReactionGapMs) / 1000)
        return { shown: false, reason: `Global cooldown active (${waitSec}s left).` }
      }
    }

    // Filter enabled memes matching the trigger
    let candidates = memes.filter(
      (m) => m.enabled && m.triggers.includes(event.trigger)
    )

    // Fallback: for random click / manual if none explicitly tagged, pick any enabled meme
    if (candidates.length === 0 && isManual) {
      candidates = memes.filter((m) => m.enabled)
    }

    if (candidates.length === 0) {
      return { shown: false, reason: `No enabled memes match trigger "${event.trigger}".` }
    }

    // Prefer memes that have actual imported image/GIF assets over empty metadata placeholders
    const withAssets = candidates.filter((m) => Boolean(m.fileUrl))
    if (withAssets.length > 0) {
      candidates = withAssets
    }

    // Respect per-meme cooldown for automatic reactions
    if (!isManual && !event.bypassCooldown) {
      const offCooldown = candidates.filter((m) => this.cooldowns.canFireMeme(m.id, m.cooldown, now))
      if (offCooldown.length === 0) {
        return { shown: false, reason: 'All matching memes are on cooldown.' }
      }
      candidates = offCooldown
    }

    // Avoid repeating the exact same meme consecutively when alternatives exist
    if (candidates.length > 1) {
      const nonRepeat = candidates.filter((m) => !this.cooldowns.isConsecutiveRepeat(m.id))
      if (nonRepeat.length > 0) {
        candidates = nonRepeat
      }
    }

    const chosen = candidates[Math.floor(Math.random() * candidates.length)]
    const payload: ActiveReactionPayload = {
      meme: chosen,
      caption: this.personalizeCaption(chosen, event, settings),
      reason: event.reason,
      trigger: event.trigger,
      priority: event.priority,
      triggeredAt: now
    }

    this.cooldowns.record(chosen.id, now)
    return { shown: true, reaction: payload }
  }

  private personalizeCaption(
    meme: MemeRecord,
    event: ReactionEvent,
    settings: AppSettings
  ): string {
    if (meme.caption?.trim()) {
      if (event.trigger === 'distraction_detected' && event.context?.appLabel && settings.savageIntensity >= 3) {
        return `${meme.caption} (${event.context.appLabel}?)`
      }
      return meme.caption
    }
    if (event.context?.appLabel) {
      return `${event.context.appLabel} khul gaya bhai?`
    }
    return meme.name
  }
}
