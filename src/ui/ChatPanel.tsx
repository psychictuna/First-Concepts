import { Button } from '@base-ui/react/button'
import {
  ArrowUp,
  Box,
  Check,
  ChevronDown,
  ChevronRight,
  CornerLeftUp,
  Gauge,
  Mic,
  Plus,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { bringBack, isFinished, nextPrompt, reopen, send, startOver } from '../model/actions'
import { ROLE_LABEL } from '../model/palettes'
import type { Option } from '../model/proposals'
import { getProposal, useAppState, type Message, type ProposalState } from '../model/store'
import { FrameIcon } from '../canvas/shapes/bodies'
import { DirectionCard, OutcomeBar } from './DirectionCard'
import { ICON } from './icon'
import { IconButton } from './IconButton'

// Sizes are measured from the reference at 2x and halved:
// 12px text on an 18px line, 16px icons in 28px hit areas.

export function ChatPanel({ className = '' }: { className?: string }) {
  const messages = useAppState((s) => s.messages)
  const thinking = useAppState((s) => s.thinking)
  const suggesting = useAppState((s) => !!nextPrompt(s) && !s.thinking && !s.review)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages.length, thinking, suggesting])

  return (
    <aside
      aria-label="Chat"
      className={`flex flex-col overflow-hidden rounded-[24px] border border-white bg-[#F8F8F7] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)] ${className}`}
    >
      <ChatHeader />
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-3 text-[12px] leading-[18px] text-ink-ui">
        {messages.length === 0 && !thinking && (
          <p className="mt-4 text-center text-[#7A7A7A]">Ask the agent to explore the design system.</p>
        )}
        <div className="flex flex-col gap-6">
          {messages.map((m) => (
            <MessageView key={m.id} message={m} />
          ))}
          {thinking && <Thinking label={thinking} />}
          <Suggestion />
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-2 p-2">
        <DirectionCard />
        <Bottom />
      </div>
    </aside>
  )
}

function ChatHeader() {
  const first = useAppState((s) => s.messages.find((m) => m.from === 'user'))
  const hasMessages = useAppState((s) => s.messages.length > 0)
  const title = first?.from === 'user' ? `@Design system ${first.text}` : 'New chat'
  return (
    <header className="flex h-[44px] shrink-0 items-center border-b border-[#E4E4E4] pr-[7px] pl-[15px]">
      <h1 className="flex min-w-0 flex-1 items-center gap-2 pr-4 text-[11.5px] font-medium text-ink-ui">
        <span className="truncate">{title}</span>
        <ChevronDown size={10} strokeWidth={2.4} aria-hidden="true" className="shrink-0 text-[#6F6F6F]" />
      </h1>
      <span className="flex gap-px">
        <IconButton label="New chat" onClick={hasMessages ? startOver : () => {}}>
          <NewChatIcon />
        </IconButton>
        <IconButton label="Collapse panel">
          <CollapseIcon />
        </IconButton>
      </span>
    </header>
  )
}

/** Square bubble with a plus outside its lower right corner, as in the reference. */
function NewChatIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.875" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v16l4.5-4.5H13" />
      <path d="M19 15v6M16 18h6" />
    </svg>
  )
}

/** Landscape panel icon with a left arrow, as in the reference. */
function CollapseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.875" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" />
      <path d="M8 5.5v13M15 9.5 12.5 12l2.5 2.5" />
    </svg>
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

function StatusLine({ children, shimmer = false }: { children: ReactNode; shimmer?: boolean }) {
  return (
    <p className="flex items-center gap-1.5 text-[#7A7A7A]">
      <span className={shimmer ? 'thinking' : ''}>{children}</span>
      <ChevronRight size={10} strokeWidth={2.4} aria-hidden="true" className="text-[#7A7A7A]" />
    </p>
  )
}

function Thinking({ label }: { label: string }) {
  const [secs, setSecs] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setSecs((x) => x + 1), 1000)
    return () => window.clearInterval(t)
  }, [])
  return (
    <StatusLine shimmer>
      {label} {secs > 0 ? `${secs}s` : ''}
    </StatusLine>
  )
}

function MessageView({ message }: { message: Message }) {
  if (message.from === 'user') {
    return (
      <div className="ml-[46px] rounded-2xl bg-[#F1F1F1] px-4 py-3">
        <span className="mr-1 inline-flex h-[18px] translate-y-[-1px] items-center gap-1 rounded bg-[#EAEAEA] px-1 align-middle text-[#7A7A7A]">
          <Box size={12} strokeWidth={2} aria-hidden="true" />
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
    <div>
      <div className="mb-3">
        <StatusLine>{proposal.thinking} 1s</StatusLine>
      </div>
      <p>{proposal.intro}</p>
      <ol className="-mx-2 mt-2 flex flex-col gap-1">
        {proposal.options.map((o, i) => (
          <OptionBlock key={o.id} p={p} option={o} index={i + 1} active={showing === o.id} />
        ))}
      </ol>
      {proposal.outro && <p className="mt-2">{proposal.outro}</p>}
      <MessageActions text={replyText(p)} />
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
      className={`scroll-my-2 rounded-xl px-2 py-1.5 transition-colors ${active ? 'bg-[#EBE7F2]' : ''} ${rejected ? 'text-[#7A7A7A]' : ''}`}
    >
      <div className="flex min-h-5 items-center justify-between gap-2">
        {status === 'open' ? (
          <Button
            onClick={() => reopen(p.proposal.id, option.id)}
            aria-pressed={active}
            aria-label={`${index}. ${option.name}. ${active ? 'Showing on the canvas' : 'Show on the canvas'}`}
            className={`rounded text-left font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent-ui ${active ? 'text-accent-ui' : 'text-ink-ui'}`}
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
      <p>{option.text}</p>
      {isPalette && (
        <ul className="mt-1 flex flex-col">
          {option.palette.swatches.map((s) => (
            <li key={s.role} className="flex items-center gap-1.5">
              <span className="font-medium">{ROLE_LABEL[s.role]}:</span>
              <span>{s.name}</span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#5C5C5C]">
                <span className="block h-2.5 w-2.5 rounded-[3px] ring-1 ring-black/10 ring-inset" style={{ backgroundColor: s.hex }} aria-hidden="true" />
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
  const tag = 'flex h-[18px] shrink-0 items-center rounded-full px-2 text-[11px] font-medium'
  if (status === 'rejected') {
    return (
      <span className="flex shrink-0 items-center gap-1.5 text-[11px]">
        <span className="text-[#7A7A7A]">Rejected</span>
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

function replyText(p: ProposalState): string {
  const { proposal } = p
  const options = proposal.options.map((o, i) => {
    const colors = o.changes.some((c) => c.kind === 'palette')
      ? '\n' + o.palette.swatches.map((s) => `  ${ROLE_LABEL[s.role]}: ${s.name} ${s.hex}`).join('\n')
      : ''
    return `${i + 1}. ${o.name}: ${o.text}${colors}`
  })
  return [proposal.intro, ...options, proposal.outro ?? ''].filter(Boolean).join('\n\n')
}

/** 20px buttons, 12px icons, 2px apart. Copy works; thumbs only mark the message here. */
function MessageActions({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const [vote, setVote] = useState<'up' | 'down' | null>(null)
  const small = { size: 12, strokeWidth: 2, 'aria-hidden': true } as const
  return (
    <div className="mt-3 -ml-[1px] flex items-center gap-0.5">
      <IconButton
        label={copied ? 'Copied' : 'Copy'}
        small
        muted
        onClick={() => {
          void navigator.clipboard?.writeText(text).then(() => {
            setCopied(true)
            window.setTimeout(() => setCopied(false), 1500)
          })
        }}
      >
        {copied ? <Check {...small} /> : <CopyIcon />}
      </IconButton>
      <IconButton label="Good response" pressed={vote === 'up'} small muted onClick={() => setVote((v) => (v === 'up' ? null : 'up'))}>
        <ThumbsUp {...small} />
      </IconButton>
      <IconButton label="Bad response" pressed={vote === 'down'} small muted onClick={() => setVote((v) => (v === 'down' ? null : 'down'))}>
        <ThumbsDown {...small} />
      </IconButton>
    </div>
  )
}

/** Two portrait pages, as in the reference copy icon. */
function CopyIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <rect x="8" y="2" width="12" height="16" rx="1.5" />
      <path d="M5 6v14.5A1.5 1.5 0 0 0 6.5 22H16" />
    </svg>
  )
}

/** Suggestion chip: 28px tall, fully rounded, 16px icon, 12px text. */
function Suggestion() {
  const prompt = useAppState(nextPrompt)
  const busy = useAppState((s) => !!s.thinking || !!s.review)
  const hasReply = useAppState((s) => s.messages.some((m) => m.from === 'agent'))
  if (!prompt || busy || !hasReply) return null
  return (
    <Button
      onClick={send}
      className="-mt-[12px] flex min-h-7 w-fit items-start gap-2 rounded-[14px] bg-[#EBE7F2] py-[5px] pr-3 pl-2.5 text-left text-accent-ui outline-none hover:bg-[#E3DDEE] focus-visible:ring-2 focus-visible:ring-accent-ui"
    >
      <CornerLeftUp {...ICON} className="mt-px shrink-0" />
      {prompt}
    </Button>
  )
}

/**
 * The chat box. Read-only: it holds the scripted prompt.
 * The mention chip sits inline at the start of the text, as in the reference.
 */
function Composer() {
  const prompt = useAppState(nextPrompt)
  const busy = useAppState((s) => !!s.thinking || !!s.review)
  const ready = !!prompt && !busy
  return (
    <form
      className="rounded-2xl border border-[#ECECEC] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
    >
      <div
        role="textbox"
        aria-readonly="true"
        aria-multiline="true"
        aria-label="Message"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            send()
          }
        }}
        className="min-h-[18px] px-2.5 pt-3 text-[12px] leading-[18px] text-ink-ui outline-none focus-visible:rounded-t-2xl focus-visible:ring-2 focus-visible:ring-accent-ui focus-visible:ring-inset"
      >
        {ready ? (
          <>
            <span className="mr-1 inline-flex h-4 translate-y-[-1px] items-center gap-[7px] rounded bg-[#EDE7F7] pr-[5px] pl-[3px] align-middle text-[11.5px] font-medium text-accent-ui">
              <FrameIcon className="h-[12px] w-[12px]" />
              Design system
            </span>
            {prompt}
          </>
        ) : (
          <span className="text-[#6B6B6B]">{busy ? 'Decide on the preview first' : 'Use @ or the “+” button to mention blocks'}</span>
        )}
      </div>
      <div className="mt-[13px] flex items-center gap-2 px-1.5 pb-1.5">
        <IconButton label="Mention a block">
          <Plus size={14} strokeWidth={2.15} aria-hidden="true" />
        </IconButton>
        <span className="flex-1" />
        <IconButton label="Response speed">
          <Gauge {...ICON} />
        </IconButton>
        <IconButton label="Voice input">
          <Mic {...ICON} />
        </IconButton>
        <Button
          type="submit"
          disabled={!ready}
          aria-label="Send"
          className={`flex h-7 w-7 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent-ui focus-visible:ring-offset-2 ${
            ready ? 'send-ready bg-accent-ui text-white' : 'bg-[#F1F1F1] text-[#9A9A9A]'
          }`}
        >
          <ArrowUp {...ICON} />
        </Button>
      </div>
    </form>
  )
}
