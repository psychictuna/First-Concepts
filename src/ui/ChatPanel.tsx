import { Button } from '@base-ui/react/button'
import { useEffect, useRef, useState } from 'react'
import { bringBack, isFinished, nextPrompt, reopen, send, startOver } from '../model/actions'
import { ROLE_LABEL } from '../model/palettes'
import type { Option } from '../model/proposals'
import { getProposal, useAppState, type Message, type ProposalState } from '../model/store'
import { FrameIcon } from '../canvas/shapes/bodies'
import { DirectionCard, OutcomeBar } from './DirectionCard'

export function ChatPanel({ className = '' }: { className?: string }) {
  const messages = useAppState((s) => s.messages)
  const thinking = useAppState((s) => s.thinking)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages.length, thinking])

  return (
    <aside
      aria-label="Chat"
      className={`flex flex-col overflow-hidden rounded-[20px] border border-black/5 bg-[#F8F8F7] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_30px_rgba(0,0,0,0.06)] ${className}`}
    >
      <header className="flex h-12 shrink-0 items-center border-b border-black/5 px-4">
        <h1 className="truncate text-[15px] font-medium text-neutral-900">Design system colours</h1>
      </header>
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 && !thinking && (
          <p className="mt-6 text-center text-[14px] text-neutral-500">Ask the agent to explore the design system.</p>
        )}
        <div className="flex flex-col gap-5">
          {messages.map((m) => (
            <MessageView key={m.id} message={m} />
          ))}
          {thinking && <Thinking label={thinking} />}
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-2 p-2">
        <DirectionCard />
        <Bottom />
      </div>
    </aside>
  )
}

function Bottom() {
  const finished = useAppState(isFinished)
  const reviewing = useAppState((s) => !!s.review)
  return (
    <>
      {!reviewing && <OutcomeBar finished={finished} onStartOver={startOver} />}
      <Composer />
    </>
  )
}

function Thinking({ label }: { label: string }) {
  const [secs, setSecs] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setSecs((x) => x + 1), 1000)
    return () => window.clearInterval(t)
  }, [])
  return (
    <p className="thinking text-[14px] text-neutral-500">
      {label} {secs > 0 ? `${secs}s` : ''}
    </p>
  )
}

function MessageView({ message }: { message: Message }) {
  if (message.from === 'user') {
    return (
      <div className="ml-8 rounded-2xl bg-[#EFEFEE] px-4 py-3 text-[15px] leading-relaxed text-neutral-900">
        <span className="mr-1.5 inline-flex translate-y-[-1px] items-center gap-1 rounded-md bg-[#E2E2E0] px-1.5 py-0.5 align-middle text-[13px] text-neutral-600">
          <FrameIcon className="h-3.5 w-3.5" />
          Design system
        </span>
        {message.text}
      </div>
    )
  }
  return <AgentReply proposalId={message.proposalId} />
}

function AgentReply({ proposalId }: { proposalId: string }) {
  const p = useAppState((s) => getProposal(s, proposalId))
  const showing = useAppState((s) => (s.review?.proposalId === proposalId ? s.review.showing : null))
  if (!p) return null
  const { proposal } = p
  return (
    <div className="text-[15px] leading-relaxed text-neutral-900">
      <p>{proposal.intro}</p>
      <ol className="mt-3 flex flex-col gap-2">
        {proposal.options.map((o, i) => (
          <OptionBlock key={o.id} p={p} option={o} index={i + 1} active={showing === o.id} />
        ))}
      </ol>
      {proposal.outro && <p className="mt-3">{proposal.outro}</p>}
    </div>
  )
}

function OptionBlock({ p, option, index, active }: { p: ProposalState; option: Option; index: number; active: boolean }) {
  const status = p.status[option.id]
  const rejected = status === 'rejected'
  const isPalette = option.changes.some((c) => c.kind === 'palette')
  const ref = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [active])
  return (
    <li
      ref={ref}
      className={`scroll-my-2 rounded-xl px-3 py-2 transition-colors ${active ? 'bg-[#EDE8F5] ring-1 ring-accent-ui/25' : ''} ${rejected ? 'text-neutral-500' : ''}`}
    >
      <div className="flex items-baseline justify-between gap-2">
        {status === 'open' ? (
          <Button
            onClick={() => reopen(p.proposal.id, option.id)}
            aria-pressed={active}
            aria-label={`${index}. ${option.name}. ${active ? 'Showing on the canvas' : 'Show on the canvas'}`}
            className={`rounded text-left font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent-ui ${active ? 'text-accent-ui' : 'text-neutral-900'}`}
          >
            {index}. {option.name}
          </Button>
        ) : (
          <span className="font-semibold">
            {index}. {option.name}
          </span>
        )}
        <StatusTag status={status} active={active} onBringBack={() => bringBack(p.proposal.id, option.id)} />
      </div>
      <p className="mt-0.5">{option.text}</p>
      {isPalette && (
        <ul className="mt-1.5 flex flex-col gap-0.5 text-[14px]">
          {option.palette.swatches.map((s) => (
            <li key={s.role} className="flex items-center gap-2">
              <span className="font-medium">{ROLE_LABEL[s.role]}:</span>
              <span>{s.name}</span>
              <span className="inline-flex items-center gap-1 font-mono text-[13px] text-neutral-600">
                <span className="block h-3 w-3 rounded-[3px] ring-1 ring-black/10 ring-inset" style={{ backgroundColor: s.hex }} aria-hidden="true" />
                {s.hex}
              </span>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

function StatusTag({ status, active, onBringBack }: { status: string | undefined; active: boolean; onBringBack: () => void }) {
  const tag = 'shrink-0 rounded-full px-2 py-0.5 text-[12px] font-medium'
  if (status === 'rejected') {
    return (
      <span className="flex shrink-0 items-center gap-1.5 text-[12px]">
        <span className="text-neutral-500">Rejected</span>
        <Button
          onClick={onBringBack}
          className="rounded font-semibold text-accent-ui underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent-ui"
        >
          Bring back
        </Button>
      </span>
    )
  }
  if (status === 'used') return <span className={`${tag} bg-[#E6E0EF] text-accent-ui`}>In use</span>
  if (status === 'kept') return <span className={`${tag} bg-[#E6E0EF] text-accent-ui`}>Kept</span>
  if (active) return <span className={`${tag} bg-accent-ui text-white`}>Showing</span>
  return null
}

function Composer() {
  const prompt = useAppState(nextPrompt)
  const busy = useAppState((s) => !!s.thinking || !!s.review)
  const ready = !!prompt && !busy
  return (
    <form
      className="rounded-2xl border border-black/5 bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
    >
      <label htmlFor="composer" className="sr-only">
        Message
      </label>
      <textarea
        id="composer"
        readOnly
        rows={ready ? 3 : 1}
        value={ready ? prompt : ''}
        placeholder={busy ? 'Decide on the preview first' : 'Ask about this canvas'}
        className="block w-full resize-none bg-transparent text-[15px] leading-snug text-neutral-900 outline-none placeholder:text-neutral-400"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            send()
          }
        }}
      />
      <div className="mt-1 flex justify-end">
        <Button
          type="submit"
          disabled={!ready}
          aria-label="Send"
          className={`flex h-8 w-8 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent-ui focus-visible:ring-offset-2 ${
            ready ? 'send-ready bg-accent-ui text-white' : 'bg-neutral-100 text-neutral-400'
          }`}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M7 12V2M7 2L2.5 6.5M7 2l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Button>
      </div>
    </form>
  )
}
