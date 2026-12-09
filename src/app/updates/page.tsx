import type { Metadata } from 'next'
import { Bell, CheckCircle2, Sparkles, Wrench } from 'lucide-react'
import { PageTitle } from '@/components/ui'
import { UPDATE_NOTES, type UpdateKind } from '@/data/updates'

export const metadata: Metadata = {
  title: 'お知らせ・アップデート',
  description: 'CSJ 資格ラボの新機能や改善内容をご案内します',
}

const KIND = {
  new: { label: '新機能', icon: Sparkles, className: 'bg-accent-soft text-accent' },
  improvement: { label: '改善', icon: CheckCircle2, className: 'bg-ok-soft text-ok' },
  fix: { label: '修正', icon: Wrench, className: 'bg-warn-soft text-warn' },
} satisfies Record<UpdateKind, { label: string; icon: typeof Sparkles; className: string }>

export default function UpdatesPage() {
  return (
    <div>
      <PageTitle title="お知らせ・アップデート" description="新機能や使いやすさの改善など、アプリの更新内容をお知らせします。" />

      {UPDATE_NOTES.length ? (
        <div className="space-y-4">
          {UPDATE_NOTES.map((note, index) => (
            <article key={note.id} className="card overflow-hidden">
              <div className="border-b border-line bg-sunken/50 px-5 py-3 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <time dateTime={note.date} className="tabular text-sm text-muted">{note.dateLabel}</time>
                  {index === 0 && <span className="chip bg-accent-soft text-accent">最新</span>}
                </div>
              </div>
              <div className="p-5 sm:p-6">
                <h2 className="text-lg font-bold">{note.title}</h2>
                <p className="mt-1 text-sm leading-6 text-muted">{note.summary}</p>
                <ul className="mt-5 space-y-3">
                  {note.changes.map((change, changeIndex) => {
                    const kind = KIND[change.kind]
                    return (
                      <li key={`${note.id}-${changeIndex}`} className="flex items-start gap-3">
                        <span className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${kind.className}`}>
                          <kind.icon className="h-3.5 w-3.5" aria-hidden />
                          {kind.label}
                        </span>
                        <span className="text-sm leading-6">{change.text}</span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card flex flex-col items-center px-5 py-12 text-center">
          <Bell className="h-8 w-8 text-muted" aria-hidden />
          <p className="mt-3 font-semibold">現在お知らせはありません</p>
          <p className="mt-1 text-sm text-muted">新しいアップデートがあると、ここに表示されます。</p>
        </div>
      )}
    </div>
  )
}
