import React, { useMemo, useState } from 'react'
import { FolderOpen, Plus, RefreshCw, Search } from 'lucide-react'
import {
  CreateMemeInput,
  MEME_CATEGORIES,
  MemeCategory,
  MemeRecord,
  UpdateMemeInput
} from '@shared/types'
import { MemeGallery } from './MemeGallery'
import { MemeEditorModal } from './MemeEditorModal'

interface Props {
  memes: MemeRecord[]
  onRefresh: () => Promise<void>
  onNotify: (msg: string) => void
  openAddSignal?: number
}

export const MemeManager: React.FC<Props> = ({ memes, onRefresh, onNotify }) => {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<MemeCategory | 'all'>('all')
  const [assetFilter, setAssetFilter] = useState<'all' | 'imported' | 'placeholder'>('all')
  const [editing, setEditing] = useState<MemeRecord | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [syncing, setSyncing] = useState(false)

  const handleSyncAssets = async () => {
    setSyncing(true)
    try {
      const res = await window.memeMate.syncAssetsFolder()
      await onRefresh()
      if (res.linked === 0 && res.imported === 0) {
        onNotify(`No new meme files found in assets/memes/. Drop PNG/GIF files there first!`)
      } else {
        onNotify(`Synced! Linked ${res.linked} placeholder(s) & imported ${res.imported} new meme(s).`)
      }
    } finally {
      setSyncing(false)
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return memes.filter((m) => {
      if (categoryFilter !== 'all' && m.category !== categoryFilter) return false
      if (assetFilter === 'imported' && !m.fileUrl) return false
      if (assetFilter === 'placeholder' && Boolean(m.fileUrl)) return false
      if (!q) return true
      return (
        m.name.toLowerCase().includes(q) ||
        m.caption.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.triggers.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [memes, search, categoryFilter, assetFilter])

  const importedCount = memes.filter((m) => Boolean(m.fileUrl)).length

  const handleCreate = async (input: CreateMemeInput) => {
    await window.memeMate.createMeme(input)
    await onRefresh()
    onNotify(`Added "${input.name}" to your meme library!`)
  }

  const handleUpdate = async (input: UpdateMemeInput) => {
    await window.memeMate.updateMeme(input)
    await onRefresh()
    onNotify(`Updated meme successfully.`)
  }

  const handleToggleEnabled = async (meme: MemeRecord) => {
    await window.memeMate.updateMeme({ id: meme.id, enabled: !meme.enabled })
    await onRefresh()
  }

  const handleTest = async (meme: MemeRecord) => {
    const res = await window.memeMate.testMeme(meme.id)
    if (res.shown) {
      onNotify(`Playing "${meme.name}" on your floating mascot!`)
    } else {
      onNotify(res.reason ?? 'Could not trigger meme.')
    }
  }

  const handleDelete = async (meme: MemeRecord) => {
    const ok = window.confirm(`Delete "${meme.name}" from your library?`)
    if (!ok) return
    await window.memeMate.deleteMeme(meme.id)
    await onRefresh()
    onNotify(`Deleted "${meme.name}".`)
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Meme Manager</h1>
          <p className="page-subtitle">
            {memes.length} total entries · {importedCount} imported real assets · {memes.length - importedCount} placeholders waiting for your PNG/GIF
          </p>
        </div>
        <div className="header-actions">
          <button
            className="btn btn-secondary"
            onClick={() => void handleSyncAssets()}
            disabled={syncing}
            title="Scan assets/memes/ folders and auto-import/link files"
          >
            <RefreshCw size={15} /> {syncing ? 'Scanning...' : 'Scan assets/memes'}
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => void window.memeMate.openMemesFolder()}
          >
            <FolderOpen size={15} /> Open Folder
          </button>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            <Plus size={15} /> Add Meme
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-box">
          <Search size={15} />
          <input
            className="input"
            placeholder="Search by name, caption, trigger, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="select"
          style={{ width: 170 }}
          value={assetFilter}
          onChange={(e) => setAssetFilter(e.target.value as 'all' | 'imported' | 'placeholder')}
        >
          <option value="all">All entries</option>
          <option value="imported">Imported files only</option>
          <option value="placeholder">Placeholders only</option>
        </select>
      </div>

      <div className="chip-row">
        <button
          className={`chip ${categoryFilter === 'all' ? 'active' : ''}`}
          onClick={() => setCategoryFilter('all')}
        >
          All ({memes.length})
        </button>
        {MEME_CATEGORIES.map((cat) => {
          const count = memes.filter((m) => m.category === cat.id).length
          return (
            <button
              key={cat.id}
              className={`chip ${categoryFilter === cat.id ? 'active' : ''}`}
              onClick={() => setCategoryFilter(cat.id)}
              title={cat.hint}
            >
              {cat.label} ({count})
            </button>
          )
        })}
      </div>

      <MemeGallery
        memes={filtered}
        onToggleEnabled={(m) => void handleToggleEnabled(m)}
        onTest={(m) => void handleTest(m)}
        onEdit={(m) => setEditing(m)}
        onDelete={(m) => void handleDelete(m)}
      />

      {(showAdd || editing) && (
        <MemeEditorModal
          meme={editing}
          onClose={() => {
            setShowAdd(false)
            setEditing(null)
          }}
          onSaveCreate={handleCreate}
          onSaveUpdate={handleUpdate}
        />
      )}
    </div>
  )
}
