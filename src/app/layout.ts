/** Sizing rules for the question detail page's docked panels (module list and side panel). */

export const SIDE_PANEL = {
  default: 420,
  min: 340,
  max: 720,
  /** The page column keeps at least this much room next to the panel. */
  minContent: 520,
} as const

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

/**
 * Largest panel width that still leaves the page column usable at this viewport size, with
 * `leftWidth` px already taken on the left (the docked module list).
 */
export function maxSidePanelWidth(viewportWidth: number, leftWidth = 0): number {
  return clamp(viewportWidth - leftWidth - SIDE_PANEL.minContent, SIDE_PANEL.min, SIDE_PANEL.max)
}

export function clampSidePanelWidth(raw: number, viewportWidth: number, leftWidth = 0): number {
  return Math.round(clamp(raw, SIDE_PANEL.min, maxSidePanelWidth(viewportWidth, leftWidth)))
}

export const MODULE_PANEL = {
  default: 288,
  min: 240,
  max: 420,
  /** With the module list docked, the page column keeps at least this much room. */
  minContent: 480,
} as const

export interface DetailPanelsInput {
  viewportWidth: number
  /** Whether the user wants the module list docked. */
  modulePinned: boolean
  moduleWidth: number
  sidePanelOpen: boolean
  sidePanelWidth: number
}

export interface DetailPanelsLayout {
  /** Whether the module list fits beside the page (so pinning it would dock it). */
  moduleFits: boolean
  moduleDocked: boolean
  moduleWidth: number
  /** Largest width the docked module list may take right now. */
  moduleMaxWidth: number
  sidePanelWidth: number
}

/**
 * Fit the docked module list (left) and side panel (right) around the detail page. The module
 * list shrinks first and undocks when even its minimum width would squeeze the page column;
 * the side panel then takes what is left, as it does on its own.
 */
export function resolveDetailPanels(input: DetailPanelsInput): DetailPanelsLayout {
  const reserved = input.sidePanelOpen ? SIDE_PANEL.min : 0
  const room = input.viewportWidth - reserved - MODULE_PANEL.minContent
  const moduleFits = room >= MODULE_PANEL.min
  const moduleDocked = input.modulePinned && moduleFits
  const moduleMaxWidth = clamp(room, MODULE_PANEL.min, MODULE_PANEL.max)
  const moduleWidth = Math.round(clamp(input.moduleWidth, MODULE_PANEL.min, moduleMaxWidth))
  const leftWidth = moduleDocked ? moduleWidth : 0
  return {
    moduleFits,
    moduleDocked,
    moduleWidth,
    moduleMaxWidth,
    sidePanelWidth: clampSidePanelWidth(input.sidePanelWidth, input.viewportWidth, leftWidth),
  }
}
