import { useEditor, useValue } from 'tldraw'

/** The canvas zoom, for things that keep one size on screen. */
export function useZoom(): number {
  const editor = useEditor()
  return useValue('zoom', () => editor.getZoomLevel(), [editor])
}
