import React from 'react'
import {
  BookOpen,
  Briefcase,
  Code2,
  Coffee,
  Eye,
  EyeOff,
  Plus,
  Sparkles,
  Trophy,
  Zap,
  AlertTriangle,
  Meh
} from 'lucide-react'
import {
  AppSettings,
  CompanionStatus,
  MemeRecord,
  TriggerType,
  UserMode
} from '@shared/types'

interface Props {
  settings: AppSettings
  status: CompanionStatus | null
  memes: MemeRecord[]
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>
  onTriggerManual: (trigger: TriggerType, label: string) => Promise<void>
  onNavigate: (tab: string) => void
}

const MODE_OPTIONS: Array<{ id: UserMode; label: string; icon: React.ReactNode }> = [
  { id: 'studying', label: 'Studying', icon: <BookOpen size={15} /> },
  { id: 'coding', label: 'Coding', icon: <Code2 size={15} /> },
  { id: 'working', label: 'Working', icon: <Briefcase size={15} /> },
  { id: 'break', label: 'Taking a Break', icon: <Coffee size={15} /> },
  { id: 'bored', label: 'Feeling Bored', icon: <Meh size={15} /> },
  { id: 'idle', label: 'Chill / Idle', icon: <Sparkles size={15} /> }
]

const SAVAGE_LABELS = ['Gentle Dost', 'Light Teasing', 'Desi Sarcasm', 'Full Roast', 'Maximum Bully 💀']

export const ControlPanel: React.FC<Props> = ({
  settings,
  status,
  memes,
  onUpdateSettings,
  onTriggerManual,
  onNavigate
}) => {
  const importedCount = memes.filter((m) => Boolean(m.fileUrl)).length
  const enabledCount = memes.filter((m) => m.enabled).length
  const statusLabel = settings.doNotDisturb
    ? 'Do Not Disturb'
    : settings.paused
      ? 'Paused'
      : settings.autoReactions
        ? 'Active & Judging'
        : 'Manual Only'

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Control Panel</h1>
          <p className="page-subtitle">
            Your desktop. Your memes. Your personal bully. — Control reactions, modes, and savage intensity.
          </p>
        </div>
        <div className="header-actions">
          <button
            className="btn btn-secondary"
            onClick={() => void window.memeMate.toggleMascot()}
          >
            {settings.mascotVisible ? <EyeOff size={15} /> : <Eye size={15} />}
            {settings.mascotVisible ? 'Hide Mascot' : 'Show Mascot'}
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => void onTriggerManual('random_click', 'Test Reaction')}
          >
            <Zap size={15} /> Test Reaction
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('memes')}>
            <Plus size={15} /> Add Meme
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Companion Status</span>
          <span className="stat-value" style={{ fontSize: 18 }}>
            {statusLabel}
          </span>
          <span className="stat-hint">
            Mode: <strong style={{ color: 'var(--text-primary)' }}>{settings.currentMode}</strong>
          </span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Meme Collection</span>
          <span className="stat-value">{memes.length}</span>
          <span className="stat-hint">
            {importedCount} real files · {enabledCount} enabled
          </span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Savage Intensity</span>
          <span className="stat-value">{settings.savageIntensity}/5</span>
          <span className="stat-hint">{SAVAGE_LABELS[settings.savageIntensity - 1]}</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Activity Detection</span>
          <span className="stat-value" style={{ fontSize: 18 }}>
            {settings.activityMonitoring ? 'Monitoring' : 'Off'}
          </span>
          <span className="stat-hint">
            {settings.activityMonitoring && status?.activeWindow
              ? status.activeWindow.processName || 'Waiting...'
              : 'Opt-in only · No keylogging'}
          </span>
        </div>
      </div>

      <div className="two-col">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Quick Mode Selector (Level 1 Manual Events) */}
          <div className="card">
            <div className="card-title">Manual Mode (Level 1 Events)</div>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 12 }}>
              Tell MEME.MATE what you’re doing — switches trigger instant Hinglish reactions and power distraction rules.
            </p>
            <div className="mode-grid">
              {MODE_OPTIONS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`mode-pill ${settings.currentMode === m.id ? 'active' : ''}`}
                  onClick={() => void onUpdateSettings({ currentMode: m.id })}
                >
                  {m.icon}
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Instant Event Triggers */}
          <div className="card">
            <div className="card-title">Instant Reactions</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
              <button
                className="btn btn-secondary"
                onClick={() => void onTriggerManual('task_completed', 'Task Completed')}
              >
                <Trophy size={15} color="#22c55e" /> Task Completed
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => void onTriggerManual('repeated_error', 'Coding Error')}
              >
                <AlertTriangle size={15} color="#ef4444" /> Emotional Damage
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => void onTriggerManual('unexpected_event', 'Aayein?!')}
              >
                <Zap size={15} color="#f59e0b" /> Unexpected (Aayein)
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => void onTriggerManual('distraction_detected', 'Side Eye')}
              >
                <Eye size={15} color="#a855f7" /> Side Eye Alert
              </button>
            </div>
          </div>

          {/* Personality Slider */}
          <div className="card">
            <div className="card-title">Savage Intensity</div>
            <div className="slider-wrap">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, color: 'var(--accent-hover)' }}>
                  {SAVAGE_LABELS[settings.savageIntensity - 1]}
                </span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Level {settings.savageIntensity} / 5
                </span>
              </div>
              <input
                type="range"
                className="slider"
                min={1}
                max={5}
                step={1}
                value={settings.savageIntensity}
                onChange={(e) => void onUpdateSettings({ savageIntensity: Number(e.target.value) })}
              />
              <div className="slider-labels">
                <span>1 · Gentle</span>
                <span>3 · Desi Sarcasm</span>
                <span>5 · Full Bully</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Toggles & Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-title">Quick Controls</div>

            <div className="toggle-row">
              <div>
                <div className="toggle-label">Auto-Reactions</div>
                <div className="toggle-desc">Rule-based reactions with cooldown protections</div>
              </div>
              <button
                type="button"
                className={`switch ${settings.autoReactions ? 'on' : ''}`}
                onClick={() => void onUpdateSettings({ autoReactions: !settings.autoReactions })}
              />
            </div>

            <div className="toggle-row">
              <div>
                <div className="toggle-label">Activity Monitoring</div>
                <div className="toggle-desc">Detect configured Windows apps (opt-in only)</div>
              </div>
              <button
                type="button"
                className={`switch ${settings.activityMonitoring ? 'on' : ''}`}
                onClick={() =>
                  void onUpdateSettings({ activityMonitoring: !settings.activityMonitoring })
                }
              />
            </div>

            <div className="toggle-row">
              <div>
                <div className="toggle-label">Do Not Disturb</div>
                <div className="toggle-desc">Silence all automatic meme popups</div>
              </div>
              <button
                type="button"
                className={`switch ${settings.doNotDisturb ? 'on' : ''}`}
                onClick={() => void onUpdateSettings({ doNotDisturb: !settings.doNotDisturb })}
              />
            </div>

            <div className="toggle-row">
              <div>
                <div className="toggle-label">Pause Companion</div>
                <div className="toggle-desc">Temporarily pause automatic checks</div>
              </div>
              <button
                type="button"
                className={`switch ${settings.paused ? 'on' : ''}`}
                onClick={() => void onUpdateSettings({ paused: !settings.paused })}
              />
            </div>

            <div className="toggle-row">
              <div>
                <div className="toggle-label">Cat Idle Mode (Memes on Trigger Only)</div>
                <div className="toggle-desc">Show the roaming cat normally; pop memes only when triggered</div>
              </div>
              <button
                type="button"
                className={`switch ${settings.memeDisplayMode === 'on_trigger_only' ? 'on' : ''}`}
                onClick={() =>
                  void onUpdateSettings({
                    memeDisplayMode:
                      settings.memeDisplayMode === 'on_trigger_only' ? 'always' : 'on_trigger_only',
                    catEnabled: settings.memeDisplayMode !== 'on_trigger_only'
                  })
                }
              />
            </div>

            <div className="toggle-row">
              <div>
                <div className="toggle-label">Floating Pet Visible</div>
                <div className="toggle-desc">Always-on-top draggable desktop window</div>
              </div>
              <button
                type="button"
                className={`switch ${settings.mascotVisible ? 'on' : ''}`}
                onClick={() => void onUpdateSettings({ mascotVisible: !settings.mascotVisible })}
              />
            </div>
          </div>

          <div className="card">
            <div className="card-title">Shortcuts</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="btn btn-secondary" onClick={() => onNavigate('memes')}>
                Open Meme Manager
              </button>
              <button className="btn btn-secondary" onClick={() => onNavigate('rules')}>
                Activity Rules & Triggers
              </button>
              <button className="btn btn-secondary" onClick={() => onNavigate('settings')}>
                Cat & App Settings
              </button>
            </div>
          </div>

          {importedCount === 0 && (
            <div className="notice-box">
              <strong>Real memes not imported yet!</strong> Per MVP guidelines, MEME.MATE ships with metadata placeholders only — head to{' '}
              <strong>Meme Manager</strong> to import your own existing Indian meme PNG, JPG, WEBP, or GIF files.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
