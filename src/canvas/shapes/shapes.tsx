import { HTMLContainer, Rectangle2d, ShapeUtil, T, type TLShape } from 'tldraw'
import { PaletteBody, ScreenBody, SetFrameBody, ZoneBody } from './bodies'

// Shapes hold only geometry and an id into app state.
// What they show is read from the typed store, so a preview never touches tldraw records.

declare module 'tldraw' {
  export interface TLGlobalShapePropsMap {
    'dusk-zone': { w: number; h: number; title: string }
    'dusk-palette': { w: number; h: number; setId: string }
    'dusk-screen': { w: number; h: number; screen: 'welcome' | 'journal'; setId: string }
    'dusk-set-frame': { w: number; h: number; setId: string }
  }
}

type ZoneShape = TLShape<'dusk-zone'>
type PaletteShape = TLShape<'dusk-palette'>
type ScreenShape = TLShape<'dusk-screen'>
type SetFrameShape = TLShape<'dusk-set-frame'>

/** Shared behavior: nothing on this canvas can be edited, resized or rotated. */
abstract class StaticShapeUtil<S extends ZoneShape | PaletteShape | ScreenShape | SetFrameShape> extends ShapeUtil<S> {
  override canEdit() {
    return false
  }
  override canResize() {
    return false
  }
  override canSnap() {
    return false
  }
  override canBind() {
    return false
  }
  override hideRotateHandle() {
    return true
  }
  override hideResizeHandles() {
    return true
  }
  override hideSelectionBoundsBg() {
    return true
  }
  override hideSelectionBoundsFg() {
    return true
  }
  getGeometry(shape: S) {
    return new Rectangle2d({ width: shape.props.w, height: shape.props.h, isFilled: true })
  }
  getIndicatorPath() {
    return undefined
  }
}

export class ZoneShapeUtil extends StaticShapeUtil<ZoneShape> {
  static override type = 'dusk-zone' as const
  static override props = { w: T.number, h: T.number, title: T.string }
  getDefaultProps(): ZoneShape['props'] {
    return { w: 400, h: 400, title: '' }
  }
  component(shape: ZoneShape) {
    return (
      <HTMLContainer>
        <ZoneBody title={shape.props.title} />
      </HTMLContainer>
    )
  }
}

export class PaletteShapeUtil extends StaticShapeUtil<PaletteShape> {
  static override type = 'dusk-palette' as const
  static override props = { w: T.number, h: T.number, setId: T.string }
  getDefaultProps(): PaletteShape['props'] {
    return { w: 400, h: 494, setId: '' }
  }
  component(shape: PaletteShape) {
    return (
      <HTMLContainer style={{ pointerEvents: 'all' }}>
        <PaletteBody setId={shape.props.setId} />
      </HTMLContainer>
    )
  }
}

export class ScreenShapeUtil extends StaticShapeUtil<ScreenShape> {
  static override type = 'dusk-screen' as const
  static override props = {
    w: T.number,
    h: T.number,
    screen: T.literalEnum('welcome', 'journal'),
    setId: T.string,
  }
  getDefaultProps(): ScreenShape['props'] {
    return { w: 300, h: 620, screen: 'welcome', setId: '' }
  }
  component(shape: ScreenShape) {
    return (
      <HTMLContainer>
        <ScreenBody screen={shape.props.screen} setId={shape.props.setId} />
      </HTMLContainer>
    )
  }
}

export class SetFrameShapeUtil extends StaticShapeUtil<SetFrameShape> {
  static override type = 'dusk-set-frame' as const
  static override props = { w: T.number, h: T.number, setId: T.string }
  getDefaultProps(): SetFrameShape['props'] {
    return { w: 600, h: 600, setId: '' }
  }
  component(shape: SetFrameShape) {
    return (
      <HTMLContainer style={{ pointerEvents: 'all' }}>
        <SetFrameBody setId={shape.props.setId} />
      </HTMLContainer>
    )
  }
}

export const shapeUtils = [ZoneShapeUtil, PaletteShapeUtil, ScreenShapeUtil, SetFrameShapeUtil]
