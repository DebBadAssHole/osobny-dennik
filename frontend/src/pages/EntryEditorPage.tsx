import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import type { Template } from '../types'
import { useToast } from '../components/ui/Toast'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { CategoryPill } from '../components/ui/CategoryPill'
import { useCreateEntry, useDeleteEntry, useEntry, useUpdateEntry } from '../hooks/useEntries'
import { useCategories } from '../hooks/useCategories'
import { useCreateTemplate, useTemplates } from '../hooks/useTemplates'
import { useCreateReminder, useDeleteReminder, useReminders } from '../hooks/useReminders'

function getErrorDetail(error: unknown): string | null {
  const detail = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail
  return typeof detail === 'string' ? detail : null
}

export function EntryEditorPage({ mode }: { mode: 'create' | 'edit' }) {
  const { toast } = useToast()
  const nav = useNavigate()
  const params = useParams()
  const entryId = mode === 'edit' ? Number(params.id) : null
  const { data: categories = [], isLoading: categoriesLoading } = useCategories()
  const { data: templates = [], isLoading: templatesLoading } = useTemplates()
  const { data: entry, isLoading: entryLoading } = useEntry(entryId ?? 0)
  const { data: reminders = [] } = useReminders(entryId ?? 0)
  const createEntry = useCreateEntry()
  const updateEntry = useUpdateEntry(entryId ?? 0)
  const deleteEntry = useDeleteEntry()
  const createReminder = useCreateReminder(entryId ?? 0)
  const deleteReminder = useDeleteReminder(entryId ?? 0)

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [categoryId, setCategoryId] = useState<number | ''>('')

  const [showTemplates, setShowTemplates] = useState(false)
  const [reminderAt, setReminderAt] = useState('')
  const [activeReminderId, setActiveReminderId] = useState<number | null>(null)

  const [errors, setErrors] = useState<{ title?: string; content?: string; category?: string; form?: string }>({})
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const isSaving = createEntry.isPending || updateEntry.isPending
  const goBack = () => nav('/entries')

  const canSave = useMemo(() => title.trim() && content.trim() && categoryId !== '', [title, content, categoryId])
  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === Number(categoryId)) ?? null,
    [categories, categoryId],
  )

  useEffect(() => {
    if (mode === 'edit' && entry) {
      setTitle(entry.title)
      setContent(entry.content)
      setCategoryId(entry.category_id ?? '')
    }
  }, [entry, mode])

  useEffect(() => {
    const active = reminders.find((r) => r.active)
    setActiveReminderId(active?.id ?? null)
  }, [reminders])

  function onSave() {
    setErrors({})
    const next: typeof errors = {}
    if (!title.trim()) next.title = 'Zadajte názov záznamu.'
    if (title.trim().length > 100) next.title = 'Názov je príliš dlhý (max 100 znakov).'
    if (!content.trim()) next.content = 'Obsah záznamu nesmie byť prázdny.'
    if (categoryId === '') next.category = 'Vyberte kategóriu záznamu.'
    if (Object.keys(next).length) return setErrors(next)

    const req = {
      title: title.trim(),
      content,
      category_id: Number(categoryId),
    }
    if (mode === 'create') {
      createEntry.mutate(req, {
        onSuccess: (created) => {
          nav(`/entries/${created.id}/edit`, { replace: true })
        },
        onError: (err: unknown) => setErrors({ form: getErrorDetail(err) ?? 'Uloženie zlyhalo.' }),
      })
    } else if (entryId) {
      updateEntry.mutate(req, {
        onError: (err: unknown) => setErrors({ form: getErrorDetail(err) ?? 'Uloženie zlyhalo.' }),
      })
    }
  }

  function onDelete() {
    if (!entryId) return
    deleteEntry.mutate(entryId, {
      onSuccess: () => nav('/entries', { replace: true }),
    })
  }

  function onAddReminder() {
    if (!entryId) return toast('error', 'Najprv uložte záznam.')
    if (!reminderAt) return toast('error', 'Zadajte dátum a čas.')
    createReminder.mutate({ reminder_at: new Date(reminderAt).toISOString() })
  }

  function onRemoveReminder() {
    if (!activeReminderId) return
    deleteReminder.mutate(activeReminderId)
    setActiveReminderId(null)
  }

  function applyTemplate(t: Template) {
    setTitle((prev) => prev || t.name)
    setContent(t.content_template)
    setShowTemplates(false)
    toast('success', 'Šablóna použitá.')
  }

  if (entryLoading || categoriesLoading || templatesLoading) {
    return (
      <div className="editor-shell" style={{ padding: 'var(--space-3)' }}>
        <div className="editor-topbar">
          <div className="skeleton-line h-10 w-24 rounded-md" />
          <div className="skeleton-line h-10 w-full rounded-md" />
        </div>
        <div className="editor-panel" style={{ padding: 'var(--space-4)' }}>
          <div className="skeleton-line h-9 w-56 rounded-md" />
          <div className="mt-4 skeleton-line h-6 w-1/3" style={{ marginTop: 'var(--space-4)' }} />
          <div className="mt-3 skeleton-line w-full" style={{ marginTop: 'var(--space-3)' }} />
          <div className="mt-2 skeleton-line w-full" style={{ marginTop: 'var(--space-2)' }} />
          <div className="mt-2 skeleton-line w-4/5" style={{ marginTop: 'var(--space-2)' }} />
        </div>
      </div>
    )
  }

  return (
    <div className="editor-shell">
      <div className="editor-topbar">
        <button className="btn" onClick={goBack}>
          ← Späť
        </button>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Názov záznamu..."
          maxLength={100}
          className={['input', errors.title ? 'field-error' : ''].join(' ')}
          style={{ height: 42, fontSize: 'var(--text-lg)', fontWeight: 'var(--fw-medium)' }}
        />
      </div>

      {errors.form ? (
        <div className="mt-3 rounded-md border border-[var(--c-danger)] bg-[var(--c-danger-bg)] px-3 py-3 text-sm">
          {errors.form}
        </div>
      ) : null}

      <div className="editor-panel">
        {/* Header */}
        <div style={{ padding: 0, borderBottom: 'var(--border)' }} />

        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--c-200)] bg-black/10 px-4 py-3" style={{ paddingLeft: 'var(--space-4)', paddingRight: 'var(--space-4)', paddingTop: 'var(--space-3)', paddingBottom: 'var(--space-3)' }}>
          <div className="flex items-center gap-2">
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : '')}
              className={['select', errors.category ? 'field-error' : ''].join(' ')}
              style={{ width: 240 }}
            >
              <option value="">Kategória…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {selectedCategory ? <CategoryPill label={selectedCategory.name} color={selectedCategory.color} size="md" /> : null}
          </div>
          <button className="btn" onClick={() => setShowTemplates(true)}>
            ⊞ Použiť šablónu
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto" style={{ padding: 'var(--space-5)' }}>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Začni písať..."
            className={['textarea entry-content', errors.content ? 'field-error' : ''].join(' ')}
            style={{ border: 'none', background: 'transparent', padding: 0, minHeight: 320, height: '100%', resize: 'none' }}
          />
          {errors.content ? <div style={{ marginTop: 8, fontSize: 'var(--text-xs)', color: 'var(--c-danger)' }}>{errors.content}</div> : null}
        </div>

        {/* Bottom bar */}
        <div className="editor-bottom-bar border-t border-[var(--c-200)] bg-black/20 px-4 py-3" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingLeft: 'var(--space-4)', paddingRight: 'var(--space-4)', paddingTop: 'var(--space-3)', paddingBottom: 'var(--space-3)' }}>
          <div className="reminder-inline" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)' }}>⏰</span>
            <input
              type="datetime-local"
              value={reminderAt}
              onChange={(e) => setReminderAt(e.target.value)}
              className="input"
              style={{ width: 220, height: 36, padding: '6px 8px' }}
            />
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-tertiary)' }}>nepovinné</span>
            {activeReminderId ? (
              <button className="btn" onClick={onRemoveReminder}>
                Odstrániť
              </button>
            ) : (
              <button className="btn" onClick={onAddReminder}>
                Uložiť pripomienku
              </button>
            )}
          </div>
          <div className="editor-actions" style={{ display: 'flex', gap: 8 }}>
            {mode === 'edit' ? (
              <button className="btn btn-danger" onClick={() => setConfirmDeleteOpen(true)}>
                Zmazať
              </button>
            ) : null}
            <button className="btn" onClick={goBack}>
              Zrušiť
            </button>
            <button className="btn btn-primary" disabled={!canSave || isSaving} onClick={onSave}>
              {isSaving ? 'Ukladám...' : mode === 'edit' ? 'Uložiť zmeny' : 'Uložiť záznam'}
            </button>
          </div>
        </div>
      </div>

      {showTemplates ? (
        <div className="confirm-backdrop" role="dialog" aria-modal="true" aria-label="Vybrať šablónu">
          <div className="template-sheet w-full max-w-[900px] border border-[var(--c-200)] bg-[var(--surface-main)] p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="text-lg font-medium">Vybrať šablónu</div>
              <button className="btn btn-icon" aria-label="Zavrieť" onClick={() => setShowTemplates(false)}>
                ×
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {templates.map((t) => (
                <div key={t.id} className="template-card">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium">{t.name}</div>
                      <div className="mt-1.5 text-xs text-[var(--text-tertiary)]">
                        {t.is_system ? 'systémová' : 'moja'}
                      </div>
                    </div>
                    {!t.is_system ? (
                      <button
                        className="btn btn-icon"
                        title="Zmazať"
                        aria-label="Zmazať"
                        onClick={async () => {
                          try {
                            // deleteTemplate.mutate(t.id)
                          } catch {
                            // hook handles error toast
                          }
                        }}
                      >
                        ×
                      </button>
                    ) : (
                      <div style={{ width: 28 }} />
                    )}
                  </div>

                  <div
                    className="mt-2 max-h-[120px] overflow-hidden whitespace-pre-wrap rounded-md border border-[var(--c-200)] bg-[var(--surface-input)] p-2.5 font-mono text-xs leading-[1.7] text-[var(--text-tertiary)]"
                    title={t.content_template}
                  >
                    {(t.content_template ?? '').slice(0, 240)}
                    {(t.content_template ?? '').length > 240 ? '…' : ''}
                  </div>

                  <div className="mt-2.5 flex items-center justify-between">
                    <button className="text-btn" onClick={() => applyTemplate(t)}>
                      Použiť →
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 border-t border-[var(--c-200)] pt-3">
              <div className="text-sm tracking-[0.06em] text-[var(--text-tertiary)]">
                MOJE ŠABLÓNY
              </div>
              <div className="mt-2.5 rounded-md border border-[var(--c-200)] p-3">
                <div className="text-sm font-medium">Vytvoriť vlastnú šablónu</div>
                <TemplateCreateForm
                  onCreated={() => {
                    toast('success', 'Šablóna uložená.')
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Zmazať záznam?"
        description="Táto akcia je nevratná. Záznam bude trvalo vymazaný."
        cancelText="Zrušiť"
        confirmText="Zmazať"
        danger
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          setConfirmDeleteOpen(false)
          void onDelete()
        }}
      />
    </div>
  )
}

function TemplateCreateForm({ onCreated }: { onCreated: (tpl: Template) => void }) {
  const { toast } = useToast()
  const createTemplate = useCreateTemplate()
  const [name, setName] = useState('')
  const [contentTemplate, setContentTemplate] = useState('')

  async function onSave() {
    if (!name.trim() || !contentTemplate.trim()) return toast('error', 'Vyplňte názov aj obsah šablóny.')
    createTemplate.mutate(
      { name: name.trim(), content_template: contentTemplate },
      {
        onSuccess: (tpl) => {
          setName('')
          setContentTemplate('')
          onCreated(tpl)
        },
      },
    )
  }

  return (
    <div className="mt-2.5 flex flex-col gap-2.5">
      <div>
        <label className="mb-1 block text-sm text-[var(--text-secondary)]">Názov</label>
        <input value={name} onChange={(e) => setName(e.target.value)} className="input" />
      </div>
      <div>
        <label className="mb-1 block text-sm text-[var(--text-secondary)]">Obsah</label>
        <textarea
          value={contentTemplate}
          onChange={(e) => setContentTemplate(e.target.value)}
          rows={6}
          className="textarea entry-content"
        />
      </div>
      <button disabled={createTemplate.isPending} onClick={onSave} className="btn btn-primary self-start">
        {createTemplate.isPending ? 'Ukladám...' : 'Uložiť šablónu'}
      </button>
    </div>
  )
}

