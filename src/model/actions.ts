import { commitChanges } from './changes'
import { getSet, makeSet } from './doc'
import { CHAT_ROLE_LABEL } from './palettes'
import { MS_PER_WORD, accentProposal, paletteProposal, replyPieces, wordCount, type Option, type Proposal } from './proposals'
import { getProposal, initialState, store, type AppState, type ProposalState, type Snapshot, type Stop } from './store'

// ---------- Reading ----------

function snapshot(s: AppState): Snapshot {
  return { doc: s.doc, proposals: s.proposals, review: s.review }
}

function openOptions(p: ProposalState): Option[] {
  return p.proposal.options.filter((o) => p.status[o.id] === 'open')
}

/** What the base stop is called: the canvas before any of these options. */
export function baseLabel(p: ProposalState): string {
  return Object.values(p.status).some((v) => v === 'used' || v === 'kept') ? 'Current' : 'Original'
}

export function stopLabel(p: ProposalState, stop: Stop): string {
  if (stop === 'base') return baseLabel(p)
  return p.proposal.options.find((o) => o.id === stop)?.name ?? ''
}

/** Stops in order: the base, then every option still open. */
export function availableStops(p: ProposalState): Stop[] {
  return ['base', ...openOptions(p).map((o) => o.id)]
}

/** The prompt waiting in the chat box, or null when the story is done. */
export function nextPrompt(s: AppState): string | null {
  const palettes = getProposal(s, 'palettes')
  if (!palettes) return paletteProposal(s.doc).prompt
  const accent = getProposal(s, 'accent')
  if (palettes.decided && !accent) return accentProposal(s.doc).prompt
  return null
}

export function isFinished(s: AppState): boolean {
  return !!getProposal(s, 'accent')?.decided && !s.review
}

// ---------- Small helpers ----------

function updateProposal(s: AppState, id: string, fn: (p: ProposalState) => ProposalState): ProposalState[] {
  return s.proposals.map((p) => (p.proposal.id === id ? fn(p) : p))
}

function current(s: AppState) {
  const review = s.review
  if (!review) return null
  const p = getProposal(s, review.proposalId)
  if (!p) return null
  return { review, p }
}

function showingAnnouncement(p: ProposalState, stop: Stop): string {
  const stops = availableStops(p)
  return `Previewing ${stopLabel(p, stop)}. ${stops.indexOf(stop) + 1} of ${stops.length}.`
}

// ---------- Chat ----------

const PREPARING_MS = 1400
const PREPARING_LABEL = 'Preparing canvas changes'

/** Each send gets a token; Start over bumps it, so a reply still in progress is dropped. */
let run = 0

function later(token: number, ms: number, fn: () => void) {
  window.setTimeout(() => {
    if (token === run) fn()
  }, ms)
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

export function isBusy(s: AppState): boolean {
  return !!s.thinking || !!s.writing || !!s.review
}

/**
 * Sends the waiting prompt. The agent thinks through its steps, writes the reply
 * out, prepares the canvas, and only then opens the preview.
 */
export function send() {
  const s = store.get()
  if (isBusy(s)) return
  const prompt = nextPrompt(s)
  if (!prompt) return
  const proposal: Proposal = getProposal(s, 'palettes') ? accentProposal(s.doc) : paletteProposal(s.doc)
  const token = ++run
  const steps = proposal.thinkingSteps
  const first = steps[0]!
  store.set({
    messages: [
      ...s.messages,
      { id: `m${s.messages.length}`, from: 'user', text: proposal.prompt, mention: proposal.mention, sentAt: proposal.sentAt },
    ],
    thinking: first.label,
    outcome: null,
    past: [],
    future: [],
    announcement: `${first.label}.`,
  })

  // Thinking: each step's label in turn.
  let t = 0
  steps.forEach((step, i) => {
    if (i > 0) later(token, t, () => store.set({ thinking: step.label }))
    t += step.ms
  })
  const thoughtFor = `${Math.round(t / 1000)}s`

  // Writing: the reply appears word by word.
  later(token, t, () => {
    const now = store.get()
    const ps: ProposalState = {
      proposal,
      status: Object.fromEntries(proposal.options.map((o) => [o.id, 'open'])),
      decided: false,
    }
    store.set({
      messages: [...now.messages, { id: `m${now.messages.length}`, from: 'agent', proposalId: proposal.id, thoughtFor }],
      proposals: [...now.proposals, ps],
      thinking: null,
      writing: { proposalId: proposal.id, startedAt: performance.now() },
      announcement: 'Writing a reply.',
    })
  })
  const words = replyPieces(proposal, (r) => CHAT_ROLE_LABEL[r] ?? r).reduce((n, piece) => n + wordCount(piece), 0)
  t += prefersReducedMotion() ? 0 : words * MS_PER_WORD

  // Preparing: a short beat before the canvas changes.
  later(token, t, () => store.set({ writing: null, thinking: PREPARING_LABEL }))
  t += PREPARING_MS

  later(token, t, () => {
    const now = store.get()
    const ps = getProposal(now, proposal.id)
    const option = proposal.options[0]!
    if (!ps) return
    store.set({
      thinking: null,
      review: { proposalId: proposal.id, showing: option.id, note: null },
      announcement: `Reply ready. ${showingAnnouncement(ps, option.id)}`,
    })
  })
}

// ---------- Switching ----------

/**
 * Shows a stop. Only the arrows (buttons or keys) hand the camera back after the
 * person has panned or zoomed; stops and chat links leave it where they put it.
 */
export function show(stop: Stop, opts: { reattach?: boolean } = {}) {
  const s = store.get()
  const c = current(s)
  if (!c || !availableStops(c.p).includes(stop)) return
  const cameraDetached = opts.reattach ? false : s.cameraDetached
  if (c.review.showing === stop) {
    if (cameraDetached !== s.cameraDetached) store.set({ cameraDetached })
    return
  }
  store.set({ review: { ...c.review, showing: stop }, cameraDetached, announcement: showingAnnouncement(c.p, stop) })
}

export function step(dir: -1 | 1) {
  const s = store.get()
  const c = current(s)
  if (!c) return
  const stops = availableStops(c.p)
  const next = stops[stops.indexOf(c.review.showing) + dir]
  show(next ?? c.review.showing, { reattach: true })
}

/** Clicking an option in the chat opens the card on it. */
export function reopen(proposalId: string, optionId: string) {
  const s = store.get()
  const p = getProposal(s, proposalId)
  if (!p || s.thinking || s.writing || p.status[optionId] !== 'open') return
  if (s.review?.proposalId === proposalId) return show(optionId)
  store.set({
    review: { proposalId, showing: optionId, note: null },
    outcome: null,
    announcement: showingAnnouncement(p, optionId),
  })
}

export function bringBack(proposalId: string, optionId: string) {
  const s = store.get()
  if (s.thinking || s.writing) return
  const proposals = updateProposal(s, proposalId, (p) => ({ ...p, status: { ...p.status, [optionId]: 'open' } }))
  const p = getProposal({ proposals }, proposalId)!
  store.set({
    proposals,
    review: { proposalId, showing: optionId, note: null },
    outcome: null,
    announcement: `Brought back ${stopLabel(p, optionId)}. ${showingAnnouncement(p, optionId)}`,
  })
}

// ---------- Decisions ----------

/** Applies a decision and records it so Undo and Redo can step over it. */
function record(s: AppState, patch: Partial<AppState>, text: string, announcement = text) {
  const next = { ...s, ...patch }
  const entry = { before: snapshot(s), after: snapshot(next), text }
  store.set({ ...patch, past: [...s.past, entry], future: [], announcement })
}

function finish(s: AppState, patch: Partial<AppState>, text: string) {
  record(s, { ...patch, review: null, outcome: { text } }, text)
}

function markDecided(proposals: ProposalState[], id: string, status: Record<string, ProposalState['status'][string]>) {
  return proposals.map((p) => (p.proposal.id === id ? { ...p, status: { ...p.status, ...status }, decided: true } : p))
}

export function applyShowing() {
  const s = store.get()
  const c = current(s)
  if (!c || c.review.showing === 'base') return
  const option = c.p.proposal.options.find((o) => o.id === c.review.showing)
  if (!option) return
  finish(
    s,
    {
      doc: commitChanges(s.doc, option.changes),
      proposals: markDecided(s.proposals, c.p.proposal.id, { [option.id]: 'used' }),
    },
    option.doneText,
  )
}

export function keepBoth() {
  const s = store.get()
  const c = current(s)
  if (!c) return
  const options = openOptions(c.p)
  if (options.length < 2) return
  const kept = Object.fromEntries(options.map((o) => [o.id, 'kept' as const]))
  let doc = s.doc
  let text: string
  if (c.p.proposal.keepBoth === 'copies') {
    // Each option becomes its own set below; the base stays where it is and stays in use.
    for (const o of options) {
      doc = { ...doc, sets: [...doc.sets, makeSet(`set-${o.id}`, o.palette)] }
    }
    text = `Kept both. ${options.map((o) => o.shortName).join(' and ')} are added below. ${baseLabel(c.p)} stays in use.`
  } else {
    doc = commitChanges(doc, options.flatMap((o) => o.changes))
    text = `Kept both. ${options.map((o) => o.name).join(' and ')} now carry the accent.`
  }
  finish(s, { doc, proposals: markDecided(s.proposals, c.p.proposal.id, kept) }, text)
}

export function reject() {
  const s = store.get()
  const c = current(s)
  if (!c || c.review.showing === 'base') return
  const rejectedId = c.review.showing
  const name = stopLabel(c.p, rejectedId)
  const stops = availableStops(c.p)
  const at = stops.indexOf(rejectedId)
  const proposals = updateProposal(s, c.p.proposal.id, (p) => ({ ...p, status: { ...p.status, [rejectedId]: 'rejected' } }))
  const p = getProposal({ proposals }, c.p.proposal.id)!
  const remaining = openOptions(p)

  if (remaining.length === 0) {
    finish(
      s,
      { proposals: markDecided(proposals, p.proposal.id, {}) },
      `Cancelled ${name}. ${baseLabel(p)} is unchanged.`,
    )
    return
  }
  // Move to the next option still open, or the previous one if this was last.
  const after = stops.slice(at + 1).find((id) => id !== 'base' && p.status[id] === 'open')
  const before = stops.slice(0, at).reverse().find((id) => id !== 'base' && p.status[id] === 'open')
  const next = after ?? before ?? 'base'
  const text = `Cancelled ${c.p.proposal.options.find((o) => o.id === rejectedId)?.shortName ?? name}.`
  record(s, { proposals, review: { ...c.review, showing: next, note: { text } } }, text, `${text} ${showingAnnouncement(p, next)}`)
}

export function keepBase() {
  const s = store.get()
  const c = current(s)
  if (!c) return
  const label = baseLabel(c.p)
  finish(s, { proposals: markDecided(s.proposals, c.p.proposal.id, {}) }, `Kept the ${label.toLowerCase()} version. Nothing changed.`)
}

/** Closes the card without deciding. The saved canvas was never touched. */
export function dismissReview() {
  const s = store.get()
  if (!s.review) return
  store.set({ review: null, announcement: 'Preview closed. Nothing changed.' })
}

function restoreAnnouncement(snap: Snapshot): string {
  const p = snap.review ? getProposal(snap, snap.review.proposalId) : undefined
  return p && snap.review ? showingAnnouncement(p, snap.review.showing) : ''
}

/** Steps back over the last decision, exactly as it was before. */
export function undo() {
  const s = store.get()
  const entry = s.past.at(-1)
  if (!entry) return
  store.set({
    ...entry.before,
    past: s.past.slice(0, -1),
    future: [...s.future, entry],
    outcome: null,
    announcement: `Undid: ${entry.text} ${restoreAnnouncement(entry.before)}`.trim(),
  })
}

export function redo() {
  const s = store.get()
  const entry = s.future.at(-1)
  if (!entry) return
  store.set({
    ...entry.after,
    past: [...s.past, entry],
    future: s.future.slice(0, -1),
    outcome: entry.after.review ? null : { text: entry.text },
    announcement: `Redid: ${entry.text}`,
  })
}

// ---------- Canvas controls ----------

export function setInUse(setId: string) {
  const s = store.get()
  const set = getSet(s.doc, setId)
  if (!set || s.doc.inUseSetId === setId) return
  finish(s, { doc: { ...s.doc, inUseSetId: setId } }, `Now using ${set.palette.name} for the key screens.`)
}

/** Swaps an earlier palette back in. The one it replaces becomes an earlier version. */
export function restoreVersion(setId: string, index: number) {
  const s = store.get()
  const set = getSet(s.doc, setId)
  const earlier = set?.history[index]
  if (!set || !earlier) return
  const history = [set.palette, ...set.history.filter((_, i) => i !== index)]
  const doc = { ...s.doc, sets: s.doc.sets.map((x) => (x.id === setId ? { ...x, palette: earlier, history } : x)) }
  finish(s, { doc }, `Restored ${earlier.name}. ${set.palette.name} is kept as an earlier version.`)
}

export function startOver() {
  run++
  store.set({ ...initialState(), cameraEpoch: store.get().cameraEpoch + 1, announcement: 'Started over.' })
}

/** The person panned or zoomed during a preview. */
export function detachCamera() {
  const s = store.get()
  if (!s.review || s.cameraDetached) return
  store.set({ cameraDetached: true })
}

export function backToPreview() {
  store.set({ cameraDetached: false, announcement: 'Back to the preview.' })
}
