export type UpdateKind = 'new' | 'improvement' | 'fix'

export interface UpdateNote {
  id: string
  date: string
  dateLabel: string
  title: string
  summary: string
  changes: Array<{
    kind: UpdateKind
    text: string
  }>
}

/**
 * 利用者に知らせたい更新を新しい順に追加します。
 * id を変更すると、すでにこの画面を見た利用者にも新着として表示されます。
 */
export const UPDATE_NOTES: UpdateNote[] = [
  {
    id: '2026-12-10-study-dashboard',
    date: '2026-12-10',
    dateLabel: '2026年12月10日',
    title: '学習レポートとマイページを追加しました',
    summary: '学習のペースを振り返り、目標や表示モードをマイページから設定できるようになりました。',
    changes: [
      { kind: 'new', text: '学習レポートで直近7・14・30日間の解答数、分野別の正答率、模擬試験の成績を確認できます' },
      { kind: 'new', text: 'マイページで受験予定日と1日の目標を設定し、ライト・ダーク・時間指定の自動切替を選べます' },
      { kind: 'improvement', text: 'PCではサイドメニュー、スマートフォンでは下部ナビから主要画面に移動できます。対応ブラウザではアプリとしてインストールできます' },
      { kind: 'fix', text: 'スマートフォンで受験予定日の入力欄が学習設定カードからはみ出す表示を修正しました' },
    ],
  },
  {
    id: '2026-12-10-updates-menu',
    date: '2026-12-10',
    dateLabel: '2026年12月10日',
    title: 'お知らせ・アップデート画面を追加しました',
    summary: 'アプリの新機能や改善内容を、いつでも一覧で確認できるようになりました。',
    changes: [
      { kind: 'new', text: 'メニューに「お知らせ」を追加しました' },
      { kind: 'new', text: 'アップデート内容を時系列で確認できるようになりました' },
      { kind: 'improvement', text: '未確認の更新があると、メニューに新着マークが表示されます' },
    ],
  },
]

export const LATEST_UPDATE_ID = UPDATE_NOTES[0]?.id ?? ''
