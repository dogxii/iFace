import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react'
import { cn } from './cn'

/** PawKit's field: filled and borderless; focus adds a soft accent halo. */
export const fieldFocus =
  'focus-visible:shadow-[0_0_0_3px_var(--ds-accent-subtle),0_0_0_1px_color-mix(in_oklab,var(--ds-accent)_75%,transparent)] focus-visible:outline-none'

const fieldBase = cn(
  'w-full min-w-0 bg-muted text-fg placeholder:text-fg-subtle outline-none',
  'transition-[background-color,box-shadow] duration-150 ease-pk hover:bg-muted-hover focus-visible:bg-muted',
  fieldFocus,
  'disabled:cursor-not-allowed disabled:opacity-40 aria-invalid:shadow-[0_0_0_1px_var(--ds-danger)]',
)

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: 'sm' | 'md' | 'lg'
  /** Icon or text rendered inside the field, before the value. */
  leading?: ReactNode
  /** Icon, button or kbd rendered inside the field, after the value. */
  trailing?: ReactNode
}

const inputSizes = {
  sm: 'h-7 rounded-md text-sm',
  md: 'h-9 rounded-lg text-base',
  lg: 'h-11 rounded-xl text-md',
}

export function Input({
  className,
  size = 'md',
  leading,
  trailing,
  ref,
  ...props
}: InputProps & { ref?: React.Ref<HTMLInputElement> }) {
  if (!leading && !trailing) {
    return (
      <input ref={ref} className={cn(fieldBase, inputSizes[size], 'px-3', className)} {...props} />
    )
  }

  return (
    <div className={cn('relative flex items-center', className)}>
      {leading ? (
        <span className="pointer-events-none absolute left-3 flex items-center text-fg-subtle [&_svg]:size-4">
          {leading}
        </span>
      ) : null}
      <input
        ref={ref}
        className={cn(
          fieldBase,
          inputSizes[size],
          '[&::-webkit-search-cancel-button]:hidden',
          leading ? 'pl-9' : 'pl-3',
          trailing ? 'pr-10' : 'pr-3',
        )}
        {...props}
      />
      {trailing ? (
        <span className="absolute right-2 flex items-center gap-1">{trailing}</span>
      ) : null}
    </div>
  )
}

export function Textarea({
  className,
  ref,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: React.Ref<HTMLTextAreaElement> }) {
  return (
    <textarea
      ref={ref}
      className={cn(
        fieldBase,
        'min-h-22 resize-y rounded-lg px-3 py-2.5 text-base leading-relaxed',
        className,
      )}
      {...props}
    />
  )
}

/**
 * Composer: a textarea with a toolbar row, used for answers, notes and AI prompts.
 * One filled surface holds both; focus puts the halo around the whole thing.
 */
export function Composer({
  className,
  toolbar,
  textareaClassName,
  ref,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  toolbar?: ReactNode
  textareaClassName?: string
  ref?: React.Ref<HTMLTextAreaElement>
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl bg-muted transition-[background-color,box-shadow] duration-150 ease-pk',
        'focus-within:shadow-[0_0_0_3px_var(--ds-accent-subtle),0_0_0_1px_color-mix(in_oklab,var(--ds-accent)_75%,transparent)]',
        className,
      )}
    >
      <textarea
        ref={ref}
        className={cn(
          'block min-h-24 w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-md leading-relaxed text-fg outline-none placeholder:text-fg-subtle',
          textareaClassName,
        )}
        {...props}
      />
      {toolbar ? <div className="flex items-center gap-1 px-2 pb-2">{toolbar}</div> : null}
    </div>
  )
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  // biome-ignore lint/a11y/noLabelWithoutControl: consumers pass htmlFor or wrap the control
  return <label className={cn('text-sm font-medium text-fg', className)} {...props} />
}

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  className,
}: {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  htmlFor?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="text-xs text-fg-subtle">{hint}</p>
      ) : null}
    </div>
  )
}
