import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from './cn'
import { Spinner } from './Spinner'

/** PawKit's button: a little squish when pressed, and its width doesn't jump while loading. */
export const buttonVariants = cva(
  [
    'relative inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap font-medium select-none',
    'transition-[transform,background-color,color,box-shadow,opacity,filter] duration-150 ease-pk',
    'active:scale-[0.97] active:duration-75',
    'disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        /** The single primary action on a surface. */
        primary: 'bg-accent text-accent-fg hover:brightness-[1.06]',
        secondary: 'bg-muted text-fg hover:bg-muted-hover',
        /** High-contrast neutral, for a hero action that shouldn't be blue. */
        solid: 'bg-fg text-page hover:opacity-90',
        /** A white chip that floats on the gray page. */
        surface: 'bg-canvas text-fg shadow-card hover:bg-subtle',
        ghost: 'text-fg-muted hover:bg-muted hover:text-fg',
        danger: 'bg-danger-subtle text-danger hover:bg-danger/15',
        'danger-ghost': 'text-danger hover:bg-danger-subtle',
        link: 'h-auto px-0 text-accent underline-offset-4 hover:underline active:scale-100',
      },
      size: {
        sm: 'h-7 rounded-md px-2.5 text-sm [&_svg]:size-3.5',
        md: 'h-9 rounded-lg px-3.5 text-base [&_svg]:size-4',
        lg: 'h-11 rounded-xl px-5 text-md [&_svg]:size-[18px]',
        'icon-sm': 'size-7 rounded-md [&_svg]:size-3.5',
        icon: 'size-9 rounded-lg [&_svg]:size-4',
        'icon-lg': 'size-11 rounded-xl [&_svg]:size-[18px]',
      },
    },
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. a router `Link`) with button styles. */
  asChild?: boolean
  loading?: boolean
  /** Keyboard hint rendered at the end, e.g. `⌘K`. */
  shortcut?: ReactNode
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  shortcut,
  disabled,
  children,
  type,
  ref,
  ...props
}: ButtonProps & { ref?: React.Ref<HTMLButtonElement> }) {
  const classes = cn(buttonVariants({ variant, size }), className)

  if (asChild) {
    return (
      <Slot.Root ref={ref} className={classes} {...props}>
        {children}
      </Slot.Root>
    )
  }

  const onAccent = variant === 'primary' || variant === 'solid'
  const content = (
    <>
      {children}
      {shortcut ? (
        <kbd
          className={cn(
            'ml-0.5 rounded-[5px] px-1 font-sans text-2xs leading-4 font-medium pointer-coarse:hidden',
            onAccent ? 'bg-white/20' : 'bg-canvas/70 text-fg-subtle',
          )}
        >
          {shortcut}
        </kbd>
      ) : null}
    </>
  )

  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          {/* Keep the label's width while the spinner sits on top. */}
          <span className="invisible contents">{content}</span>
          <span className="absolute inset-0 grid place-items-center">
            <Spinner size="sm" />
          </span>
        </>
      ) : (
        content
      )}
    </button>
  )
}
