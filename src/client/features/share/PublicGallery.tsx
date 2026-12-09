import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, LogIn, RefreshCw, Search, X } from 'lucide-react'
import type { PublicNoteListItem } from '@shared/types'
import { PUBLIC_NAV_LINKS } from '@shared/site-config'
import { api } from '../../lib/api'
import { cn } from '../../lib/cn'
import { shortTime } from '../../lib/time'
import { Logo } from '../../components/primitives'
import { t } from '../../lib/i18n'

const PAGE_SIZE = 48
const TAG_LIMIT = 12

interface PublicNotesResult {
  notes: PublicNoteListItem[] | null
  error: string | null
}

let publicNotesRequest: Promise<PublicNotesResult> | null = null

function fetchPublicNotes(force = false): Promise<PublicNotesResult> {
  if (force) publicNotesRequest = null
  if (!publicNotesRequest) {
    publicNotesRequest = api.share
      .list()
      .then((list) => ({
        notes: [...list].sort((left, right) => right.updatedAt - left.updatedAt),
        error: null,
      }))
      .catch((caught: unknown) => ({
        notes: null,
        error: caught instanceof Error ? caught.message : String(caught),
      }))
  }
  return publicNotesRequest
}

export function prefetchPublicNotes(): void {
  void fetchPublicNotes()
}

export function PublicGallery() {
  const [notes, setNotes] = useState<PublicNoteListItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeFolder, setActiveFolder] = useState<string | null>(null)
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [limit, setLimit] = useState(PAGE_SIZE)

  useEffect(() => {
    let active = true
    setError(null)
    if (attempt > 0) setNotes(null)
    fetchPublicNotes(attempt > 0).then((result) => {
      if (!active) return
      setNotes(result.notes)
      setError(result.error)
    })
    return () => {
      active = false
    }
  }, [attempt])

  const folders = useMemo(() => {
    const counts = new Map<string, number>()
    for (const note of notes ?? []) {
      if (note.folder) counts.set(note.folder, (counts.get(note.folder) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
      .map(([folder]) => folder)
  }, [notes])

  const tags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const note of notes ?? []) {
      for (const tag of note.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
      .slice(0, TAG_LIMIT)
      .map(([tag]) => tag)
  }, [notes])

  const filtered = useMemo(() => {
    if (!notes) return null
    const needle = query.trim().toLowerCase()
    return notes.filter((note) => {
      if (activeFolder && note.folder !== activeFolder) return false
      if (activeTag && !note.tags.includes(activeTag)) return false
      if (!needle) return true
      return (
        note.title.toLowerCase().includes(needle) ||
        note.excerpt.toLowerCase().includes(needle) ||
        (note.folder ?? '').toLowerCase().includes(needle) ||
        note.tags.some((tag) => tag.toLowerCase().includes(needle))
      )
    })
  }, [notes, activeFolder, activeTag, query])

  const visible = filtered ? filtered.slice(0, limit) : null
  const hasFilters = Boolean(activeFolder || activeTag || query.trim())
  const loading = notes === null && !error

  const resetFilters = () => {
    setActiveFolder(null)
    setActiveTag(null)
    setQuery('')
  }

  return (
    <div className="portal-theme flex min-h-full flex-col overflow-y-auto bg-[var(--bg-base)] text-[var(--text-primary)]">
      <Header />

      <main className="mx-auto w-full max-w-[1920px] flex-1 px-5 sm:px-8 lg:px-12 2xl:px-16">
        <section className="flex flex-col gap-5 pb-7 pt-8 sm:flex-row sm:items-end sm:justify-between sm:pt-10">
          <div className="min-w-0">
            <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[30px]">
              {t('public.all_notes')}
            </h1>
            <p className="mt-1.5 max-w-[64ch] text-[13px] leading-relaxed text-[var(--text-tertiary)]">
              {t('public.hero_subtitle')}
            </p>
          </div>
          <SearchBox value={query} onChange={setQuery} className="w-full shrink-0 sm:w-[280px]" />
        </section>

        <div className="space-y-2.5 border-y border-[var(--border-subtle)] py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <FilterChip
              active={!activeFolder && !activeTag}
              onClick={() => {
                setActiveFolder(null)
                setActiveTag(null)
              }}
            >
              {t('public.all')}
            </FilterChip>
            {folders.map((folder) => (
              <FilterChip
                key={folder}
                active={activeFolder === folder}
                onClick={() => setActiveFolder((current) => (current === folder ? null : folder))}
              >
                {folder}
              </FilterChip>
            ))}
          </div>
          {tags.length > 0 && (
            <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
              {tags.map((tag) => (
                <TagChip
                  key={tag}
                  active={activeTag === tag}
                  onClick={() => setActiveTag((current) => (current === tag ? null : tag))}
                >
                  #{tag}
                </TagChip>
              ))}
            </div>
          )}
        </div>

        <section className="pb-16">
          <div className="flex min-h-[40px] items-center justify-between gap-3 py-2.5 text-[11.5px] text-[var(--text-quaternary)]">
            <span aria-live="polite" className="tabular">
              {filtered && filtered.length > 0 ? t('public.result_count', { count: filtered.length }) : ''}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-[11.5px] text-[var(--text-tertiary)] transition-colors hover:text-[var(--accent)]"
              >
                <X size={12} />
                {t('public.clear_filters')}
              </button>
            )}
          </div>

          {loading ? (
            <NoteSkeleton />
          ) : error ? (
            <StatePanel
              title={t('public.load_failed')}
              description={error}
              action={
                <button
                  type="button"
                  onClick={() => setAttempt((value) => value + 1)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-default)] px-3 text-[12px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  <RefreshCw size={12} />
                  {t('common.retry')}
                </button>
              }
            />
          ) : visible && visible.length > 0 ? (
            <>
              <div>
                {visible.map((note) => (
                  <NoteItem key={note.slug} note={note} />
                ))}
              </div>
              {filtered && filtered.length > visible.length && (
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setLimit((value) => value + PAGE_SIZE)}
                    className="inline-flex h-9 items-center rounded-full border border-[var(--border-default)] px-4 text-[12px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    {t('public.load_more', { count: filtered.length - visible.length })}
                  </button>
                </div>
              )}
            </>
          ) : (
            <StatePanel
              title={hasFilters ? t('public.empty_filter') : t('public.empty_title')}
              description={hasFilters ? t('public.empty_filter_hint') : t('public.empty_desc')}
              action={
                hasFilters ? (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-default)] px-3 text-[12px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    {t('public.clear_filters')}
                  </button>
                ) : (
                  <a
                    href="/login"
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 text-[12px] font-medium text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)]"
                  >
                    <LogIn size={12} />
                    {t('public.sign_in')}
                  </a>
                )
              }
            />
          )}
        </section>
      </main>

      <Footer />
    </div>
  )
}

function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-base)]">
      <div className="mx-auto flex h-14 max-w-[1920px] items-center gap-3 px-5 sm:px-8 lg:px-12 2xl:px-16">
        <a href="/" className="flex shrink-0 items-center gap-2.5">
          <Logo size={24} />
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            {t('common.product_name')}
          </span>
        </a>
        <div className="ml-auto flex items-center gap-1.5">
          {PUBLIC_NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              aria-label={t(link.labelKey)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <GithubMark className="size-[14px]" />
              <span className="hidden sm:inline">{t(link.labelKey)}</span>
            </a>
          ))}
          <a
            href="/login"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 text-[12.5px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <LogIn size={13} />
            {t('public.sign_in')}
          </a>
        </div>
      </div>
    </header>
  )
}

function NoteItem({ note }: { note: PublicNoteListItem }) {
  return (
    <a
      href={`/s/${note.slug}`}
      className="group grid gap-2 border-t border-[var(--border-subtle)] py-5 md:grid-cols-[minmax(0,1fr)_220px] md:items-start md:gap-10"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-quaternary)] md:hidden">
          <time className="tabular">{shortTime(note.updatedAt)}</time>
          {note.folder && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate text-[var(--text-tertiary)]">{note.folder}</span>
            </>
          )}
          <ArrowUpRight size={13} className="ml-auto shrink-0 opacity-40" />
        </div>

        <h2 className="line-clamp-2 text-[17px] font-semibold leading-[1.45] tracking-[-0.015em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
          {note.title || t('common.untitled_note')}
        </h2>
        {note.excerpt && (
          <p className="mt-1.5 line-clamp-2 max-w-[92ch] text-[13px] leading-[1.65] text-[var(--text-tertiary)]">
            {note.excerpt}
          </p>
        )}
        {note.tags.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-[var(--text-quaternary)]">
            {note.tags.slice(0, 4).map((tag) => (
              <span key={tag}>#{tag}</span>
            ))}
          </div>
        )}
      </div>

      <div className="hidden min-w-0 items-center justify-end gap-2 pt-1 text-[11.5px] text-[var(--text-quaternary)] md:flex">
        {note.folder && (
          <>
            <span className="max-w-[110px] truncate text-[var(--text-tertiary)]">{note.folder}</span>
            <span aria-hidden="true">·</span>
          </>
        )}
        <time className="shrink-0 tabular">{shortTime(note.updatedAt)}</time>
        <ArrowUpRight
          size={13}
          className="shrink-0 opacity-40 transition-opacity group-hover:opacity-100"
        />
      </div>
    </a>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-7 shrink-0 items-center rounded-full border px-2.5 text-[12px] transition-colors',
        active
          ? 'border-transparent bg-[var(--text-primary)] text-[var(--bg-base)]'
          : 'border-[var(--border-default)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]',
      )}
    >
      {children}
    </button>
  )
}

function TagChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-6 shrink-0 items-center rounded-full px-2 text-[11px] transition-colors',
        active
          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
          : 'text-[var(--text-quaternary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-secondary)]',
      )}
    >
      {children}
    </button>
  )
}

function SearchBox({
  value,
  onChange,
  className,
}: {
  value: string
  onChange: (value: string) => void
  className?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <Search
        size={14}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-quaternary)]"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={t('public.search_placeholder')}
        placeholder={t('public.search_placeholder')}
        className="h-9 w-full appearance-none rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] pl-9 pr-8 text-[12.5px] text-[var(--text-primary)] transition-[border-color,box-shadow] placeholder:text-[var(--text-quaternary)] focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-ring)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={t('common.clear')}
          className="absolute right-1 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-quaternary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <X size={12} />
        </button>
      )}
    </div>
  )
}

function NoteSkeleton() {
  return (
    <div role="status" aria-label={t('common.loading')}>
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="grid gap-2 border-t border-[var(--border-subtle)] py-5 md:grid-cols-[minmax(0,1fr)_220px] md:gap-10"
        >
          <div>
            <div className="h-3.5 w-2/5 rounded bg-[var(--bg-inset)]" />
            <div className="mt-3 h-2.5 w-11/12 rounded bg-[var(--bg-inset)]" />
            <div className="mt-2 h-2.5 w-3/4 rounded bg-[var(--bg-inset)]" />
          </div>
          <div className="hidden md:block">
            <div className="ml-auto h-2.5 w-24 rounded bg-[var(--bg-inset)]" />
          </div>
        </div>
      ))}
    </div>
  )
}

function StatePanel({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center border-t border-[var(--border-subtle)] py-20 text-center">
      <Logo size={28} className="opacity-70" />
      <p className="mt-3 text-[13.5px] font-medium text-[var(--text-secondary)]">{title}</p>
      <p className="mt-1.5 max-w-[380px] text-[12px] leading-relaxed text-[var(--text-quaternary)]">
        {description}
      </p>
      <div className="mt-4">{action}</div>
    </div>
  )
}

function Footer() {
  const link = PUBLIC_NAV_LINKS[0]
  return (
    <footer className="border-t border-[var(--border-subtle)]">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-between gap-3 px-5 py-5 text-[11px] text-[var(--text-quaternary)] sm:px-8 lg:px-12 2xl:px-16">
        <span className="flex items-center gap-2">
          <Logo size={16} />
          <span className="text-[var(--text-tertiary)]">{t('common.product_name')}</span>
        </span>
        <span className="flex items-center gap-4">
          {link && (
            <a
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[var(--accent)]"
            >
              {t(link.labelKey)}
            </a>
          )}
          <span className="tabular">{new Date().getFullYear()}</span>
        </span>
      </div>
    </footer>
  )
}

function GithubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.73.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.41-5.25 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  )
}
