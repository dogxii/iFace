# iFace × PawKit

iFace's UI follows [PawKit](https://ui.dogxi.me) ([source](https://github.com/dogxii/pawkit)), Dogxi's component kit. The components in `src/ui` are ported from PawKit's source (the shadcn way: the code lives here and is ours to change). They keep iFace's existing APIs and token names. Read this before changing any page.

## Feel

Quiet, soft, tactile. An airy gray page, white cards that float on a soft shadow, gray text, one blue accent. Things you press squish a little. Overlays spring in. Page content never animates in.

## Rules (from PawKit's DESIGN.md)

1. **If it can be removed, remove it.** Every screen, every component, every frame.
2. **Cut taglines, helper text and secondary labels.** If a screen needs them to make sense, fix the layout. Keep text that carries information (counts, state, what will happen) or that prevents a mistake (destructive warnings, privacy notes).
3. **Good design is mostly typography and spacing.** If something feels off, check the spacing first.
4. **Layer with gray, not lines.** Surfaces differ by small steps of gray and a soft shadow. No bordered containers, and no divider lines between sections. Hairlines are only for inset list separators.
5. **One accent.** Blue (`accent`) is for the single primary action, the current selection and links. Green means mastered, on or success; red means destructive or error; amber only marks "needs review". Everything else is gray.
6. **No slop.** No tag pills everywhere, no italic or negative-kerned display type, no section numbering, no gradients, no stacks of tinted icons.
7. **Motion has weight.** Moving things use `ease-spring`, fades use `ease-pk`. Press = scale 0.97 (Button does this). Nothing runs longer than 400ms. Reduced motion is respected globally.
8. **Respect the cursor.** Highlights glide between items (`FluidHover`), tooltips wait once and then show at once (`TooltipProvider`), and selection pills glide (`SegmentedControl`, `TabsList`).
9. **One little delight per surface, never more.**

## Tokens

iFace keeps its own token names; the values are PawKit's.

| iFace | PawKit | Light / Dark | Use |
| --- | --- | --- | --- |
| `bg-page` | `bg` | `#f9f9fb` / `#0e0e10` | page background (body, sticky bars) |
| `bg-canvas` | `surface` | `#fff` / `#1a1a1e` | cards, dialogs, sheets |
| `bg-subtle` | — | `#f6f6f8` / `#1e1e23` | a gray step inside a card (code blocks, nested blocks, side panels) |
| `bg-muted` / `bg-muted-hover` | `fill` | `#f0f0f3` / `#222227` | controls, fields, chips, row hover |
| `bg-elevated` | `raised` | `#fff` / `#29292f` | menus, popovers, segmented pill |
| `text-fg` / `text-fg-muted` / `text-fg-subtle` | `fg` / `fg-2` / `fg-3` | | primary / secondary / tertiary text |
| `border-line`, `divide-line` | `hairline` | 7% black / white | inset separators only |
| `bg-accent`, `text-accent`, `bg-accent-subtle` | `accent` | `#0a7cff` / `#2b8fff` | primary action, selection, links |
| `shadow-card`, `shadow-card-hover`, `shadow-popover`, `shadow-thumb` | | | resting cards, hovered cards, floating panels, knobs |

Type: Inter (Latin, self-hosted) with PingFang SC / Microsoft YaHei. Sizes: `text-xs` 12 tertiary, `text-sm` 13 secondary, `text-base` 14 body, `text-md` 15 card titles and answers, `text-2xl` 24 page titles. Titles are `font-semibold` with normal tracking.

Radius: `rounded-md` 9, `rounded-lg` 12 (controls), `rounded-xl` 18 (lists, nested blocks), `rounded-card` 18 (cards), `rounded-2xl` 24 (dialogs). Nested radius = outer − padding.

Sizes: controls are 28 / 36 / 44px tall (`sm` / `md` / `lg`), and list rows are at least 44px.

## Recipes

- **Card**: `<Box>` (white, shadow, no border). A block nested inside a card is `bg-subtle rounded-xl` (or `<Box elevation="flat">`), never a bordered box.
- **Sections** inside a card or page are separated by space (`gap-*`, `mt-*`), not `border-t` / `border-b`.
- **Rows**: `List` / `ListSection` / `ListItem` for settings-style rows, or a `Box` with `divide-y divide-line` for content rows. Row hover is `hover:bg-muted/60`.
- **Choice cards** (radio-like options): unselected `bg-subtle hover:bg-muted`; selected `bg-accent-subtle shadow-[inset_0_0_0_1.5px_var(--ds-accent)]`. No borders.
- **Filter chips**: `bg-muted text-fg-muted hover:bg-muted-hover`; selected `bg-accent-subtle text-accent`.
- **Metadata** (module, difficulty, tags, dates): gray text joined with ` · `, not a row of pills. Use at most one `Tag` per row, and only for a state that must stand out. A `StatusDot` next to text is fine.
- **Icons** are gray (`text-fg-subtle` / `text-fg-muted`) unless the color means something. Module icons keep their hue as identity.
- **Buttons**: at most one `primary` per surface; the rest are `secondary` (gray fill) or `ghost`. `loading` keeps the button's width, so always render its icon.
- **Fields**: `Input`, `Textarea`, `Select` and `Composer` are filled and borderless; don't add borders.
- **Sticky bars**: `bg-page/85 backdrop-blur-md` with `shadow-[0_0.5px_0_var(--ds-border)]` once scrolled, not a border.
- **Empty and loading**: `EmptyState` (no dashed frame) and `Skeleton`, delayed with `useDelayedFlag`.
- Never use raw hex colors or `bg-white` / `text-black` (except the white glyph on a `ListIcon` tile).
