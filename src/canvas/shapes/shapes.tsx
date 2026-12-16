import { HTMLContainer, Rectangle2d, ShapeUtil, T, type TLShape } from 'tldraw'
import { PaletteBody, ScreenBody, SetLabelBody, ZoneIcon } from './bodies'

// Shapes hold only geometry and an id into app state.
// What they show is read from the typed store, so a preview never touches tldraw records.

declare module 'tldraw' {
  export interface TLGlobalShapePropsMap {
    'dusk-zone': { w: number; h: number; title: string }
    'dusk-palette': { w: number; h: number; setId: string }
    'dusk-screen': { w: number; h: number; screen: 'welcome' | 'journal'; setId: string }
    'dusk-set-label': { w: number; h: number; setId: string }
  }
}

type ZoneShape = TLShape<'dusk-zone'>
type PaletteShape = TLShape<'dusk-palette'>
type ScreenShape = TLShape<'dusk-screen'>
type SetLabelShape = TLShape<'dusk-set-label'>

/** Shared behavior: nothing on this canvas can be edited, resized or rotated. */
abstract class StaticShapeUtil<S extends ZoneShape | PaletteShape | ScreenShape | SetLabelShape> extends ShapeUtil<S> {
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
        <div className="zone-frame h-full w-full rounded-[22px]">
          <div className="flex h-11 items-center gap-2 px-5 text-[14px] font-semibold text-neutral-700">
            <ZoneIcon />
            {shape.props.title}
          </div>
        </div>
      </HTMLContainer>
    )
  }
}

export class PaletteShapeUtil extends StaticShapeUtil<PaletteShape> {
  static override type = 'dusk-palette' as const
  static override props = { w: T.number, h: T.number, setId: T.string }
  getDefaultProps(): PaletteShape['props'] {
    return { w: 320, h: 404, setId: '' }
  }
  component(shape: PaletteShape) {
    return (
      <HTMLContainer>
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

export class SetLabelShapeUtil extends StaticShapeUtil<SetLabelShape> {
  static override type = 'dusk-set-label' as const
  static override props = { w: T.number, h: T.number, setId: T.string }
  getDefaultProps(): SetLabelShape['props'] {
    return { w: 600, h: 32, setId: '' }
  }
  component(shape: SetLabelShape) {
    return (
      <HTMLContainer>
        <SetLabelBody setId={shape.props.setId} />
      </HTMLContainer>
    )
  }
}

export const shapeUtils = [ZoneShapeUtil, PaletteShapeUtil, ScreenShapeUtil, SetLabelShapeUtil]
