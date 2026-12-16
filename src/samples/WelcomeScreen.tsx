import type { CSSProperties } from 'react'
import { DuskWindow } from './Illustration'
import { PhoneFrame } from './PhoneFrame'

export function WelcomeScreen({ vars, paletteName }: { vars: CSSProperties; paletteName: string }) {
  return (
    <PhoneFrame style={vars} label={`Welcome screen in the ${paletteName} palette`}>
      <div className="flex flex-1 flex-col px-6 pt-6 pb-7">
        <DuskWindow className="block w-full" />
        <h3 className="font-display mt-8 text-[30px] leading-[1.1]" style={{ color: 'var(--i)' }}>
          A quiet end to the day
        </h3>
        <p className="mt-3 text-[15px] leading-snug" style={{ color: 'var(--i)' }}>
          Write down one thing before you sleep.
        </p>
        <div className="mt-auto flex flex-col items-stretch gap-2">
          <span
            className="flex h-12 items-center justify-center rounded-full text-[15px] font-semibold"
            style={{ backgroundColor: 'var(--p)', color: 'var(--on-p)' }}
          >
            Start tonight’s page
          </span>
          <span className="flex h-10 items-center justify-center text-[14px] font-medium" style={{ color: 'var(--i)' }}>
            Not now
          </span>
        </div>
      </div>
    </PhoneFrame>
  )
}
