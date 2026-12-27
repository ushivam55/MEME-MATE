import React, { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  LayoutDashboard,
  Library,
  Settings as SettingsIcon
} from 'lucide-react'
import { AppSettings, CompanionStatus, DEFAULT_SETTINGS, MemeRecord, TriggerType } from '@shared/types'
import { ControlPanel } from './components/ControlPanel'
import { MemeManager } from './components/MemeManager'
import { ActivityRulesPanel } from './components/ActivityRulesPanel'
import { SettingsPanel } from './components/SettingsPanel'

type Tab = 'dashboard' | 'memes' | 'rules' | 'settings'

export default function App() {
  const [tab, setTab] = useState<Tab>('dashboard')
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [memes, setMemes] = useState<MemeRecord[]>([])
  const [status, setStatus] = useState<CompanionStatus | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const notify = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev))
    }, 3200)
  }, [])

  const refreshData = useCallback(async () => {
    const [loadedSettings, loadedMemes, loadedStatus] = await Promise.all([
      window.memeMate.getSettings(),
      window.memeMate.listMemes(),
      window.memeMate.getStatus()
    ])
    setSettings(loadedSettings)
    setMemes(loadedMemes)
    setStatus(loadedStatus)
  }, [])

  useEffect(() => {
    void refreshData()

    const unsubSettings = window.memeMate.onSettingsChanged((next) => {
      setSettings(next)
    })

    const unsubNav = window.memeMate.onNavigateTab((target) => {
      if (['dashboard', 'memes', 'rules', 'settings'].includes(target)) {
        setTab(target as Tab)
      }
    })

    const unsubWindow = window.memeMate.onActiveWindow((info) => {
      setStatus((prev) => (prev ? { ...prev, activeWindow: info } : prev))
    })

    return () => {
      unsubSettings()
      unsubNav()
      unsubWindow()
    }
  }, [refreshData])

  const handleUpdateSettings = async (patch: Partial<AppSettings>) => {
    const next = await window.memeMate.updateSettings(patch)
    setSettings(next)
    const nextStatus = await window.memeMate.getStatus()
    setStatus(nextStatus)
  }

  const handleTriggerManual = async (trigger: TriggerType, label: string) => {
    const res = await window.memeMate.triggerReaction({
      trigger,
      priority: 1,
      source: 'manual',
      reason: label,
      bypassCooldown: true,
      timestamp: Date.now()
    })
    if (res.shown && res.reaction) {
      notify(`Triggered "${res.reaction.meme.name}" — ${res.reaction.caption}`)
    } else {
      notify(res.reason ?? 'No matching meme found.')
    }
  }

  const dotClass = settings.doNotDisturb ? 'dnd' : settings.paused ? 'paused' : ''

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">M</div>
          <div>
            <div className="brand-title">MEME.MATE</div>
            <div className="brand-tag">v1.0 MVP · Desi Edition</div>
          </div>
        </div>

        <nav className="nav-list">
          <button
            className={`nav-item ${tab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setTab('dashboard')}
          >
            <LayoutDashboard size={17} /> Control Panel
          </button>
          <button
            className={`nav-item ${tab === 'memes' ? 'active' : ''}`}
            onClick={() => setTab('memes')}
          >
            <Library size={17} /> Meme Manager
            <span className="nav-badge">{memes.length}</span>
          </button>
          <button
            className={`nav-item ${tab === 'rules' ? 'active' : ''}`}
            onClick={() => setTab('rules')}
          >
            <Activity size={17} /> Activity Rules
          </button>
          <button
            className={`nav-item ${tab === 'settings' ? 'active' : ''}`}
            onClick={() => setTab('settings')}
          >
            <SettingsIcon size={17} /> Settings
          </button>
        </nav>

        <div className="sidebar-status">
          <div className="status-row">
            <span className={`status-dot ${dotClass}`} />
            <span>
              {settings.doNotDisturb
                ? 'Do Not Disturb'
                : settings.paused
                  ? 'Paused'
                  : 'Online & Ready'}
            </span>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
            Mascot: {settings.mascotVisible ? 'Visible on desktop' : 'Hidden'} · Mode:{' '}
            <strong style={{ color: 'var(--text-secondary)' }}>{settings.currentMode}</strong>
          </div>
        </div>
      </aside>

      <main className="main-content">
        {tab === 'dashboard' && (
          <ControlPanel
            settings={settings}
            status={status}
            memes={memes}
            onUpdateSettings={handleUpdateSettings}
            onTriggerManual={handleTriggerManual}
            onNavigate={(next) => setTab(next as Tab)}
          />
        )}

        {tab === 'memes' && (
          <MemeManager
            memes={memes}
            onRefresh={refreshData}
            onNotify={notify}
          />
        )}

        {tab === 'rules' && (
          <ActivityRulesPanel
            settings={settings}
            status={status}
            onUpdateSettings={handleUpdateSettings}
            onNotify={notify}
          />
        )}

        {tab === 'settings' && (
          <SettingsPanel
            settings={settings}
            status={status}
            onUpdateSettings={handleUpdateSettings}
            onNotify={notify}
          />
        )}
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
