import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import type { Category, Entry } from '../types'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/ui/Toast'
import { CategoryPill } from '../components/ui/CategoryPill'
import { EntryEditorPage } from './EntryEditorPage'
import { SettingsPage } from './SettingsPage'
import { useQueryClient } from '@tanstack/react-query'
import { useCategories } from '../hooks/useCategories'
import { prefetchEntryById, useDeleteEntry, useEntries } from '../hooks/useEntries'
import { queryKeys } from '../api/queryKeys'
import { LogOut } from 'lucide-react'

function getApiDetail(err: unknown): string | null {
  const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
  return typeof detail === 'string' ? detail : null
}

export function AppLayout() {
  const { user, logout } = useAuth()
  const { toast } = useToast()
  const nav = useNavigate()
  const loc = useLocation()
  const isMobile = window.matchMedia('(max-width: 640px)').matches
  const [activeMobileTab, setActiveMobileTab] = useState<'entries' | 'search' | 'settings'>('entries')
  const [pullY, setPullY] = useState(0)
  const [touchStartY, setTouchStartY] = useState<number | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [debouncedKeyword, setDebouncedKeyword] = useState('')

  const [searchParams, setSearchParams] = useSearchParams()
  const filterCategory = searchParams.get('cat')
  const keyword = searchParams.get('q') ?? ''
  const sortOrder = (searchParams.get('sort') as 'newest' | 'oldest' | 'reminders' | null) ?? 'newest'
  const keywordFilter = debouncedKeyword.trim() || undefined

  const queryClient = useQueryClient()
  const categoriesQuery = useCategories()
  const allEntriesQuery = useEntries(undefined, keywordFilter)
  const entriesQuery = useEntries(filterCategory ?? undefined, keywordFilter)
  const deleteEntry = useDeleteEntry()

  const categories: Category[] = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data])
  const allEntries: Entry[] = useMemo(() => allEntriesQuery.data ?? [], [allEntriesQuery.data])
  const entries: Entry[] = useMemo(() => entriesQuery.data ?? [], [entriesQuery.data])
  const loading =
    categoriesQuery.isLoading ||
    entriesQuery.isLoading ||
    allEntriesQuery.isLoading

  useEffect(() => {
    if (categoriesQuery.isError) {
      toast('error', getApiDetail(categoriesQuery.error) ?? 'Načítanie kategórií zlyhalo.')
    }
  }, [categoriesQuery.error, categoriesQuery.isError, toast])

  useEffect(() => {
    if (entriesQuery.isError) {
      toast('error', getApiDetail(entriesQuery.error) ?? 'Načítanie záznamov zlyhalo.')
    }
  }, [entriesQuery.error, entriesQuery.isError, toast])

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedKeyword(keyword), 300)
    return () => window.clearTimeout(id)
  }, [keyword])

  const sortedEntries = useMemo(() => {
    const list = [...entries]
    if (sortOrder === 'oldest') {
      list.sort((a, b) => +new Date(a.updated_at) - +new Date(b.updated_at))
    } else if (sortOrder === 'reminders') {
      list.sort((a, b) => Number(Boolean(b.reminders?.some((r) => r.active))) - Number(Boolean(a.reminders?.some((r) => r.active))))
    } else {
      list.sort((a, b) => +new Date(b.updated_at) - +new Date(a.updated_at))
    }
    return list
  }, [entries, sortOrder])

  const counts = useMemo(() => {
    const byName: Record<string, number> = {}

    for (const e of allEntries) {
      const name = e.category_name ?? '—'
      byName[name] = (byName[name] ?? 0) + 1
    }

    return byName
  }, [allEntries])

  const categoryColorMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const c of categories) map[c.name] = c.color
    return map
  }, [categories])

  async function onLogout() {
    await logout()
    nav('/login', { replace: true })
  }

  useEffect(() => {
    setActiveMobileTab(loc.pathname.includes('/entries/settings') ? 'settings' : 'entries')
  }, [loc.pathname])

  function setQuery(next: { q?: string; cat?: string | null; sort?: string }) {
    const sp = new URLSearchParams(searchParams)
    if (typeof next.q === 'string') sp.set('q', next.q)
    if (next.cat === null) sp.delete('cat')
    if (typeof next.cat === 'string') sp.set('cat', next.cat)
    if (typeof next.sort === 'string') sp.set('sort', next.sort)
    setSearchParams(sp, { replace: true })
  }

  const isEditorRoute = loc.pathname.includes('/entries/new') || loc.pathname.includes('/edit')
  const isSettingsRoute = loc.pathname.includes('/entries/settings')
  const listTitle = filterCategory ?? 'Všetky záznamy'
  const contentPadding = { padding: 'var(--space-5)' } as const
  const filterBarSpacing = {
    marginTop: 'var(--space-3)',
    paddingTop: 'var(--space-2)',
    paddingBottom: 'var(--space-2)',
  } as const
  const mobileTabs: Array<{ id: 'entries' | 'search' | 'settings'; icon: string; label: string; to: string }> = [
    { id: 'entries', icon: '📓', label: 'Záznamy', to: '/entries' },
    { id: 'search', icon: '🔍', label: 'Hľadať', to: '/entries' },
    { id: 'settings', icon: '⚙', label: 'Nastavenia', to: '/entries/settings' },
  ]

  const handleTouchEnd = async () => {
    if (!isMobile || touchStartY === null) return
    if (pullY > 60) {
      setRefreshing(true)
      await Promise.all([entriesQuery.refetch(), categoriesQuery.refetch()])
      setRefreshing(false)
    }
    setPullY(0)
    setTouchStartY(null)
  }

  return (
    <div className="app-layout">
      <aside className="pane sidebar w-[236px] bg-[var(--surface-sidebar)]">
        <div className="pane-scroll sidebar-scroll flex flex-col" style={{ padding: 'var(--space-4)' }}>
          <div className="sidebar-appname text-[13px] font-medium tracking-[0.1em] text-[var(--text-tertiary)]">
            OSOBNÝ DENNÍK
          </div>
          <div className="sidebar-label mt-1 text-[32px] font-medium leading-none" style={{ marginTop: 'var(--space-2)' }}>Záznamy</div>

          <div className="sidebar-search mt-4" style={{ marginTop: 'var(--space-4)' }}>
            <input
              className="input"
              placeholder="Hľadať záznamy..."
              value={keyword}
              onChange={(e) => setQuery({ q: e.target.value })}
            />
          </div>

          <div className="sidebar-section-title section-label mt-6" style={{ marginTop: 'var(--space-6)' }}>
            KATEGÓRIE
          </div>

          <div className="mt-2 flex flex-col gap-1" style={{ marginTop: 'var(--space-2)' }}>
            <button
              className="btn sidebar-cat-btn"
              style={{
                justifyContent: 'space-between',
                background: filterCategory ? 'transparent' : 'var(--surface-hover)',
                fontWeight: filterCategory ? 'var(--fw-normal)' : 'var(--fw-medium)',
              }}
              title="Všetky"
              onClick={() => setQuery({ cat: null })}
            >
              <CategoryPill label="Všetky" color="#94a3b8" size="sm" className="sidebar-label" />
              <span className="sidebar-cat-count count-pill">
                {allEntries.length}
              </span>
            </button>

            {categories.map((c) => (
              <button
                key={c.id}
                className="btn sidebar-cat-btn"
                style={{
                  justifyContent: 'space-between',
                  background: filterCategory === c.name ? 'var(--surface-hover)' : 'transparent',
                  fontWeight: filterCategory === c.name ? 'var(--fw-medium)' : 'var(--fw-normal)',
                }}
                title={c.name}
                onClick={() => setQuery({ cat: c.name })}
              >
                <CategoryPill label={c.name} color={c.color} size="sm" className="sidebar-label" />
                <span className="sidebar-cat-count count-pill">
                  {counts[c.name] ?? 0}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-[var(--c-200)] pt-3" style={{ marginTop: 'var(--space-4)', paddingTop: 'var(--space-3)' }}>
            <Link className="btn btn-primary sidebar-action" to="/entries/new" title="Nový záznam">
              <span>+ Nový záznam</span>
            </Link>
            <Link className="btn sidebar-action" to="/entries/settings" title="Nastavenia">
              <span>⚙ Nastavenia</span>
            </Link>
          </div>

          <div className="sidebar-user mt-4 flex items-center gap-2.5 border-t border-[var(--c-200)] pt-3" style={{ marginTop: 'var(--space-4)', paddingTop: 'var(--space-3)' }}>
            <div className="avatar-badge" aria-label="Avatar" title={user?.email ?? ''}>
              {(user?.email?.[0] ?? 'U').toUpperCase()}
            </div>
            <div className="sidebar-user-email min-w-0 flex-1">
              <div className="overflow-hidden text-ellipsis text-sm text-[var(--text-secondary)]">
                {user?.email}
              </div>
            </div>
            <button className="w-[100%] flex items-center p-1 justify-around  transition-all  border-[1px] border-white/5 hover:scale-105 rounded-sm  " aria-label="Odhlásiť sa" title="Odhlásiť sa" onClick={onLogout}>
              <div>
                Log Out
              </div>
              <LogOut width={18} height={18} />
            </button>
          </div>
        </div>
      </aside>

      <section className="pane main-content min-w-[320px] flex-1 border-r-0 bg-[var(--surface-main)]">
        {!isEditorRoute && !isSettingsRoute ? (
          <div
            className="pane-scroll"
            style={contentPadding}
            onTouchStart={(e) => {
              if (!isMobile) return
              if ((e.currentTarget as HTMLDivElement).scrollTop === 0) setTouchStartY(e.touches[0].clientY)
            }}
            onTouchMove={(e) => {
              if (!isMobile || touchStartY === null) return
              const delta = Math.max(0, e.touches[0].clientY - touchStartY)
              setPullY(Math.min(90, delta))
            }}
            onTouchEnd={() => void handleTouchEnd()}
          >
            {isMobile && pullY > 0 ? (
              <div style={{ height: pullY, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
                {refreshing ? 'Obnovujem…' : 'Potiahnite pre obnovenie'}
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-baseline gap-2">
                <div className="text-[26px] font-medium leading-none">
                  {listTitle}
                </div>
                <div className="surface-chip">
                  · {sortedEntries.length} záznamov
                </div>
              </div>
              <Link className="btn btn-primary" to="/entries/new">
                + Nový
              </Link>
            </div>

            <div className="filter-bar mt-3 flex items-center gap-2.5 border-y border-[var(--c-200)] py-2.5" style={filterBarSpacing}>
              <button
                className={['btn', 'filter-chip', sortOrder === 'newest' ? 'btn-primary' : ''].join(' ').trim()}
                onClick={() => setQuery({ sort: 'newest' })}
              >
                Najnovšie
              </button>
              <button
                className={['btn', 'filter-chip', sortOrder === 'oldest' ? 'btn-primary' : ''].join(' ').trim()}
                onClick={() => setQuery({ sort: 'oldest' })}
              >
                Najstaršie
              </button>
              <div className="muted-divider" />
              <button
                className={['btn', 'filter-chip', sortOrder === 'reminders' ? 'btn-primary' : ''].join(' ').trim()}
                onClick={() => setQuery({ sort: 'reminders' })}
              >
                S pripomienkou
              </button>
            </div>

            <div className="mt-4">
              {loading ? (
                <div className="flex flex-col gap-2">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="skeleton-card">
                      <div className="skeleton-line lg w-1/2" />
                      <div className="mt-2 skeleton-line w-full" />
                      <div className="mt-1.5 skeleton-line w-4/5" />
                      <div className="mt-3 skeleton-line sm w-1/3" />
                    </div>
                  ))}
                </div>
              ) : sortedEntries.length === 0 ? (
                <div className="p-12 text-center text-[var(--text-secondary)]">
                  <div className="text-5xl opacity-55">📓</div>
                  <div className="mt-2.5 text-[14px]">Žiadne záznamy</div>
                  <div className="mt-3.5">
                    <Link className="btn" to="/entries/new">
                      Vytvoriť prvý záznam
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {sortedEntries.map((e) => (
                    <EntryRow
                      key={e.id}
                      entry={e}
                      selected={loc.pathname === `/entries/${e.id}/edit`}
                      onOpen={() => nav(`/entries/${e.id}/edit`)}
                      onDelete={(id) => deleteEntry.mutate(id)}
                      categoryColor={e.category_name ? categoryColorMap[e.category_name] : undefined}
                      onPrefetch={(id) => {
                        void queryClient.prefetchQuery({
                          queryKey: queryKeys.entries.detail(id),
                          queryFn: () => prefetchEntryById(id),
                          staleTime: 10_000,
                        })
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="pane-scroll panel-enter p-5">
            <Routes>
              <Route path="new" element={<EntryEditorPage mode="create" />} />
              <Route path=":id/edit" element={<EntryEditorPage mode="edit" />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/entries" replace />} />
            </Routes>
          </div>
        )}
      </section>

      <div className="bottom-tabs">
        {mobileTabs.map((tab) => (
          <button
            key={tab.id}
            className={['tab-item', activeMobileTab === tab.id ? 'active' : ''].join(' ')}
            onClick={() => {
              setActiveMobileTab(tab.id)
              nav(tab.to)
            }}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
      <button className="fab" aria-label="Nový záznam" onClick={() => nav('/entries/new')}>
        +
      </button>
    </div>
  )
}

function EntryRow({
  entry,
  selected,
  onOpen,
  onDelete,
  categoryColor,
  onPrefetch,
}: {
  entry: Entry
  selected: boolean
  onOpen: () => void
  onDelete: (id: number) => void
  categoryColor?: string
  onPrefetch: (id: number) => void
}) {
  const hasReminder = entry.reminders?.some((r) => r.active)
  const [touchStartX, setTouchStartX] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)

  return (
    <div className={['entry-card-wrapper', revealed ? 'revealed' : ''].join(' ')}>
      <button className="entry-card-delete-reveal" onClick={() => onDelete(entry.id)} aria-label="Zmazať záznam">
        🗑
      </button>
      <button
        onMouseEnter={() => onPrefetch(entry.id)}
        onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
        onTouchMove={(e) => {
          if (touchStartX === null) return
          const delta = touchStartX - e.touches[0].clientX
          if (delta > 45) setRevealed(true)
          if (delta < -20) setRevealed(false)
        }}
        onTouchEnd={() => setTouchStartX(null)}
        onClick={onOpen}
        className={['entry-card', revealed ? 'revealed' : ''].join(' ')}
        style={{ textAlign: 'left', border: selected ? 'var(--border-strong)' : 'var(--border)' }}
      >
        <div className="flex items-start justify-between gap-3" style={{ gap: 'var(--space-3)' }}>
          <div className="min-w-0">
            <div className="text-[17px] font-medium text-[var(--text-primary)]">
              {entry.title}
            </div>
            <div className="mt-1 line-clamp-2 text-[13px] text-[var(--text-secondary)]" style={{ marginTop: 'var(--space-1)' }}>
              {entry.content}
            </div>
          </div>
          {entry.category_name ? <CategoryPill label={entry.category_name} color={categoryColor} size="sm" /> : null}
        </div>
        <div className="mt-2 flex items-center justify-between gap-2.5" style={{ marginTop: 'var(--space-2)', gap: 'var(--space-2)' }}>
          <div className="font-mono text-xs text-[var(--text-tertiary)]">
            {new Date(entry.updated_at).toLocaleString()}
          </div>
          {hasReminder ? (
            <span className="reminder-chip" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span className="reminder-chip-dot" style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--c-reminder)' }} />
              Pripomienka
            </span>
          ) : null}
        </div>
      </button>
    </div>
  )
}

