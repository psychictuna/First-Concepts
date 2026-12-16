import type { CSSProperties, ReactNode } from 'react'

/** A phone-sized screen. The palette variables are set on it by the caller. */
export function PhoneFrame({ style, label, children }: { style: CSSProperties; label: string; children: ReactNode }) {
  return (
    <div
      role="img"
      aria-label={label}
      className="tok relative flex h-full w-full flex-col overflow-hidden rounded-[34px] border-[6px] border-white shadow-[0_1px_2px_rgba(0,0,0,0.06),0_8px_24px_rgba(0,0,0,0.06)]"
      style={{ ...style, backgroundColor: 'var(--c)', color: 'var(--i)' }}
    >
      <div className="flex items-center justify-between px-6 pt-3 pb-1 text-[11px] font-semibold" style={{ color: 'var(--i)' }}>
        <span>9:41</span>
        <span className="flex gap-1" aria-hidden="true">
          <span className="block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--i)' }} />
          <span className="block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--i)' }} />
          <span className="block h-1.5 w-3 rounded-full" style={{ backgroundColor: 'var(--i)' }} />
        </span>
      </div>
      {children}
    </div>
  )
}
