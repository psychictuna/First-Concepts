import { createShapeId, getIndices, type Editor, type TLShapeId, type TLShapePartial } from 'tldraw'
import type { PlacedItem } from '../model/types'

export function shapeIdFor(itemId: string): TLShapeId {
  return createShapeId(itemId.replace(/[^a-zA-Z0-9_-]/g, '_'))
}

function toPartial(item: PlacedItem): TLShapePartial {
  const base = { id: shapeIdFor(item.id), x: item.x, y: item.y }
  switch (item.kind) {
    case 'zone':
      return { ...base, type: 'dusk-zone', props: { w: item.w, h: item.h, title: item.title } }
    case 'palette':
      return { ...base, type: 'dusk-palette', props: { w: item.w, h: item.h, setId: item.setId } }
    case 'welcome':
      return { ...base, type: 'dusk-screen', props: { w: item.w, h: item.h, screen: 'welcome', setId: item.setId } }
    case 'journal':
      return { ...base, type: 'dusk-screen', props: { w: item.w, h: item.h, screen: 'journal', setId: '' } }
    case 'setFrame':
      return { ...base, type: 'dusk-set-frame', props: { w: item.w, h: item.h, setId: item.setId } }
  }
}

/**
 * Makes the tldraw page match the layout. The editor is read-only for people,
 * so the app lifts that briefly while it writes, and keeps it out of history.
 */
export function syncShapes(editor: Editor, items: PlacedItem[]) {
  // Stacking follows layout order, so frames always sit under what they hold.
  const indices = getIndices(items.length)
  const wanted = new Map(items.map((item, i) => [shapeIdFor(item.id), { ...toPartial(item), index: indices[i]! }]))
  const existing = new Set(editor.getCurrentPageShapeIds())

  editor.updateInstanceState({ isReadonly: false })
  try {
    editor.run(
      () => {
        const toDelete = [...existing].filter((id) => !wanted.has(id))
        if (toDelete.length) editor.deleteShapes(toDelete)
        const toCreate: TLShapePartial[] = []
        const toUpdate: TLShapePartial[] = []
        for (const [id, partial] of wanted) {
          if (existing.has(id)) toUpdate.push(partial)
          else toCreate.push(partial)
        }
        if (toCreate.length) editor.createShapes(toCreate)
        if (toUpdate.length) editor.updateShapes(toUpdate)
      },
      { history: 'ignore' },
    )
  } finally {
    editor.updateInstanceState({ isReadonly: true })
  }
}
