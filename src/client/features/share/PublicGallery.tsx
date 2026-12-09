import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Folder,
  LogIn,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import type { PublicNoteListItem } from '@shared/types'
import { PUBLIC_NAV_LINKS } from '@shared/site-config'
import { api } from '../../lib/api'
import { cn } from '../../lib/cn'
import { shortTime } from '../../lib/time'
import { Avatar, Logo } from '../../components/primitives'
import { t } from '../../lib/i18n'

export function PublicGallery() {
  const [notes, setNotes] = useState<PublicNoteListItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeFolder, setActiveFolder] = useState<string | null>(null)
  const [activeTag, setActiveTag] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setError(null)
    setNotes(null)
    api.share
      .list(controller.signal)
      .then((list) => {
        setNotes([...list].sort((left, right) => right.updatedAt - left.updatedAt))
      })
      .catch((caught: unknown) => {
        if ((caught as Error)?.name === 'AbortError') return
        setError(caught instanceof Error ? caught.message : String(caught))
      })
    return () => controller.abort()
  }, [attempt])

  const folders = useMemo(() => {
    const counts = new Map<string, number>()
    for (const note of notes ?? []) {
      if (note.folder) counts.set(note.folder, (counts.get(note.folder) ?? 0) + 1)
    }
    return [...counts.entries()].sort(
      (left, right) => right[1] - left[1] || left[0].localeCompare(right[0]),
    )
  }, [notes])

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const note of notes ?? []) {
      for (const tag of note.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
    return counts
  }, [notes])

  const tags = useMemo(
    () =>
      [...tagCounts.entries()]
        .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
        .slice(0, 20)
        .map(([tag]) => tag),
    [tagCounts],
  )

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
        note.author.name.toLowerCase().includes(needle) ||
        (note.folder ?? '').toLowerCase().includes(needle) ||
        note.tags.some((tag) => tag.toLowerCase().includes(needle))
      )
    })
  }, [notes, activeFolder, activeTag, query])

  const featured = notes?.[0] ?? null
  const hasFilters = Boolean(activeFolder || activeTag || query.trim())
  const loading = notes === null && !error

  const resetFilters = () => {
    setActiveFolder(null)
    setActiveTag(null)
    setQuery('')
  }

  return (
    <div className="portal-theme relative min-h-full scroll-smooth overflow-y-auto bg-[var(--bg-base)] text-[var(--text-primary)]">
      <PortalBackdrop />
      <Header />

      <main className="relative mx-auto w-full max-w-[1180px] px-5 sm:px-8">
        <section className="relative pb-12 pt-12 md:pb-14 md:pt-16 lg:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-12">
            <div className="anim-rise">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)]/80 py-1 pl-2 pr-3 text-[11px] font-medium text-[var(--text-secondary)] shadow-[var(--shadow-sm)] backdrop-blur">
                <span className="relative flex size-[5px]">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--accent)] opacity-70" />
                  <span className="relative inline-flex size-[5px] rounded-full bg-[var(--accent)]" />
                </span>
                {t('public.hero_eyebrow')}
                <span aria-hidden="true" className="text-[var(--border-strong)]">/</span>
                <span className="text-[var(--text-tertiary)]">{t('public.hero_eyebrow_meta')}</span>
              </span>

              <h1 className="mt-6 text-[35px] font-semibold leading-[1.16] tracking-[-0.035em] sm:text-[44px] lg:text-[50px]">
                <span className="block text-[var(--text-primary)]">{t('public.hero_title_lead')}</span>
                <span className="portal-text-gradient mt-1 block pb-1">
                  {t('public.hero_title_accent')}
                </span>
              </h1>

              <p className="mt-5 max-w-[48ch] text-pretty text-[14px] leading-[1.75] text-[var(--text-secondary)] sm:text-[14.5px]">
                {t('public.hero_subtitle')}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-2.5">
                <a
                  href="#notes"
                  className="group inline-flex h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-5 text-[13px] font-medium text-[var(--accent-contrast)] shadow-[0_12px_28px_-14px_var(--accent)] transition-[background-color,transform,box-shadow] duration-[var(--dur-base)] ease-[var(--ease-out)] hover:-translate-y-px hover:bg-[var(--accent-hover)] hover:shadow-[0_18px_34px_-16px_var(--accent)] active:translate-y-0"
                >
                  {t('public.browse_notes')}
                  <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                </a>
                {PUBLIC_NAV_LINKS[0] && (
                  <a
                    href={PUBLIC_NAV_LINKS[0].href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--text-secondary)] shadow-[var(--shadow-sm)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    <GithubMark className="size-[15px]" />
                    {t(PUBLIC_NAV_LINKS[0].labelKey)}
                  </a>
                )}
              </div>

              <dl className="mt-10 flex flex-wrap items-stretch gap-y-4">
                <Stat value={notes?.length ?? null} label={t('public.stats_notes')} />
                <Stat value={notes ? folders.length : null} label={t('public.stats_folders')} />
                <Stat value={notes ? tagCounts.size : null} label={t('public.stats_tags')} last />
              </dl>
            </div>

            <div className="anim-rise relative" style={{ animationDelay: '110ms' }}>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 rounded-[36px] bg-[radial-gradient(ellipse_at_35%_15%,var(--portal-glow-a),transparent_62%)] blur-2xl"
              />
              <FeaturedCard note={featured} loading={loading} error={error} />
            </div>
          </div>
        </section>

        <section id="notes" className="scroll-mt-24 pb-20">
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[var(--border-subtle)] pt-10">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                {t('public.archive_eyebrow')}
              </p>
              <h2 className="mt-1.5 text-[25px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                {t('public.all_notes')}
              </h2>
            </div>
            {filtered && (
              <p aria-live="polite" className="text-[12px] tabular text-[var(--text-quaternary)]">
                {t('public.result_count', { count: filtered.length })}
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="no-scrollbar -mx-1 flex flex-wrap gap-1.5 px-1 py-1">
              <FilterChip active={!activeFolder} onClick={() => setActiveFolder(null)} count={notes?.length}>
                {t('public.all')}
              </FilterChip>
              {folders.map(([folder, count]) => (
                <FilterChip
                  key={folder}
                  active={activeFolder === folder}
                  onClick={() => setActiveFolder(folder)}
                  count={count}
                >
                  {folder}
                </FilterChip>
              ))}
            </div>
            <SearchBox value={query} onChange={setQuery} className="lg:ml-auto lg:w-[248px]" />
          </div>

          <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1fr)_272px] lg:items-start lg:gap-8">
            <div>
              {loading ? (
                <SkeletonGrid />
              ) : error ? (
                <StatePanel
                  title={t('public.load_failed')}
                  description={error}
                  action={
                    <button
                      type="button"
                      onClick={() => setAttempt((value) => value + 1)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    >
                      <RefreshCw size={13} />
                      {t('common.retry')}
                    </button>
                  }
                />
              ) : filtered && filtered.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {filtered.map((note, index) => (
                    <NoteCard key={note.slug} note={note} index={index} />
                  ))}
                </div>
              ) : (
                <StatePanel
                  title={t('public.empty_title')}
                  description={hasFilters ? t('public.empty_filter') : t('public.empty_desc')}
                  action={
                    hasFilters ? (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                      >
                        <X size={13} />
                        {t('public.clear_filters')}
                      </button>
                    ) : (
                      <a
                        href="/login"
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 text-[12px] font-medium text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)]"
                      >
                        <LogIn size={13} />
                        {t('public.sign_in')}
                      </a>
                    )
                  }
                />
              )}
            </div>

            <aside className="space-y-4 lg:sticky lg:top-[86px] lg:self-start">
              <TagsPanel
                tags={tags}
                counts={tagCounts}
                activeTag={activeTag}
                onSelect={(tag) => setActiveTag((current) => (current === tag ? null : tag))}
              />
              <AboutPanel />
            </aside>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-base)]/82 backdrop-blur-xl">
      <div className="mx-auto flex h-[62px] max-w-[1180px] items-center gap-2 px-5 sm:gap-3 sm:px-8">
        <a href="/" className="portal-brand-link flex shrink-0 items-center gap-2.5">
          <Logo size={28} className="portal-logo-mark" />
          <span className="text-[16.5px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
            {t('common.product_name')}
          </span>
          <span className="hidden rounded-full border border-[var(--border-default)] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--text-tertiary)] sm:inline">
            {t('public.badge')}
          </span>
        </a>

        <nav
          aria-label={t('common.navigation')}
          className="ml-2 hidden items-center gap-0.5 md:flex"
        >
          <a
            href="/"
            aria-current="page"
            className="rounded-full bg-[var(--bg-active)] px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-primary)]"
          >
            {t('public.home')}
          </a>
          <a
            href="#notes"
            className="rounded-full px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {t('public.all_notes')}
          </a>
          <a
            href="#tags"
            className="rounded-full px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            {t('public.tags')}
          </a>
          {PUBLIC_NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="group inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] font-medium text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              {t(link.labelKey)}
              <ArrowUpRight
                size={12}
                className="opacity-60 transition-transform group-hover:-translate-y-px group-hover:translate-x-px"
              />
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {PUBLIC_NAV_LINKS[0] && (
            <a
              href={PUBLIC_NAV_LINKS[0].href}
              target="_blank"
              rel="noreferrer"
              aria-label={t('common.github')}
              className="inline-flex size-9 items-center justify-center rounded-full text-[var(--text-tertiary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] md:hidden"
            >
              <GithubMark className="size-[16px]" />
            </a>
          )}
          <a
            href="/login"
            className="group inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] pl-3 pr-2.5 text-[12.5px] font-medium text-[var(--text-secondary)] shadow-[var(--shadow-sm)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <LogIn size={14} className="opacity-80" />
            {t('public.sign_in')}
            <ArrowRight
              size={13}
              className="opacity-60 transition-transform group-hover:translate-x-0.5"
            />
          </a>
        </div>
      </div>
    </header>
  )
}

function Stat({ value, label, last }: { value: number | null; label: string; last?: boolean }) {
  return (
    <div className={cn('min-w-[92px] pr-7', !last && 'border-r border-[var(--border-subtle)]')}>
      <dd className="text-[21px] font-semibold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular">
        {value ?? <span className="text-[var(--text-quaternary)]">{'\u2014'}</span>}
      </dd>
      <dt className="mt-2 text-[10.5px] font-medium uppercase tracking-[0.14em] text-[var(--text-quaternary)]">
        {label}
      </dt>
    </div>
  )
}

function FeaturedCard({
  note,
  loading,
  error,
}: {
  note: PublicNoteListItem | null
  loading: boolean
  error: string | null
}) {
  if (loading) {
    return (
      <div className="rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 shadow-[var(--portal-card-shadow)]">
        <div className="skeleton h-3 w-24" />
        <div className="skeleton mt-5 h-5 w-11/12" />
        <div className="skeleton mt-2.5 h-5 w-3/4" />
        <div className="skeleton mt-5 h-3 w-full" />
        <div className="skeleton mt-2 h-3 w-5/6" />
        <div className="mt-7 flex items-center gap-2.5 border-t border-[var(--border-subtle)] pt-4">
          <div className="skeleton size-6 rounded-full" />
          <div className="skeleton h-3 w-20" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="relative overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-7 shadow-[var(--portal-card-shadow)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-from)] to-transparent opacity-60"
        />
        <Logo size={36} />
        <p className="mt-5 text-[18px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
          {t('public.load_failed')}
        </p>
        <p className="mt-1.5 text-pretty text-[12.5px] leading-[1.7] text-[var(--text-tertiary)]">
          {error}
        </p>
      </div>
    )
  }

  if (!note) {
    return (
      <div className="relative overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--portal-card-shadow)] sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-from)] to-transparent opacity-60"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
            <span className="size-1 rounded-full bg-[var(--accent)]" />
            {t('public.hero_eyebrow')}
          </span>
          <Logo size={22} />
        </div>

        <div aria-hidden="true" className="mt-7 space-y-2.5">
          <div className="h-2 w-3/5 rounded-full bg-[var(--bg-inset)]" />
          <div className="h-2 w-full rounded-full bg-[var(--bg-inset)]" />
          <div className="h-2 w-11/12 rounded-full bg-[var(--bg-inset)]" />
          <div className="h-2 w-4/5 rounded-full bg-[var(--bg-inset)]" />
          <div className="flex items-center gap-1 pt-1.5">
            <span className="h-3.5 w-[2px] animate-pulse rounded-full bg-[var(--accent)]" />
            <span className="h-3.5 w-7 rounded-full bg-[var(--bg-inset)]" />
          </div>
        </div>

        <div className="mt-7 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          <p className="text-[12px] text-[var(--text-secondary)]">{t('public.start_writing')}</p>
          <a
            href="/login"
            className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-[var(--accent)] transition-opacity hover:opacity-75"
          >
            {t('public.sign_in')}
            <ArrowRight size={13} />
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="absolute inset-x-2 bottom-[-7px] top-3 rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]/55"
      />
      <a
        href={`/s/${note.slug}`}
        className="group relative block overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--portal-card-shadow)] transition-[transform,box-shadow,border-color] duration-[var(--dur-base)] ease-[var(--ease-out)] hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[var(--portal-card-shadow-hover)] sm:p-7"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-from)] to-transparent opacity-70"
        />

        <div className="relative flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
            <span className="size-1 rounded-full bg-[var(--accent)]" />
            {t('public.featured')}
          </span>
          <time className="text-[11.5px] tabular text-[var(--text-quaternary)]">
            {shortTime(note.updatedAt)}
          </time>
        </div>

        <h2 className="relative mt-4 line-clamp-2 text-[21px] font-semibold leading-[1.34] tracking-[-0.025em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)] sm:text-[23px]">
          {note.title || t('common.untitled_note')}
        </h2>
        {note.excerpt && (
          <p className="relative mt-3 line-clamp-3 text-pretty text-[13px] leading-[1.72] text-[var(--text-tertiary)]">
            {note.excerpt}
          </p>
        )}
        {note.tags.length > 0 && (
          <div className="relative mt-4 flex flex-wrap gap-1">
            {note.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[var(--bg-inset)] px-2 py-0.5 text-[10.5px] text-[var(--text-tertiary)]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="relative mt-5 flex items-center gap-2.5 border-t border-[var(--border-subtle)] pt-4">
          <Avatar src={note.author.avatarUrl} name={note.author.name} size={24} />
          <span className="min-w-0 truncate text-[12px] font-medium text-[var(--text-secondary)]">
            {note.author.name}
          </span>
          {note.folder && (
            <span className="inline-flex min-w-0 items-center gap-1 rounded-full bg-[var(--bg-inset)] px-2 py-0.5 text-[10.5px] text-[var(--text-tertiary)]">
              <Folder size={10} className="shrink-0 text-[var(--accent)] opacity-80" />
              <span className="truncate">{note.folder}</span>
            </span>
          )}
          <span className="ml-auto inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-default)] text-[var(--text-tertiary)] transition-colors group-hover:border-[var(--accent)] group-hover:text-[var(--accent)]">
            <ArrowUpRight size={14} />
          </span>
        </div>
      </a>
    </div>
  )
}

function NoteCard({ note, index }: { note: PublicNoteListItem; index: number }) {
  return (
    <a
      href={`/s/${note.slug}`}
      className="anim-rise group flex h-full flex-col rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--portal-card-shadow)] transition-[transform,box-shadow,border-color] duration-[var(--dur-base)] ease-[var(--ease-out)] hover:-translate-y-[2px] hover:border-[var(--border-strong)] hover:shadow-[var(--portal-card-shadow-hover)]"
      style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
    >
      <div className="flex items-center justify-between gap-3">
        {note.folder ? (
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-[var(--text-tertiary)]">
            <Folder size={11} className="shrink-0 text-[var(--accent)] opacity-75" />
            <span className="truncate">{note.folder}</span>
          </span>
        ) : (
          <span />
        )}
        <time className="shrink-0 text-[11px] tabular text-[var(--text-quaternary)]">
          {shortTime(note.updatedAt)}
        </time>
      </div>

      <h3 className="mt-3 line-clamp-2 text-[16px] font-semibold leading-[1.4] tracking-[-0.015em] text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
        {note.title || t('common.untitled_note')}
      </h3>
      {note.excerpt && (
        <p className="mt-2 line-clamp-3 text-pretty text-[12.5px] leading-[1.68] text-[var(--text-tertiary)]">
          {note.excerpt}
        </p>
      )}

      <div className="mt-auto flex items-center gap-2 pt-4">
        <div className="flex min-w-0 flex-wrap gap-1">
          {note.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-[var(--bg-inset)] px-2 py-0.5 text-[10.5px] text-[var(--text-tertiary)]"
            >
              #{tag}
            </span>
          ))}
        </div>
        <span className="ml-auto inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[var(--text-quaternary)] transition-colors group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent)]">
          <ArrowUpRight size={13} />
        </span>
      </div>
    </a>
  )
}

function TagPill({
  tag,
  count,
  active,
  onClick,
}: {
  tag: string
  count: number
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      style={{ fontSize: `${11 + Math.min(count, 4) * 0.55}px` }}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-[3px] leading-[1.35] transition-colors',
        active
          ? 'border-transparent bg-[var(--accent)] text-[var(--accent-contrast)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:border-[var(--border-default)] hover:text-[var(--accent)]',
      )}
    >
      #{tag}
      <span className={cn('text-[9.5px] tabular', active ? 'opacity-70' : 'text-[var(--text-quaternary)]')}>
        {count}
      </span>
    </button>
  )
}

function TagsPanel({
  tags,
  counts,
  activeTag,
  onSelect,
}: {
  tags: string[]
  counts: Map<string, number>
  activeTag: string | null
  onSelect: (tag: string) => void
}) {
  return (
    <section
      id="tags"
      className="scroll-mt-24 rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--portal-card-shadow)]"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--text-quaternary)]">
          {t('public.tags')}
        </h3>
        <span className="text-[10.5px] tabular text-[var(--text-quaternary)]">{counts.size}</span>
      </div>
      <div className="mt-3.5 flex flex-wrap gap-2">
        {tags.length > 0 ? (
          tags.map((tag) => (
            <TagPill
              key={tag}
              tag={tag}
              count={counts.get(tag) ?? 0}
              active={activeTag === tag}
              onClick={() => onSelect(tag)}
            />
          ))
        ) : (
          <p className="text-[12px] text-[var(--text-quaternary)]">{t('public.no_tags')}</p>
        )}
      </div>
    </section>
  )
}

function AboutPanel() {
  const link = PUBLIC_NAV_LINKS[0]
  return (
    <section className="overflow-hidden rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--portal-card-shadow)]">
      <div className="p-5">
        <div className="flex items-center gap-2.5">
          <Logo size={30} />
          <div className="min-w-0">
            <p className="text-[13.5px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
              {t('common.product_name')}
            </p>
            <p className="mt-0.5 truncate text-[10.5px] font-medium text-[var(--text-quaternary)]">
              {t('public.self_hosted')}
            </p>
          </div>
        </div>
        <p className="mt-3.5 text-pretty text-[12px] leading-[1.72] text-[var(--text-tertiary)]">
          {t('public.about_body')}
        </p>
      </div>
      {link && (
        <a
          href={link.href}
          target="_blank"
          rel="noreferrer"
          className="group flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-5 py-3 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--accent)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <GithubMark className="size-[13px]" />
            {t(link.labelKey)}
          </span>
          <ArrowUpRight
            size={13}
            className="opacity-60 transition-transform group-hover:-translate-y-px group-hover:translate-x-px"
          />
        </a>
      )}
    </section>
  )
}

function Footer() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-base)]/60">
      <div className="mx-auto flex max-w-[1180px] flex-col gap-4 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--text-quaternary)]">
          <Logo size={19} />
          <span className="font-medium text-[var(--text-secondary)]">{t('common.product_name')}</span>
          <span aria-hidden="true">·</span>
          <span>{t('public.footer_note')}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11.5px] text-[var(--text-tertiary)]">
          {PUBLIC_NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-[var(--accent)]"
            >
              {t(link.labelKey)}
            </a>
          ))}
          <a href="/login" className="transition-colors hover:text-[var(--accent)]">
            {t('public.sign_in')}
          </a>
          <span aria-hidden="true" className="text-[var(--border-strong)]">·</span>
          <span className="tabular">{new Date().getFullYear()}</span>
        </div>
      </div>
    </footer>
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
    <div className={cn('group relative', className)}>
      <Search
        size={15}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-quaternary)] transition-colors group-focus-within:text-[var(--accent)]"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={t('public.search_placeholder')}
        placeholder={t('public.search_placeholder')}
        className="h-10 w-full appearance-none rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] pl-10 pr-9 text-[12.5px] text-[var(--text-primary)] shadow-[var(--shadow-sm)] transition-[border-color,box-shadow] duration-[var(--dur-fast)] placeholder:text-[var(--text-quaternary)] focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-ring)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label={t('common.clear')}
          className="absolute right-1.5 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-quaternary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <X size={13} />
        </button>
      )}
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  count,
  children,
}: {
  active: boolean
  onClick: () => void
  count?: number
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition-colors',
        active
          ? 'border-transparent bg-[var(--text-primary)] text-[var(--bg-base)]'
          : 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]',
      )}
    >
      {children}
      {count != null && (
        <span className={cn('text-[10.5px] tabular', active ? 'opacity-55' : 'text-[var(--text-quaternary)]')}>
          {count}
        </span>
      )}
    </button>
  )
}

function SkeletonGrid() {
  return (
    <div role="status" aria-label={t('common.loading')} className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
        >
          <div className="skeleton h-2.5 w-16" />
          <div className="skeleton mt-4 h-4 w-11/12" />
          <div className="skeleton mt-2 h-4 w-2/3" />
          <div className="skeleton mt-4 h-2.5 w-full" />
          <div className="skeleton mt-2 h-2.5 w-4/5" />
          <div className="skeleton mt-5 h-4 w-24" />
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
    <div className="rounded-[18px] border border-dashed border-[var(--border-default)] bg-[var(--bg-surface)]/55 px-6 py-14 text-center">
      <Logo size={38} className="mx-auto opacity-80" />
      <p className="mt-4 text-[14px] font-semibold text-[var(--text-primary)]">{title}</p>
      <p className="mx-auto mt-1.5 max-w-[340px] text-pretty text-[12px] leading-[1.7] text-[var(--text-quaternary)]">
        {description}
      </p>
      <div className="mt-5 flex justify-center">{action}</div>
    </div>
  )
}

function PortalBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[760px] overflow-hidden">
      <div className="portal-grid-bg absolute inset-0" />
      <div className="absolute -left-48 -top-52 size-[600px] rounded-full bg-[radial-gradient(circle,var(--portal-glow-a),transparent_66%)] blur-3xl" />
      <div className="absolute -right-40 -top-32 size-[540px] rounded-full bg-[radial-gradient(circle,var(--portal-glow-b),transparent_66%)] blur-3xl" />
    </div>
  )
}

function GithubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.59.23 2.76.11 3.05.73.81 1.18 1.84 1.18 3.1 0 4.43-2.69 5.41-5.25 5.69.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  )
}
