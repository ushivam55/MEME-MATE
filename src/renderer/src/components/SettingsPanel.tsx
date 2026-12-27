import React from 'react'
import { FolderOpen } from 'lucide-react'
import { AppSettings, CatColor, CompanionStatus, MemeDisplayMode } from '@shared/types'

const CAT_COLORS: Array<{ id: CatColor; label: string; hex: string }> = [
  { id: 'ginger', label: 'Ginger Desi', hex: '#f59e42' },
  { id: 'tuxedo', label: 'Tuxedo', hex: '#2d3142' },
  { id: 'calico', label: 'Calico', hex: '#fcf2e3' },
  { id: 'black', label: 'Void Black', hex: '#252837' },
  { id: 'white', label: 'Snowy White', hex: '#f6f8fd' }
]

interface Props {
  settings: AppSettings
  status: CompanionStatus | null
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>
  onNotify: (msg: string) => void
}

export const SettingsPanel: React.FC<Props> = ({ settings, status, onUpdateSettings }) => {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings & Preferences</h1>
          <p className="page-subtitle">
            Customize your desktop cat, idle corner sleep timer, cooldowns, sound effects, and startup options.
          </p>
        </div>
        <div className="header-actions">
          <button
            className="btn btn-secondary"
            onClick={() => void window.memeMate.openMemesFolder()}
          >
            <FolderOpen size={15} /> Open Local Memes Folder
          </button>
        </div>
      </div>

      <div className="two-col" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-title">Desktop Cat Pet & Appearance</div>

          <label className="field" style={{ marginBottom: 12 }}>
            <span className="field-label">Display Mode</span>
            <select
              className="select"
              value={settings.memeDisplayMode}
              onChange={(e) =>
                void onUpdateSettings({
                  memeDisplayMode: e.target.value as MemeDisplayMode,
                  catEnabled: e.target.value === 'on_trigger_only'
                })
              }
            >
              <option value="on_trigger_only">Desktop Cat idle · Show meme ONLY on trigger (Recommended)</option>
              <option value="always">Always show meme card</option>
            </select>
          </label>

          {settings.memeDisplayMode === 'on_trigger_only' && (
            <>
              <div className="field" style={{ marginBottom: 12 }}>
                <span className="field-label">Cat Coat Color (All contrast-tuned)</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {CAT_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`chip ${settings.catColor === c.id ? 'active' : ''}`}
                      onClick={() => void onUpdateSettings({ catColor: c.id })}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      <span
                        style={{
                          width: 11,
                          height: 11,
                          borderRadius: '50%',
                          background: c.hex,
                          border: '1px solid rgba(255,255,255,0.35)'
                        }}
                      />
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field" style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="field-label">Walk to Corner & Sleep After Idle</span>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {Math.round((settings.catSleepAfterMs ?? 45000) / 1000)}s
                  </span>
                </div>
                <input
                  type="range"
                  className="slider"
                  min={15000}
                  max={300000}
                  step={5000}
                  value={settings.catSleepAfterMs ?? 45000}
                  onChange={(e) => void onUpdateSettings({ catSleepAfterMs: Number(e.target.value) })}
                />
              </div>

              <div className="toggle-row" style={{ marginBottom: 8 }}>
                <div>
                  <div className="toggle-label">Cat Auto-Roaming</div>
                  <div className="toggle-desc">Strolls left & right along your screen edge when awake</div>
                </div>
                <button
                  type="button"
                  className={`switch ${settings.catRoamEnabled ? 'on' : ''}`}
                  onClick={() => void onUpdateSettings({ catRoamEnabled: !settings.catRoamEnabled })}
                />
              </div>
            </>
          )}

          <div className="field" style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="field-label">Pet / Meme Size</span>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{settings.mascotSize}px</span>
            </div>
            <input
              type="range"
              className="slider"
              min={140}
              max={280}
              step={10}
              value={settings.mascotSize}
              onChange={(e) => void onUpdateSettings({ mascotSize: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-title">Reactions, Audio & System</div>

          <div className="field" style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="field-label">Minimum Gap Between Auto Reactions</span>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {Math.round(settings.minReactionGapMs / 1000)}s
              </span>
            </div>
            <input
              type="range"
              className="slider"
              min={15000}
              max={300000}
              step={5000}
              value={settings.minReactionGapMs}
              onChange={(e) => void onUpdateSettings({ minReactionGapMs: Number(e.target.value) })}
            />
          </div>

          <div className="toggle-row">
            <div>
              <div className="toggle-label">Always on Top</div>
              <div className="toggle-desc">Keep the desktop cat above other windows</div>
            </div>
            <button
              type="button"
              className={`switch ${settings.mascotAlwaysOnTop ? 'on' : ''}`}
              onClick={() => void onUpdateSettings({ mascotAlwaysOnTop: !settings.mascotAlwaysOnTop })}
            />
          </div>

          <div className="toggle-row">
            <div>
              <div className="toggle-label">Launch on Windows Startup</div>
              <div className="toggle-desc">Start MEME.MATE automatically after signing in (packaged build)</div>
            </div>
            <button
              type="button"
              className={`switch ${settings.launchOnStartup ? 'on' : ''}`}
              onClick={() => void onUpdateSettings({ launchOnStartup: !settings.launchOnStartup })}
            />
          </div>

          <div className="toggle-row">
            <div>
              <div className="toggle-label">Sound Effects</div>
              <div className="toggle-desc">Play attached meme sound clips on reactions</div>
            </div>
            <button
              type="button"
              className={`switch ${settings.soundEnabled ? 'on' : ''}`}
              onClick={() => void onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            />
          </div>

          {settings.soundEnabled && (
            <div className="field" style={{ marginTop: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="field-label">Volume</span>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {Math.round(settings.soundVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                className="slider"
                min={0}
                max={1}
                step={0.05}
                value={settings.soundVolume}
                onChange={(e) => void onUpdateSettings({ soundVolume: Number(e.target.value) })}
              />
            </div>
          )}
        </div>
      </div>

      {status?.memesDir && (
        <div className="card" style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-muted)' }}>
          Local meme storage: <code>{status.memesDir}</code>
        </div>
      )}
    </div>
  )
}
