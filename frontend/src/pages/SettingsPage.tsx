import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import client from '../api/client'
import type { Category } from '../types'
import { useToast } from '../components/ui/Toast'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { CategoryPill } from '../components/ui/CategoryPill'
import { useCategories, useCreateCategory, useDeleteCategory } from '../hooks/useCategories'
import { useTemplates } from '../hooks/useTemplates'
import { queryKeys } from '../api/queryKeys'

async function exportBackup(): Promise<Blob> {
  const res = await client.post('/api/backup/export', undefined, { responseType: 'blob' })
  return res.data as Blob
}

async function importBackup(file: File): Promise<{ message: string }> {
  const form = new FormData()
  form.append('file', file)
  const res = await client.post('/api/backup/import', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res.data
}

export function SettingsPage() {
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [importFile, setImportFile] = useState<File | null>(null)
  const [confirmRestoreOpen, setConfirmRestoreOpen] = useState(false)
  const [confirmDeleteCat, setConfirmDeleteCat] = useState<Category | null>(null)
  const { data: categories = [], isLoading: categoriesLoading } = useCategories()
  useTemplates()
  const createCategory = useCreateCategory()
  const deleteCategory = useDeleteCategory()
  const [newCatName, setNewCatName] = useState('')
  const [newCatColor, setNewCatColor] = useState('#6366f1')
  const rowPaddingStyle = { padding: 'var(--space-3) var(--space-4)' } as const
  const sectionStyle = { padding: 'var(--space-4)', background: 'black' } as const

  const exportMutation = useMutation({
    mutationKey: ['backup export'],
    mutationFn: exportBackup,
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `dennik_backup_${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast('success', 'Záloha bola vytvorená a stiahnutá.')
    },
    onError: () => toast('error', 'Zálohovanie zlyhalo.'),
  })

  const importMutation = useMutation({
    mutationKey: ['backup import'],
    mutationFn: (file: File) => importBackup(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.entries.all() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.categories.all() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.templates.all() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.reminders.due() })
      toast('success', 'Dáta boli úspešne obnovené zo zálohy.')
    },
    onError: () => toast('error', 'Obnovenie zlyhalo.'),
  })

  function onImport() {
    if (!importFile) return toast('error', 'Vyberte záložný súbor (.json).')
    importMutation.mutate(importFile)
  }

  function onCreateCategory() {
    if (!newCatName.trim()) return toast('error', 'Zadajte názov kategórie.')
    createCategory.mutate(
      { name: newCatName.trim(), color: newCatColor },
      {
        onSuccess: () => {
          setNewCatName('')
        },
      },
    )
  }

  function onDeleteCategory(cat: Category) {
    if (cat.is_system) return toast('error', 'Systémové kategórie nie je možné vymazať.')
    deleteCategory.mutate(cat.id)
  }

  return (
    <div className="settings-view mx-auto max-w-[980px]">
      <div className="mb-5" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="panel-title">Nastavenia</div>
        <div className="panel-subtitle">Zálohy, kategórie a správa dát.</div>
      </div>

      <div className="panel-block">
        <div className="settings-row" style={rowPaddingStyle}>
          <div className="settings-row-icon">↓</div>
          <div className="settings-row-label">
            <div>Zálohovať dáta</div>
            <div className="settings-row-desc">Stiahnuť zálohu ako .json</div>
          </div>
          <button className="btn btn-primary" onClick={() => exportMutation.mutate()} disabled={exportMutation.isPending}>
            {exportMutation.isPending ? 'Zálohujem…' : 'Zálohovať'}
          </button>
        </div>

        <div className="settings-row" style={rowPaddingStyle}>
          <div className="settings-row-icon">↑</div>
          <div className="settings-row-label">
            <div>Obnoviť dáta</div>
            <div className="settings-row-desc">Nahrať záložný .json súbor</div>
          </div>
          <button className="btn" onClick={() => setConfirmRestoreOpen(true)} disabled={!importFile || importMutation.isPending}>
            {importMutation.isPending ? 'Obnovujem…' : 'Obnoviť'}
          </button>
        </div>

        <div className="border-t border-[var(--c-200)] p-4" style={sectionStyle}>
          <div className="warn-box">
            <div aria-hidden>⚠</div>
            <div>Obnova dát nahradí všetky záznamy.</div>
          </div>
          <div className="mt-3" style={{ marginTop: 'var(--space-3)' }}>
            <input
              type="file"
              accept="application/json"
              className="input"
              onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
            />
          </div>
        </div>
      </div>

      <div className="h-1" style={{ height: 'var(--space-2)' }} />

      <div className="panel-block">
        <div className="settings-row" style={rowPaddingStyle}>
          <div className="settings-row-icon">●</div>
          <div className="settings-row-label">
            <div>Kategórie</div>
            <div className="settings-row-desc">Pridať alebo vymazať vlastné kategórie</div>
          </div>
        </div>

        {categoriesLoading
          ? Array.from({ length: 4 }).map((_, idx) => (
              <div key={`sk-${idx}`} className="settings-row" style={rowPaddingStyle}>
                <div className="skeleton-line sm w-3" />
                <div className="flex-1">
                  <div className="skeleton-line w-32" />
                </div>
                <div className="skeleton-line h-8 w-16 rounded-md" />
              </div>
            ))
          : categories.map((c) => (
          <div key={c.id} className="settings-row" style={rowPaddingStyle}>
            <div className="settings-row-icon">
              <span className="cat-dot" style={{ background: c.color, width: 7, height: 7, display: 'inline-block' }} />
            </div>
            <div className="settings-row-label flex items-center gap-2.5">
              <CategoryPill label={c.name} color={c.color} size="md" className="flex-1 justify-center sm:justify-start" />
              {c.is_system ? <span className="text-xs text-[var(--text-tertiary)]">systémová</span> : null}
            </div>
            {!c.is_system ? (
              <button className="btn btn-danger" onClick={() => setConfirmDeleteCat(c)}>
                Zmazať
              </button>
            ) : null}
          </div>
        ))}

        <div className="border-t border-[var(--c-200)] p-4" style={sectionStyle}>
          <div className="flex flex-wrap items-end gap-3" style={{ gap: 'var(--space-3)' }}>
            <div className="min-w-[220px] flex-1  ">
              <label className="mb-1 block text-sm text-[var(--text-secondary)]" style={{ marginBottom: 'var(--space-1)' }}>
                Názov kategórie
              </label>
              <input className="input" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-sm text-[var(--text-secondary)]" style={{ marginBottom: 'var(--space-1)' }}>
                Farba
              </label>
              <input className="h-10 w-10 cursor-pointer rounded-md border border-[var(--c-200)] bg-transparent p-0.5" type="color" value={newCatColor} onChange={(e) => setNewCatColor(e.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={onCreateCategory}>
              Pridať
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmRestoreOpen}
        title="Obnoviť dáta?"
        description="Táto operácia nahradí VŠETKY aktuálne uložené dáta zálohou. Pokračovať?"
        cancelText="Zrušiť"
        confirmText="Obnoviť"
        danger
        onCancel={() => setConfirmRestoreOpen(false)}
        onConfirm={() => {
          setConfirmRestoreOpen(false)
          void onImport()
        }}
      />

      <ConfirmDialog
        open={!!confirmDeleteCat}
        title="Zmazať kategóriu?"
        description={confirmDeleteCat ? `Kategória "${confirmDeleteCat.name}" bude trvalo vymazaná.` : ''}
        cancelText="Zrušiť"
        confirmText="Zmazať"
        danger
        onCancel={() => setConfirmDeleteCat(null)}
        onConfirm={() => {
          const cat = confirmDeleteCat
          setConfirmDeleteCat(null)
          if (cat) void onDeleteCategory(cat)
        }}
      />
    </div>
  )
}

