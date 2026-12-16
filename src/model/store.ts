import { useSyncExternalStore } from 'react'
import { applyChanges, itemsForChange, type Change } from './changes'
import { initialDoc } from './doc'
import type { Proposal } from './proposals'
import type { CanvasDoc } from './types'

export type OptionStatus = 'open' | 'rejected' | 'used' | 'kept'

export interface ProposalState {
  proposal: Proposal
  status: Record<string, OptionStatus>
  /** True once any decision has been made on this proposal. */
  decided: boolean
}

/** 'base' is the stop for what is on the canvas now. */
export type Stop = 'base' | string

export interface Review {
  proposalId: string
  showing: Stop
  /** A note inside the card after rejecting one option. Undo reverts it. */
  note: { text: string } | null
}

export type Message =
  | { id: string; from: 'user'; text: string; mention: string; sentAt: string }
  | { id: string; from: 'agent'; proposalId: string; thoughtFor: string }

/** One decision: the state before and after it, and the line that describes it. */
export interface HistoryEntry {
  before: Snapshot
  after: Snapshot
  text: string
}

/** Everything a decision can change. Undo puts this back exactly. */
export interface Snapshot {
  doc: CanvasDoc
  proposals: ProposalState[]
  review: Review | null
}

export interface AppState extends Snapshot {
  messages: Message[]
  /** Status line while a reply is being prepared, or null. */
  thinking: string | null
  /** The reply being written out, and when it started. */
  writing: { proposalId: string; startedAt: number } | null
  /** One line that replaces the card after a decision. */
  outcome: { text: string } | null
  /** Decisions that can be undone, newest last, and ones that can be redone. */
  past: HistoryEntry[]
  future: HistoryEntry[]
  /** Text for the screen reader live region. */
  announcement: string
  /** True once the person pans or zooms during a preview: the camera stops following. */
  cameraDetached: boolean
  /** Bumped by Start over so the camera returns to the overview. */
  cameraEpoch: number
}

type Listener = () => void

function createStore(init: AppState) {
  let state = init
  const listeners = new Set<Listener>()
  return {
    get: () => state,
    set(update: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
      const patch = typeof update === 'function' ? update(state) : update
      state = { ...state, ...patch }
      listeners.forEach((l) => l())
    },
    subscribe(l: Listener) {
      listeners.add(l)
      return () => listeners.delete(l)
    },
  }
}

export function initialState(): AppState {
  return {
    doc: initialDoc(),
    proposals: [],
    review: null,
    messages: [],
    thinking: null,
    writing: null,
    outcome: null,
    past: [],
    future: [],
    announcement: '',
    cameraDetached: false,
    cameraEpoch: 0,
  }
}

export const store = createStore(initialState())

export function getProposal(s: Pick<AppState, 'proposals'>, id: string): ProposalState | undefined {
  return s.proposals.find((p) => p.proposal.id === id)
}

/** The changes being previewed right now, or none. */
export function selectPreviewChanges(s: AppState): Change[] {
  if (!s.review || s.review.showing === 'base') return []
  const p = getProposal(s, s.review.proposalId)
  return p?.proposal.options.find((o) => o.id === s.review!.showing)?.changes ?? []
}

export interface View {
  /** Saved content plus the preview. */
  doc: CanvasDoc
  /** Saved content only. */
  saved: CanvasDoc
  /** Items the preview changes. Only these show preview values. */
  previewItems: Set<string>
  /** Items any option in the open review could change. The camera frames these. */
  reviewItems: Set<string>
  /** Items to mark with violet corners: what the shown option changes, or at the base stop, what any option would. */
  focusItems: Set<string>
  reviewing: boolean
}

function buildView(s: AppState): View {
  const changes = selectPreviewChanges(s)
  const reviewItems = new Set<string>()
  if (s.review) {
    const p = getProposal(s, s.review.proposalId)
    p?.proposal.options.forEach((o) => o.changes.forEach((c) => itemsForChange(c).forEach((i) => reviewItems.add(i))))
  }
  const previewItems = new Set(changes.flatMap(itemsForChange))
  return {
    doc: changes.length ? applyChanges(s.doc, changes) : s.doc,
    saved: s.doc,
    previewItems,
    reviewItems,
    focusItems: s.review?.showing === 'base' ? reviewItems : previewItems,
    reviewing: !!s.review,
  }
}

let lastState: AppState | null = null
let lastView: View | null = null
export function getView(): View {
  const s = store.get()
  if (s !== lastState) {
    lastState = s
    lastView = buildView(s)
  }
  return lastView!
}

export function useAppState<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.get()))
}

export function useView(): View {
  return useSyncExternalStore(store.subscribe, getView)
}

/**
 * The doc a canvas item should draw from: the preview if the item is one the
 * preview changes, otherwise what is saved. Items outside the option never move.
 */
/** Whether a canvas item is marked, faded or neither during a preview. */
export function useFocusState(itemId: string): 'marked' | 'faded' | 'none' {
  return useSyncExternalStore(store.subscribe, () => {
    const v = getView()
    if (!v.reviewing) return 'none'
    return v.focusItems.has(itemId) ? 'marked' : 'faded'
  })
}

export function useDocFor(itemId: string): CanvasDoc {
  const view = useView()
  return view.previewItems.has(itemId) ? view.doc : view.saved
}

/** Rows each palette card must keep room for while the open review may preview a longer palette. */
export function reserveRows(s: AppState): Record<string, number> {
  const out: Record<string, number> = {}
  if (!s.review) return out
  const p = getProposal(s, s.review.proposalId)
  for (const o of p?.proposal.options ?? []) {
    for (const c of o.changes) {
      if (c.kind === 'palette') out[c.setId] = Math.max(out[c.setId] ?? 0, c.palette.swatches.length)
    }
  }
  return out
}
