import { Button } from '@base-ui/react/button'
import {
  ArrowUp,
  Box,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  CornerLeftUp,
  Gauge,
  MessageSquarePlus,
  Mic,
  PanelLeftClose,
  Plus,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { bringBack, isFinished, nextPrompt, reopen, send, startOver } from '../model/actions'
import { ROLE_LABEL } from '../model/palettes'
import type { Option } from '../model/proposals'
import { getProposal, useAppState, type Message, type ProposalState } from '../model/store'
import { FrameIcon } from '../canvas/shapes/bodies'
import { DirectionCard, OutcomeBar } from './DirectionCard'
import { IconButton } from './IconButton'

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
      className={`flex flex-col overflow-hidden rounded-[20px] border border-black/5 bg-[#F8F8F7] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_10px_30px_rgba(0,0,0,0.06)] ${className}`}
    >
      <ChatHeader />
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 && !thinking && (
          <p className="mt-6 text-center text-[14px] text-neutral-500">Ask the agent to explore the design system.</p>
        )}
        <div className="flex flex-col gap-5">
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
    <p className="flex items-center gap-1 text-[14px]">
      <span className="thinking">
        {label} {secs > 0 ? `${secs}s` : ''}
      </span>
      <ChevronRight size={14} aria-hidden="true" className="text-neutral-400" />
    </p>
  )
}

function MessageView({ message }: { message: Message }) {
  if (message.from === 'user') {
    return (
      <div className="ml-8 rounded-2xl bg-[#EFEFEE] px-4 py-3 text-[15px] leading-relaxed text-neutral-900">
        <span className="mr-1.5 inline-flex translate-y-[-1px] items-center gap-1 rounded-md bg-[#E2E2E0] px-1.5 py-0.5 align-middle text-[14px] text-neutral-500">
          <Box size={14} strokeWidth={1.75} aria-hidden="true" />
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
      <p className="mb-3 flex items-center gap-1 text-[14px] text-neutral-500">
        {proposal.thinking} 1s
        <ChevronRight size={14} aria-hidden="true" className="text-neutral-400" />
      </p>
      <p>{proposal.intro}</p>
      <ol className="mt-3 flex flex-col gap-2">
        {proposal.options.map((o, i) => (
          <OptionBlock key={o.id} p={p} option={o} index={i + 1} active={showing === o.id} />
        ))}
      </ol>
      {proposal.outro && <p className="mt-3">{proposal.outro}</p>}
      <MessageActions text={replyText(p)} />
    </div>
  )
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

/** Copy works. Thumbs only mark the message here; nothing is sent anywhere. */
function MessageActions({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const [vote, setVote] = useState<'up' | 'down' | null>(null)
  const icon = { size: 16, strokeWidth: 1.75, 'aria-hidden': true } as const
  return (
    <div className="mt-3 -ml-1.5 flex items-center gap-0.5 text-neutral-500">
      <IconButton
        label={copied ? 'Copied' : 'Copy'}
        className="text-neutral-500"
        onClick={() => {
          void navigator.clipboard?.writeText(text).then(() => {
            setCopied(true)
            window.setTimeout(() => setCopied(false), 1500)
          })
        }}
      >
        {copied ? <Check {...icon} /> : <Copy {...icon} />}
      </IconButton>
      <IconButton label="Good response" pressed={vote === 'up'} className="text-neutral-500 aria-pressed:text-accent-ui" onClick={() => setVote((v) => (v === 'up' ? null : 'up'))}>
        <ThumbsUp {...icon} />
      </IconButton>
      <IconButton label="Bad response" pressed={vote === 'down'} className="text-neutral-500 aria-pressed:text-accent-ui" onClick={() => setVote((v) => (v === 'down' ? null : 'down'))}>
        <ThumbsDown {...icon} />
      </IconButton>
    </div>
  )
}

function ChatHeader() {
  const first = useAppState((s) => s.messages.find((m) => m.from === 'user'))
  const hasMessages = useAppState((s) => s.messages.length > 0)
  const title = first?.from === 'user' ? `@Design system ${first.text}` : 'New chat'
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-black/5 pr-2 pl-4">
      <h1 className="flex min-w-0 flex-1 items-center gap-1.5 text-[15px] font-medium text-neutral-900">
        <span className="truncate">{title}</span>
        <ChevronDown size={14} aria-hidden="true" className="shrink-0 text-neutral-500" />
      </h1>
      <IconButton label="New chat" onClick={startOver} disabled={!hasMessages}>
        <MessageSquarePlus size={18} strokeWidth={1.75} aria-hidden="true" />
      </IconButton>
      <IconButton label="Collapse panel">
        <PanelLeftClose size={18} strokeWidth={1.75} aria-hidden="true" />
      </IconButton>
    </header>
  )
}

/** The next prompt as a suggestion chip under the last reply. */
function Suggestion() {
  const prompt = useAppState(nextPrompt)
  const busy = useAppState((s) => !!s.thinking || !!s.review)
  const hasReply = useAppState((s) => s.messages.some((m) => m.from === 'agent'))
  if (!prompt || busy || !hasReply) return null
  return (
    <Button
      onClick={send}
      className="flex w-fit items-start gap-2.5 rounded-xl bg-[#EDE8F5] px-3 py-2 text-left text-[15px] text-accent-ui outline-none hover:bg-[#E6E0EF] focus-visible:ring-2 focus-visible:ring-accent-ui"
    >
      <CornerLeftUp size={16} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0" />
      {prompt}
    </Button>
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
  const icon = { size: 18, strokeWidth: 1.75, 'aria-hidden': true } as const
  return (
    <form
      className="rounded-2xl border border-black/5 bg-white px-3 pt-3 pb-2 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
    >
      <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-md bg-[#EDE8F5] px-1.5 py-0.5 text-[14px] text-accent-ui">
        <FrameIcon className="h-3.5 w-3.5" />
        Design system
      </span>
      <label htmlFor="composer" className="sr-only">
        Message
      </label>
      <textarea
        id="composer"
        readOnly
        rows={ready ? 3 : 1}
        value={ready ? prompt : ''}
        placeholder={busy ? 'Decide on the preview first' : 'Use @ or the "+" button to mention blocks'}
        className="block w-full resize-none bg-transparent text-[15px] leading-snug text-neutral-900 outline-none placeholder:text-neutral-400"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            send()
          }
        }}
      />
      <div className="mt-1 flex items-center gap-1">
        <IconButton label="Mention a block">
          <Plus {...icon} />
        </IconButton>
        <span className="flex-1" />
        <IconButton label="Response speed">
          <Gauge {...icon} />
        </IconButton>
        <IconButton label="Voice input">
          <Mic {...icon} />
        </IconButton>
        <Button
          type="submit"
          disabled={!ready}
          aria-label="Send"
          className={`ml-1 flex h-9 w-9 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent-ui focus-visible:ring-offset-2 ${
            ready ? 'send-ready bg-accent-ui text-white' : 'bg-neutral-100 text-neutral-400'
          }`}
        >
          <ArrowUp size={18} strokeWidth={2} aria-hidden="true" />
        </Button>
      </div>
    </form>
  )
}
