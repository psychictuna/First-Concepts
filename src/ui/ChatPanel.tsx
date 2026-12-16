import { Button } from '@base-ui/react/button'
import { ArrowUp, Check, ChevronDown, ChevronRight, CornerLeftUp, Gauge, Mic, Palette, Plus, RotateCcw, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { bringBack, isBusy, isFinished, nextPrompt, reopen, send, startOver, undecidedProposal } from '../model/actions'
import { CHAT_ROLE_LABEL } from '../model/palettes'
import { MS_PER_WORD, firstWords, replyPieces, wordCount, listedSwatches, type Option, type Proposal } from '../model/proposals'
import { getProposal, useAppState, type Message, type ProposalState } from '../model/store'
import { DirectionCard } from './DirectionCard'
import { ICON } from './icon'
import { IconButton } from './IconButton'
import { NewChat } from './NewChat'

// Sizes are measured from the reference at 2x and halved:
// 12px text on an 18px line, 16px icons in 28px hit areas.

export function ChatPanel({ className = '' }: { className?: string }) {
  const messages = useAppState((s) => s.messages)
  const thinking = useAppState((s) => s.thinking)
  const working = useAppState((s) => !!s.thinking || !!s.writing)
  const suggesting = useAppState((s) => !!nextPrompt(s) && !isBusy(s))
  const reviewing = useAppState((s) => !!s.review)
  const finished = useAppState(isFinished)
  const scrollRef = useRef<HTMLDivElement>(null)
  const lastUser = messages.findLastIndex((m) => m.from === 'user')

  // The bottom area changes height when the card swaps with the chat box, so follow the end.
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages.length, thinking, suggesting, reviewing, finished])

  return (
    <aside
      aria-label="Chat"
      className={`flex flex-col overflow-hidden rounded-[24px] border border-white bg-[#F8F8F7] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)] ${className}`}
    >
      <ChatHeader />
      <div
        ref={scrollRef}
        data-chat-scroll
        className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-3 text-[12px] leading-[18px] text-ink-ui"
      >
        {messages.length === 0 && !thinking && <NewChat />}
        <div className="flex flex-col">
          {messages.map((m, i) =>
            m.from === 'user' ? (
              <div key={m.id} className={i === 0 ? '' : 'mt-3'}>
                <UserMessage message={m} working={working && i === lastUser} />
              </div>
            ) : (
              <div key={m.id} className="mt-10">
                <AgentReply proposalId={m.proposalId} thoughtFor={m.thoughtFor} />
              </div>
            ),
          )}
          {thinking && (
            <div className={messages.at(-1)?.from === 'agent' ? 'mt-3' : 'mt-10'}>
              <Thinking label={thinking} />
            </div>
          )}
          <Suggestion />
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-2 p-2">
        <Bottom />
      </div>
    </aside>
  )
}

function ChatHeader() {
  const first = useAppState((s) => s.messages.find((m) => m.from === 'user'))
  const hasMessages = useAppState((s) => s.messages.length > 0)
  const title = first?.from === 'user' ? `@${first.mention} ${first.text}` : 'New chat'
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
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.875"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 11V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v16l4.5-4.5H13" />
      <path d="M19 15v6M16 18h6" />
    </svg>
  )
}

/** Landscape panel icon with a left arrow, as in the reference. */
function CollapseIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.875"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" />
      <path d="M8 5.5v13M15 9.5 12.5 12l2.5 2.5" />
    </svg>
  )
}

/** While a preview is open the card takes the chat box's place, as in the reference. */
function Bottom() {
  const reviewing = useAppState((s) => !!s.review)
  return reviewing ? <DirectionCard /> : <Composer />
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
      {label}... {secs > 0 ? `${secs}s` : ''}
    </StatusLine>
  )
}

/** User messages: a time line, then the bubble with the mentioned block as a chip. */
function UserMessage({ message, working }: { message: Extract<Message, { from: 'user' }>; working: boolean }) {
  return (
    <div>
      <p className="mb-[3px] text-right text-[#7A7A7A]">{working ? 'Working' : message.sentAt}</p>
      <div className="ml-[48px] rounded-2xl bg-[#F1F1F1] px-4 py-3 leading-5 text-[#121212]">
        <span
          title={message.mention}
          className="mr-[7px] inline-flex h-4 translate-y-[-1px] items-center gap-[5px] rounded-[4px] bg-[#E4E4E4] pr-[5px] pl-[3px] align-middle text-[#7A7A7A]"
        >
          <Palette size={12} strokeWidth={2} aria-hidden="true" />
          <span aria-hidden="true">{message.mention.split(' ')[0]} ...</span>
          <span className="sr-only">{message.mention}</span>
        </span>
        {message.text}
      </div>
    </div>
  )
}

/** How many words of a reply are out: all of them unless it is being written. */
function useWordsOut(proposalId: string): number {
  const writing = useAppState((s) => (s.writing?.proposalId === proposalId ? s.writing : null))
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (!writing) return
    let raf = 0
    const tick = () => {
      setNow(performance.now())
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [writing])
  if (!writing) return Infinity
  return Math.max(0, Math.floor((now - writing.startedAt) / MS_PER_WORD))
}

const roleLabel = (role: string) => CHAT_ROLE_LABEL[role] ?? role

/** Splits the words that are out across the reply's pieces, and finds where each option's pieces start. */
function layoutReveal(proposal: Proposal, out: number) {
  const shown: number[] = []
  let budget = out
  for (const piece of replyPieces(proposal, roleLabel)) {
    const n = Math.min(wordCount(piece), budget)
    budget -= n
    shown.push(n)
  }
  const options: { o: Option; start: number }[] = []
  let at = 1
  for (const o of proposal.options) {
    options.push({ o, start: at })
    at += 1 + listedSwatches(o).length + (o.after ? 1 : 0)
  }
  const outroShown = proposal.outro ? (shown[at] ?? 0) : 0
  return { shown, options, outroShown }
}

/**
 * Layout measured from the recording: 12px text on 18px lines, 24px list indent, 12px between blocks.
 * While the reply is written out, each piece shows only the words that are out so far.
 */
function AgentReply({ proposalId, thoughtFor }: { proposalId: string; thoughtFor: string }) {
  const p = useAppState((s) => getProposal(s, proposalId))
  const showing = useAppState((s) => (s.review?.proposalId === proposalId ? s.review.showing : null))
  const out = useWordsOut(proposalId)
  const writing = out !== Infinity
  const ref = useRef<HTMLDivElement>(null)

  // Follow the text down while it is written.
  useEffect(() => {
    if (!writing) return
    const scroller = ref.current?.closest('[data-chat-scroll]')
    if (scroller) scroller.scrollTop = scroller.scrollHeight
  }, [out, writing])

  if (!p) return null
  const { proposal } = p
  const { shown, options, outroShown } = layoutReveal(proposal, out)
  const last = proposal.thinkingSteps.at(-1)

  return (
    <div ref={ref}>
      <div className="mb-3">
        <StatusLine>
          {last?.label} {thoughtFor}
        </StatusLine>
      </div>
      <div className="pr-[30px] text-[#121212]">
        <p>{firstWords(proposal.intro, shown[0] ?? 0)}</p>
        {(shown[1] ?? 0) > 0 && (
          <ol className="mt-3 flex flex-col gap-3">
            {options.map(({ o, start }, i) =>
              (shown[start] ?? 0) > 0 ? (
                <OptionItem
                  key={o.id}
                  p={p}
                  option={o}
                  index={i + 1}
                  active={showing === o.id}
                  shown={shown.slice(start)}
                  writing={writing}
                />
              ) : null,
            )}
          </ol>
        )}
        {outroShown > 0 && <p className="mt-3">{firstWords(proposal.outro ?? '', outroShown)}</p>}
        {writing && <span className="mt-[5px] block h-2 w-2 bg-accent-ui" aria-hidden="true" />}
      </div>
      {!writing && <MessageActions text={replyText(p)} />}
    </div>
  )
}

/** Shows an option. shown lists the words out for its lead, each colour, then the closing paragraph. */
function OptionItem({
  p,
  option,
  index,
  active,
  shown,
  writing,
}: {
  p: ProposalState
  option: Option
  index: number
  active: boolean
  shown: number[]
  writing: boolean
}) {
  const status = p.status[option.id]
  const rejected = status === 'rejected'
  const ref = useRef<HTMLLIElement>(null)
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [active])

  const lead = shown[0] ?? 0
  const nameText = `${option.name}:`
  const nameWords = wordCount(nameText)
  const name = firstWords(nameText, lead)
  const rest = firstWords(option.text, lead - nameWords)
  const swatches = listedSwatches(option)
  const afterShown = option.after ? (shown[1 + swatches.length] ?? 0) : 0

  return (
    <li ref={ref} className={`flex scroll-my-2 ${rejected ? 'text-[#7A7A7A]' : ''}`}>
      <span className="w-6 shrink-0" aria-hidden="true">
        {index}.
      </span>
      <div className="min-w-0 flex-1">
        <p>
          {status === 'open' && !writing ? (
            <Button
              onClick={() => reopen(p.proposal.id, option.id)}
              aria-label={`${index}. ${option.name}. Show on the canvas`}
              className="rounded font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent-ui"
            >
              {name}
            </Button>
          ) : (
            <span className="font-semibold">{name}</span>
          )}
          {rest && ` ${rest}`}
        </p>
        {swatches.length > 0 && (shown[1] ?? 0) > 0 && (
          <ul className="mt-1.5 flex flex-col gap-3 pl-5">
            {swatches.map((s, i) => {
              const n = shown[1 + i] ?? 0
              if (n === 0) return null
              const label = `${roleLabel(s.role)}:`
              const labelWords = wordCount(label)
              const nameShown = firstWords(s.name, n - labelWords)
              const complete = n >= labelWords + wordCount(s.name) + 1
              return (
                <li key={s.role} className="relative">
                  <span className="absolute top-[7.5px] -left-[13px] h-[4px] w-[4px] rounded-full bg-current" aria-hidden="true" />
                  <span className="font-semibold">{firstWords(label, n)}</span>
                  {nameShown && ` ${nameShown}`}
                  {complete && (
                    <>
                      <span
                        className="ml-[7px] mr-[5px] inline-block h-[10px] w-[10px] translate-y-[1px] rounded-[2px] ring-1 ring-black/10 ring-inset"
                        style={{ backgroundColor: s.hex }}
                        aria-hidden="true"
                      />
                      <code className="font-mono text-[12px]">{s.hex}</code>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {afterShown > 0 && <p>{firstWords(option.after ?? '', afterShown)}</p>}
        {!writing && <StatusTag status={status} onBringBack={() => bringBack(p.proposal.id, option.id)} />}
      </div>
    </li>
  )
}

/** Decisions show as quiet gray text under the option. */
function StatusTag({ status, onBringBack }: { status: string | undefined; onBringBack: () => void }) {
  if (status === 'rejected') {
    return (
      <p className="mt-1 flex items-center gap-1.5 text-[#7A7A7A]">
        Cancelled
        <Button
          onClick={onBringBack}
          className="rounded font-medium text-[#121212] underline underline-offset-2 outline-none hover:text-ink-ui focus-visible:ring-2 focus-visible:ring-accent-ui"
        >
          Bring back
        </Button>
      </p>
    )
  }
  if (status === 'used') return <p className="mt-1 text-[#7A7A7A]">In use</p>
  if (status === 'kept') return <p className="mt-1 text-[#7A7A7A]">Kept</p>
  return null
}

function replyText(p: ProposalState): string {
  const { proposal } = p
  const options = proposal.options.map((o, i) => {
    const listed = listedSwatches(o)
    const colors = listed.length ? '\n' + listed.map((s) => `  • ${roleLabel(s.role)}: ${s.name}  ${s.hex}`).join('\n') : ''
    return `${i + 1}. ${o.name}: ${o.text}${colors}${o.after ? '\n' + o.after : ''}`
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
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="8" y="2" width="12" height="16" rx="1.5" />
      <path d="M5 6v14.5A1.5 1.5 0 0 0 6.5 22H16" />
    </svg>
  )
}

const chip =
  'mt-3 flex min-h-7 w-fit items-start gap-2 rounded-[14px] bg-[#EBE7F2] py-[5px] pr-3 pl-2.5 text-left text-accent-ui outline-none hover:bg-[#E3DDEE] focus-visible:ring-2 focus-visible:ring-accent-ui'

/** Suggestion chip: 28px tall, fully rounded, 16px icon, 12px text. */
function Suggestion() {
  const prompt = useAppState(nextPrompt)
  const busy = useAppState(isBusy)
  const finished = useAppState(isFinished)
  const hasReply = useAppState((s) => s.messages.some((m) => m.from === 'agent'))
  const undecidedId = useAppState((s) => undecidedProposal(s)?.proposalId ?? null)
  const undecidedOption = useAppState((s) => undecidedProposal(s)?.optionId ?? null)
  if (busy || !hasReply) return null
  // After the last decision the story ends with a way back to the start.
  if (finished) {
    return (
      <Button onClick={startOver} className={chip}>
        <RotateCcw {...ICON} className="mt-px shrink-0" />
        Start over
      </Button>
    )
  }
  // Left a preview without deciding: offer the way back to it.
  if (undecidedId && undecidedOption) {
    return (
      <Button onClick={() => reopen(undecidedId, undecidedOption)} className={chip}>
        <CornerLeftUp {...ICON} className="mt-px shrink-0" />
        Back to the options
      </Button>
    )
  }
  if (!prompt) return null
  return (
    <Button
      onClick={send}
      className={chip}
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
  const busy = useAppState(isBusy)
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
              <Palette size={12} strokeWidth={2} aria-hidden="true" />
              Design system colours
            </span>
            {prompt}
          </>
        ) : (
          <span className="text-[#6B6B6B]">Use @ or the “+” button to mention blocks</span>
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
        {ready && (
          <Button
            type="submit"
            aria-label="Send"
            className="send-ready flex h-7 w-7 items-center justify-center rounded-full bg-accent-ui text-white outline-none focus-visible:ring-2 focus-visible:ring-accent-ui focus-visible:ring-offset-2"
          >
            <ArrowUp {...ICON} />
          </Button>
        )}
      </div>
    </form>
  )
}
