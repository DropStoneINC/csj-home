// アプリアイコン（public/icon.svg と同じ図柄）。ヘッダーなどでロゴとして使う
export default function AppLogo({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 256 256" className={className} aria-hidden>
      <defs>
        <radialGradient id="app-logo-pearl" cx="38%" cy="30%" r="72%">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.65" stopColor="#fff5f2" />
          <stop offset="1" stopColor="#f3c8c1" />
        </radialGradient>
      </defs>
      <rect width="256" height="256" rx="56" fill="#181818" />
      <path d="M129 41 192 74a9 9 0 0 1 5 8v47c0 38-25 67-68 86-43-19-68-48-68-86V82a9 9 0 0 1 5-8Z" fill="#f16a4c" />
      <path d="m98 121 23 23 39-33" fill="none" stroke="#181818" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="209" cy="175" r="13" fill="url(#app-logo-pearl)" />
      <circle cx="187" cy="191" r="16" fill="#fa4b24" />
    </svg>
  )
}
