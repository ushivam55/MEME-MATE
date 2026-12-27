import React, { useState } from 'react'
import { ImagePlus, Music, Trash2, X } from 'lucide-react'
import {
  CreateMemeInput,
  MEME_CATEGORIES,
  MemeCategory,
  MemeRecord,
  PreviewFileResult,
  TRIGGER_OPTIONS,
  TriggerType,
  UpdateMemeInput
} from '@shared/types'

interface Props {
  meme?: MemeRecord | null
  onClose: () => void
  onSaveCreate: (input: CreateMemeInput) => Promise<void>
  onSaveUpdate: (input: UpdateMemeInput) => Promise<void>
}

export const MemeEditorModal: React.FC<Props> = ({ meme, onClose, onSaveCreate, onSaveUpdate }) => {
  const isEdit = Boolean(meme)
  const [name, setName] = useState(meme?.name ?? '')
  const [category, setCategory] = useState<MemeCategory>(meme?.category ?? 'confused')
  const [caption, setCaption] = useState(meme?.caption ?? '')
  const [triggers, setTriggers] = useState<TriggerType[]>(meme?.triggers ?? ['manual'])
  const [durationSec, setDurationSec] = useState(Math.round((meme?.duration ?? 5000) / 1000))
  const [cooldownSec, setCooldownSec] = useState(Math.round((meme?.cooldown ?? 120000) / 1000))
  const [enabled, setEnabled] = useState(meme?.enabled ?? true)
  const [sourceUrl, setSourceUrl] = useState(meme?.sourceUrl ?? '')
  const [license, setLicense] = useState(meme?.license ?? '')

  const [pickedFile, setPickedFile] = useState<PreviewFileResult | null>(null)
  const [removeExistingFile, setRemoveExistingFile] = useState(false)
  const [pickedSound, setPickedSound] = useState<{ filePath: string; fileName: string } | null>(null)
  const [removeExistingSound, setRemoveExistingSound] = useState(false)

  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const previewUrl = pickedFile?.dataUrl ?? (!removeExistingFile ? meme?.fileUrl : null)

  const toggleTrigger = (t: TriggerType) => {
    setTriggers((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))
  }

  const handlePickImage = async () => {
    try {
      const result = await window.memeMate.pickMemeFile()
      if (result) {
        setPickedFile(result)
        setRemoveExistingFile(false)
        if (!name.trim()) {
          setName(result.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '))
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load meme file.')
    }
  }

  const handlePickSound = async () => {
    try {
      const result = await window.memeMate.pickSoundFile()
      if (result) {
        setPickedSound(result)
        setRemoveExistingSound(false)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load audio file.')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!name.trim()) {
      setError('Meme name is required.')
      return
    }
    if (triggers.length === 0) {
      setError('Select at least one trigger.')
      return
    }

    setSaving(true)
    try {
      if (isEdit && meme) {
        await onSaveUpdate({
          id: meme.id,
          name: name.trim(),
          category,
          caption: caption.trim(),
          triggers,
          duration: Math.max(2, durationSec) * 1000,
          cooldown: Math.max(0, cooldownSec) * 1000,
          enabled,
          sourceFilePath: pickedFile?.filePath ?? undefined,
          removeFile: !pickedFile && removeExistingFile,
          soundFilePath: pickedSound?.filePath ?? undefined,
          removeSound: !pickedSound && removeExistingSound,
          sourceUrl: sourceUrl.trim() || null,
          license: license.trim() || null
        })
      } else {
        await onSaveCreate({
          name: name.trim(),
          category,
          caption: caption.trim(),
          triggers,
          duration: Math.max(2, durationSec) * 1000,
          cooldown: Math.max(0, cooldownSec) * 1000,
          enabled,
          sourceFilePath: pickedFile?.filePath ?? null,
          soundFilePath: pickedSound?.filePath ?? null,
          sourceUrl: sourceUrl.trim() || null,
          license: license.trim() || null
        })
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save meme.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div className="modal-header">
          <div className="modal-title">{isEdit ? `Edit Meme: ${meme?.name}` : 'Add Meme to Library'}</div>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* File Import & Live Preview */}
        <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: 14, alignItems: 'center' }}>
          <div
            style={{
              width: 160,
              height: 140,
              borderRadius: 10,
              overflow: 'hidden',
              background: '#0b0b12',
              border: '1px dashed rgba(255,255,255,0.18)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {previewUrl ? (
              <img src={previewUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ fontSize: 11.5, color: 'var(--text-muted)', textAlign: 'center', padding: 10 }}>
                PNG / JPG / WEBP / GIF preview
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="field-label">Meme Image or GIF</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handlePickImage()}>
                <ImagePlus size={14} /> {previewUrl ? 'Replace File' : 'Import from Computer'}
              </button>
              {previewUrl && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    setPickedFile(null)
                    setRemoveExistingFile(true)
                  }}
                >
                  <Trash2 size={13} /> Remove
                </button>
              )}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              {pickedFile
                ? `Selected: ${pickedFile.fileName} (${Math.round(pickedFile.sizeBytes / 1024)} KB)`
                : !removeExistingFile && meme?.file
                  ? `Stored: ${meme.file}`
                  : 'Optional for placeholders — import your real meme file anytime.'}
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => void handlePickSound()}>
                <Music size={13} /> {pickedSound || (!removeExistingSound && meme?.soundFile) ? 'Replace Sound' : 'Optional Sound FX'}
              </button>
              {(pickedSound || (!removeExistingSound && meme?.soundFile)) && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setPickedSound(null)
                    setRemoveExistingSound(true)
                  }}
                >
                  Clear audio
                </button>
              )}
              {pickedSound && <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{pickedSound.fileName}</span>}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label className="field">
            <span className="field-label">Meme Name</span>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Aayein"
              maxLength={60}
            />
          </label>

          <label className="field">
            <span className="field-label">Category</span>
            <select
              className="select"
              value={category}
              onChange={(e) => setCategory(e.target.value as MemeCategory)}
            >
              {MEME_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} — {c.hint}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          <span className="field-label">Hinglish Caption</span>
          <textarea
            className="textarea"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Bhai AAYEIN?! Ye kya dekh liya?"
            maxLength={160}
          />
        </label>

        <div className="field">
          <span className="field-label">Assigned Triggers ({triggers.length} selected)</span>
          <div className="trigger-grid">
            {TRIGGER_OPTIONS.map((t) => (
              <label key={t.id} className="trigger-check" title={t.description}>
                <input
                  type="checkbox"
                  checked={triggers.includes(t.id)}
                  onChange={() => toggleTrigger(t.id)}
                />
                <span>{t.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          <label className="field">
            <span className="field-label">Display Duration (sec)</span>
            <input
              className="input"
              type="number"
              min={2}
              max={30}
              value={durationSec}
              onChange={(e) => setDurationSec(Number(e.target.value))}
            />
          </label>
          <label className="field">
            <span className="field-label">Cooldown (sec)</span>
            <input
              className="input"
              type="number"
              min={0}
              max={3600}
              value={cooldownSec}
              onChange={(e) => setCooldownSec(Number(e.target.value))}
            />
          </label>
          <div className="field" style={{ justifyContent: 'center' }}>
            <span className="field-label">Enabled</span>
            <button
              type="button"
              className={`switch ${enabled ? 'on' : ''}`}
              onClick={() => setEnabled((v) => !v)}
              aria-label="Toggle meme enabled"
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label className="field">
            <span className="field-label">Source URL (optional)</span>
            <input
              className="input"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://knowyourmeme.com/..."
            />
          </label>
          <label className="field">
            <span className="field-label">License / Credit (optional)</span>
            <input
              className="input"
              value={license}
              onChange={(e) => setLicense(e.target.value)}
              placeholder="e.g. Personal use / CC BY 4.0"
            />
          </label>
        </div>

        {error && <div className="notice-box" style={{ borderColor: 'rgba(239,68,68,0.4)', color: '#fca5a5', background: 'var(--red-soft)' }}>{error}</div>}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Meme'}
          </button>
        </div>
      </form>
    </div>
  )
}
