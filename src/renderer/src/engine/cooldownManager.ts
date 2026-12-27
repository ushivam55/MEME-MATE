export class CooldownManager {
  private lastGlobalReactionAt: number | null = null
  private lastMemeId: string | null = null
  private memeCooldowns = new Map<string, number>()

  public getLastGlobalReactionAt(): number | null {
    return this.lastGlobalReactionAt
  }

  public getLastMemeId(): string | null {
    return this.lastMemeId
  }

  public canFireGlobal(now: number, minGapMs: number): boolean {
    if (this.lastGlobalReactionAt === null) return true
    return now - this.lastGlobalReactionAt >= minGapMs
  }

  public remainingGlobalMs(now: number, minGapMs: number): number {
    if (this.lastGlobalReactionAt === null) return 0
    return Math.max(0, minGapMs - (now - this.lastGlobalReactionAt))
  }

  public canFireMeme(memeId: string, cooldownMs: number, now: number): boolean {
    const last = this.memeCooldowns.get(memeId)
    if (last === undefined) return true
    return now - last >= cooldownMs
  }

  public isConsecutiveRepeat(memeId: string): boolean {
    return this.lastMemeId === memeId
  }

  public record(memeId: string, now: number): void {
    this.lastGlobalReactionAt = now
    this.lastMemeId = memeId
    this.memeCooldowns.set(memeId, now)
  }

  public reset(): void {
    this.lastGlobalReactionAt = null
    this.lastMemeId = null
    this.memeCooldowns.clear()
  }
}
