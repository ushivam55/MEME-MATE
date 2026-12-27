import React, { useState } from 'react'
import { Plus, ShieldCheck, Trash2 } from 'lucide-react'
import {
  AppSettings,
  CompanionStatus,
  MonitoredAppRule,
  TRIGGER_OPTIONS,
  TriggerType
} from '@shared/types'

interface Props {
  settings: AppSettings
  status: CompanionStatus | null
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>
  onNotify: (msg: string) => void
}

export const ActivityRulesPanel: React.FC<Props> = ({
  settings,
  status,
  onUpdateSettings,
  onNotify
}) => {
  const [label, setLabel] = useState('')
  const [processMatch, setProcessMatch] = useState('')
  const [titleMatch, setTitleMatch] = useState('')
  const [role, setRole] = useState<MonitoredAppRule['role']>('entertainment')

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!label.trim() || !processMatch.trim()) return
    const nextRule: MonitoredAppRule = {
      id: `rule_${Date.now()}`,
      label: label.trim(),
      processMatch: processMatch.trim().toLowerCase().replace(/\.exe$/i, ''),
      titleMatch: titleMatch.trim() || undefined,
      role,
      enabled: true
    }
    await onUpdateSettings({ monitoredApps: [...settings.monitoredApps, nextRule] })
    setLabel('')
    setProcessMatch('')
    setTitleMatch('')
    onNotify(`Added rule for "${nextRule.label}".`)
  }

  const toggleRule = async (id: string) => {
    const next = settings.monitoredApps.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    await onUpdateSettings({ monitoredApps: next })
  }

  const removeRule = async (id: string) => {
    const next = settings.monitoredApps.filter((r) => r.id !== id)
    await onUpdateSettings({ monitoredApps: next })
    onNotify('Removed monitoring rule.')
  }

  const toggleTriggerDisabled = async (trigger: TriggerType) => {
    const cur = settings.disabledTriggers
    const next = cur.includes(trigger) ? cur.filter((t) => t !== trigger) : [...cur, trigger]
    await onUpdateSettings({ disabledTriggers: next })
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Activity Rules & Triggers</h1>
          <p className="page-subtitle">
            Configure Level 2 Windows app detection and individual reaction triggers. Privacy first — zero keylogging or screenshots.
          </p>
        </div>
        <div className="header-actions">
          <span className={`pill ${settings.activityMonitoring ? 'pill-green' : 'pill-amber'}`}>
            {settings.activityMonitoring ? 'Monitoring Enabled' : 'Monitoring Paused'}
          </span>
        </div>
      </div>

      <div className="two-col" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-title">
            <ShieldCheck size={16} color="#22c55e" /> Level 2: Windows App Detection
          </div>

          <div className="toggle-row">
            <div>
              <div className="toggle-label">Enable Active Window Monitoring</div>
              <div className="toggle-desc">
                Checks only foreground process name, window title, and fullscreen state.
              </div>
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
              <div className="toggle-label">Never Interrupt Fullscreen Apps</div>
              <div className="toggle-desc">Automatically suppresses popups during games or presentations</div>
            </div>
            <button
              type="button"
              className={`switch ${settings.respectFullscreen ? 'on' : ''}`}
              onClick={() =>
                void onUpdateSettings({ respectFullscreen: !settings.respectFullscreen })
              }
            />
          </div>

          <div style={{ marginTop: 12, padding: 10, borderRadius: 8, background: 'var(--bg-input)', border: '1px solid var(--border)', fontSize: 12 }}>
            <div style={{ color: 'var(--text-muted)', marginBottom: 2 }}>Last detected foreground window:</div>
            {status?.activeWindow ? (
              <div>
                <strong>{status.activeWindow.processName || 'unknown'}</strong>
                {status.activeWindow.title ? ` — ${status.activeWindow.title.slice(0, 70)}` : ''}
                {status.activeWindow.isFullscreen && (
                  <span className="pill pill-purple" style={{ marginLeft: 8 }}>Fullscreen</span>
                )}
              </div>
            ) : (
              <span style={{ color: 'var(--text-secondary)' }}>
                {status?.isMonitoringSupported
                  ? 'Enable monitoring to inspect active configured apps.'
                  : 'Active window polling is supported on Windows 10/11.'}
              </span>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-title">Add Monitored Application</div>
          <form onSubmit={(e) => void handleAddRule(e)} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label className="field">
                <span className="field-label">Display Label</span>
                <input
                  className="input"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. Netflix (Chrome)"
                />
              </label>
              <label className="field">
                <span className="field-label">Process Name</span>
                <input
                  className="input"
                  value={processMatch}
                  onChange={(e) => setProcessMatch(e.target.value)}
                  placeholder="e.g. chrome, spotify, code"
                />
              </label>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 10 }}>
              <label className="field">
                <span className="field-label">Window Title Contains (optional)</span>
                <input
                  className="input"
                  value={titleMatch}
                  onChange={(e) => setTitleMatch(e.target.value)}
                  placeholder="e.g. youtube, instagram"
                />
              </label>
              <label className="field">
                <span className="field-label">Role</span>
                <select
                  className="select"
                  value={role}
                  onChange={(e) => setRole(e.target.value as MonitoredAppRule['role'])}
                >
                  <option value="entertainment">Entertainment</option>
                  <option value="focus">Focus / Work</option>
                  <option value="neutral">Neutral</option>
                </select>
              </label>
            </div>
            <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>
              <Plus size={14} /> Add Rule
            </button>
          </form>
        </div>
      </div>

      {/* Configured Apps List */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title">Configured Apps ({settings.monitoredApps.length})</div>
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
          Opening an entertainment app during <strong>Studying</strong>, <strong>Coding</strong>, or <strong>Working</strong> mode triggers a gentle “possible distraction” meme — never assumed as fact.
        </p>
        <div className="rule-list">
          {settings.monitoredApps.map((rule) => (
            <div key={rule.id} className="rule-row">
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>{rule.label}</div>
                {rule.titleMatch && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Title matches: “{rule.titleMatch}”</div>
                )}
              </div>
              <code style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{rule.processMatch}</code>
              <span
                className={`pill ${
                  rule.role === 'entertainment'
                    ? 'pill-amber'
                    : rule.role === 'focus'
                      ? 'pill-green'
                      : 'pill-purple'
                }`}
              >
                {rule.role}
              </span>
              <button
                type="button"
                className={`switch ${rule.enabled ? 'on' : ''}`}
                onClick={() => void toggleRule(rule.id)}
              />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => void removeRule(rule.id)}
                title="Remove rule"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Trigger Enable/Disable Switches */}
      <div className="card">
        <div className="card-title">Enable / Disable Individual Triggers</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '4px 20px' }}>
          {TRIGGER_OPTIONS.map((t) => {
            const isDisabled = settings.disabledTriggers.includes(t.id)
            return (
              <div key={t.id} className="toggle-row">
                <div>
                  <div className="toggle-label">
                    {t.label} <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>P{t.priority}</span>
                  </div>
                  <div className="toggle-desc">{t.description}</div>
                </div>
                <button
                  type="button"
                  className={`switch ${!isDisabled ? 'on' : ''}`}
                  onClick={() => void toggleTriggerDisabled(t.id)}
                />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
