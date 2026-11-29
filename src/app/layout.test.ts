import { describe, expect, it } from 'vitest'
import {
  clamp,
  clampSidePanelWidth,
  MODULE_PANEL,
  maxSidePanelWidth,
  resolveDetailPanels,
  SIDE_PANEL,
} from './layout'

describe('clamp', () => {
  it('keeps values in range and prefers min when the range is empty', () => {
    expect(clamp(5, 0, 10)).toBe(5)
    expect(clamp(-1, 0, 10)).toBe(0)
    expect(clamp(11, 0, 10)).toBe(10)
    expect(clamp(50, 40, 20)).toBe(40)
  })
})

describe('side panel width', () => {
  it('leaves room for the page column', () => {
    expect(maxSidePanelWidth(1024)).toBe(1024 - SIDE_PANEL.minContent)
    expect(maxSidePanelWidth(2000, 288)).toBe(SIDE_PANEL.max)
    // Small screens still get the minimum panel width.
    expect(maxSidePanelWidth(1024, 288)).toBe(SIDE_PANEL.min)
  })

  it('clamps a dragged width', () => {
    expect(clampSidePanelWidth(200, 1440)).toBe(SIDE_PANEL.min)
    expect(clampSidePanelWidth(500.4, 1440)).toBe(500)
    expect(clampSidePanelWidth(900, 1440, 288)).toBe(1440 - 288 - SIDE_PANEL.minContent)
  })
})

describe('resolveDetailPanels', () => {
  const base = {
    viewportWidth: 1440,
    modulePinned: true,
    moduleWidth: MODULE_PANEL.default,
    sidePanelOpen: false,
    sidePanelWidth: SIDE_PANEL.default,
  }

  it('docks the module list when it is pinned and there is room', () => {
    expect(resolveDetailPanels(base)).toMatchObject({
      moduleDocked: true,
      moduleWidth: MODULE_PANEL.default,
    })
    expect(resolveDetailPanels({ ...base, modulePinned: false }).moduleDocked).toBe(false)
  })

  it('narrows the side panel so both panels leave the page column usable', () => {
    const layout = resolveDetailPanels({ ...base, sidePanelOpen: true })
    expect(layout.moduleDocked).toBe(true)
    const content = base.viewportWidth - layout.moduleWidth - layout.sidePanelWidth
    expect(content).toBeGreaterThanOrEqual(MODULE_PANEL.minContent)
  })

  it('shrinks, then undocks, the module list on narrow screens', () => {
    const tight = resolveDetailPanels({ ...base, viewportWidth: 1024, sidePanelOpen: true })
    expect(tight.moduleDocked).toBe(false)
    const shrunk = resolveDetailPanels({
      ...base,
      viewportWidth: 1100,
      moduleWidth: 400,
      sidePanelOpen: true,
    })
    expect(shrunk.moduleDocked).toBe(true)
    expect(shrunk.moduleWidth).toBe(1100 - SIDE_PANEL.min - MODULE_PANEL.minContent)
  })
})
