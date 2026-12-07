import { X } from 'lucide-react'
import { Dialog as D } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from './cn'

export const Dialog = D.Root
export const DialogTrigger = D.Trigger
export const DialogClose = D.Close

function Overlay({ className }: { className?: string }) {
  return (
    <D.Overlay
      className={cn(
        'fixed inset-0 z-50 bg-overlay backdrop-blur-[2px] data-[state=open]:animate-fade-in data-[state=closed]:animate-fade-out',
        className,
      )}
    />
  )
}

export interface DialogContentProps extends Omit<D.DialogContentProps, 'title'> {
  title: ReactNode
  description?: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  hideClose?: boolean
}

export function DialogContent({
  title,
  description,
  footer,
  size = 'md',
  hideClose,
  className,
  children,
  ...props
}: DialogContentProps) {
  return (
    <D.Portal>
      <Overlay />
      <D.Content
        className={cn(
          'fixed top-1/2 left-1/2 z-50 flex max-h-[85dvh] w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-canvas shadow-popover outline-none',
          'data-[state=open]:animate-dialog-in data-[state=closed]:animate-dialog-out',
          { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }[size],
          className,
        )}
        {...props}
      >
        <div className="flex items-start gap-4 px-5 pt-5 pb-3">
          <div className="min-w-0 flex-1">
            <D.Title className="text-lg font-semibold text-fg">{title}</D.Title>
            {description ? (
              <D.Description className="mt-1.5 text-base leading-relaxed text-fg-muted">
                {description}
              </D.Description>
            ) : (
              <D.Description className="sr-only">{title}</D.Description>
            )}
          </div>
          {hideClose ? null : (
            <D.Close
              aria-label="关闭"
              className="-mt-1 -mr-1.5 grid size-7 shrink-0 place-items-center rounded-full text-fg-subtle transition hover:bg-muted hover:text-fg active:scale-90"
            >
              <X className="size-4" />
            </D.Close>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">
          {children}
        </div>
        {footer ? <div className="flex justify-end gap-2 px-5 pt-1 pb-5">{footer}</div> : null}
      </D.Content>
    </D.Portal>
  )
}

export const Sheet = D.Root
export const SheetTrigger = D.Trigger
export const SheetClose = D.Close

export interface SheetContentProps extends Omit<D.DialogContentProps, 'title'> {
  title: ReactNode
  description?: ReactNode
  side?: 'left' | 'right' | 'bottom'
  width?: number
  headerAction?: ReactNode
  footer?: ReactNode
  /** Classes for the scrollable body wrapper. */
  bodyClassName?: string
}

/** Side panel (settings, AI assistant, notes). Bottom sheet on small screens. */
export function SheetContent({
  title,
  description,
  side = 'right',
  width = 420,
  headerAction,
  footer,
  bodyClassName,
  className,
  children,
  style,
  ...props
}: SheetContentProps) {
  return (
    <D.Portal>
      <Overlay />
      <D.Content
        style={side === 'bottom' ? style : { width, ...style }}
        className={cn(
          'fixed z-50 flex flex-col overflow-hidden bg-canvas shadow-popover outline-none',
          side === 'right' &&
            'inset-y-2 right-2 max-w-[calc(100vw-16px)] rounded-2xl data-[state=closed]:animate-slide-out-right data-[state=open]:animate-slide-in-right',
          side === 'left' &&
            'inset-y-0 left-0 max-w-[calc(100vw-48px)] rounded-r-2xl data-[state=closed]:animate-fade-out data-[state=open]:animate-slide-in-left',
          side === 'bottom' &&
            'inset-x-0 bottom-0 mx-auto max-h-[90dvh] max-w-[560px] rounded-t-3xl pb-[env(safe-area-inset-bottom)] data-[state=closed]:animate-slide-out-bottom data-[state=open]:animate-slide-in-bottom',
          className,
        )}
        {...props}
      >
        {side === 'bottom' ? (
          <div aria-hidden className="flex shrink-0 justify-center pt-2.5">
            <div className="h-1 w-9 rounded-full bg-fg/15" />
          </div>
        ) : null}
        <div className="flex h-13 shrink-0 items-center gap-2 px-4">
          <div className="min-w-0 flex-1">
            <D.Title className="truncate text-base font-semibold text-fg">{title}</D.Title>
            {description ? (
              <D.Description className="truncate text-xs text-fg-subtle">
                {description}
              </D.Description>
            ) : (
              <D.Description className="sr-only">{title}</D.Description>
            )}
          </div>
          {headerAction}
          <D.Close
            aria-label="关闭"
            className="grid size-7 shrink-0 place-items-center rounded-full text-fg-subtle transition hover:bg-muted hover:text-fg active:scale-90"
          >
            <X className="size-4" />
          </D.Close>
        </div>
        <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', bodyClassName)}>
          {children}
        </div>
        {footer ? <div className="shrink-0 p-3 pt-2">{footer}</div> : null}
      </D.Content>
    </D.Portal>
  )
}
