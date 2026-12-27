import React from 'react'
import { Edit3, ImagePlus, Play, Trash2, Volume2 } from 'lucide-react'
import { MEME_CATEGORIES, MemeRecord, TRIGGER_OPTIONS } from '@shared/types'

interface Props {
  memes: MemeRecord[]
  onToggleEnabled: (meme: MemeRecord) => void
  onTest: (meme: MemeRecord) => void
  onEdit: (meme: MemeRecord) => void
  onDelete: (meme: MemeRecord) => void
}

const catMap = Object.fromEntries(MEME_CATEGORIES.map((c) => [c.id, c]))
const triggerLabelMap = Object.fromEntries(TRIGGER_OPTIONS.map((t) => [t.id, t.label]))

export const MemeGallery: React.FC<Props> = ({
  memes,
  onToggleEnabled,
  onTest,
  onEdit,
  onDelete
}) => {
  if (memes.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-muted)' }}>
        No memes match your current filter. Click <strong>Add Meme</strong> to import your own PNG/JPG/WEBP/GIF!
      </div>
    )
  }

  return (
    <div className="meme-grid">
      {memes.map((meme) => {
        const cat = catMap[meme.category]
        return (
          <div key={meme.id} className={`meme-card ${meme.enabled ? '' : 'disabled'}`}>
            <div className="meme-preview">
              {meme.fileUrl ? (
                <img src={meme.fileUrl} alt={meme.name} />
              ) : (
                <button
                  type="button"
                  className="meme-placeholder"
                  onClick={() => onEdit(meme)}
                  title="Click to import an existing meme file"
                >
                  <ImagePlus size={22} />
                  <span>Placeholder entry</span>
                  <span style={{ color: 'var(--accent-hover)', fontWeight: 600 }}>
                    Click to import image/GIF
                  </span>
                </button>
              )}

              <span
                className="cat-badge"
                style={{ color: cat?.accent ?? '#fff', borderColor: `${cat?.accent ?? '#fff'}55` }}
              >
                {cat?.label ?? meme.category}
              </span>
              {meme.soundUrl && (
                <span
                  title="Includes reaction sound effect"
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    background: 'rgba(10,10,15,0.82)',
                    padding: '3px 6px',
                    borderRadius: 999,
                    display: 'inline-flex',
                    alignItems: 'center'
                  }}
                >
                  <Volume2 size={12} color="#fbbf24" />
                </span>
              )}
            </div>

            <div className="meme-body">
              <div className="meme-header">
                <div className="meme-name" title={meme.name}>
                  {meme.name}
                </div>
                <button
                  type="button"
                  className={`switch ${meme.enabled ? 'on' : ''}`}
                  onClick={() => onToggleEnabled(meme)}
                  title={meme.enabled ? 'Disable meme' : 'Enable meme'}
                  aria-label={`Toggle ${meme.name}`}
                />
              </div>

              <div className="meme-caption">{meme.caption || 'No caption set'}</div>

              <div className="tag-list">
                {meme.triggers.slice(0, 3).map((t) => (
                  <span key={t} className="tag">
                    {triggerLabelMap[t] ?? t}
                  </span>
                ))}
                {meme.triggers.length > 3 && <span className="tag">+{meme.triggers.length - 3}</span>}
              </div>

              <div className="meme-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => onTest(meme)}
                >
                  <Play size={12} /> Test
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onEdit(meme)}
                  title="Edit meme"
                >
                  <Edit3 size={13} />
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => onDelete(meme)}
                  title="Delete meme"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
