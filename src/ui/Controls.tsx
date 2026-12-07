import { Check, ChevronDown } from 'lucide-react'
import { Select as S, Switch as Sw, Tabs as Tb, ToggleGroup as TG } from 'radix-ui'
import { type ReactNode, useRef } from 'react'
import { cn } from './cn'
import { useGlide } from './glide'
import { fieldFocus } from './Input'

/* ─── Tabs ──────────────────────────────────────────────────────────────────── */

export const Tabs = Tb.Root
export const TabsContent = Tb.Content

/** The indicator glides to the active tab: `pill` like a segmented control, `underline` a line. */
export function TabsList({
  className,
  variant = 'pill',
  children,
  ...props
}: Tb.TabsListProps & { variant?: 'pill' | 'underline' }) {
  const ref = useRef<HTMLDivElement>(null)
  const { box, ready } = useGlide(ref, '[role="tab"][aria-selected="true"]')
  return (
    <Tb.List
      ref={ref}
      data-variant={variant}
      data-measured={box ? '' : undefined}
      className={cn(
        'group/tabs relative inline-flex items-center',
        variant === 'pill' && 'rounded-[10px] bg-muted p-[3px]',
        variant === 'underline' && 'gap-5 shadow-[inset_0_-1px_0_var(--ds-border)]',
        className,
      )}
      {...props}
    >
      {box ? (
        <span
          aria-hidden
          className={cn(
            'absolute left-0',
            variant === 'pill'
              ? 'top-[3px] bottom-[3px] rounded-[7px] bg-elevated shadow-card'
              : 'bottom-0 h-0.5 rounded-full bg-fg',
            ready && 'transition-[translate,width] duration-400 ease-spring',
          )}
          style={{ translate: `${box.x}px 0`, width: box.w }}
        />
      ) : null}
      {children}
    </Tb.List>
  )
}

export function TabsTrigger({ className, ...props }: Tb.TabsTriggerProps) {
  return (
    <Tb.Trigger
      className={cn(
        'relative z-10 inline-flex items-center gap-1.5 font-medium whitespace-nowrap text-fg-muted transition-colors duration-200 outline-none hover:text-fg data-[state=active]:text-fg [&_svg]:size-4',
        'group-data-[variant=pill]/tabs:h-7 group-data-[variant=pill]/tabs:rounded-[7px] group-data-[variant=pill]/tabs:px-3.5 group-data-[variant=pill]/tabs:text-sm',
        'group-data-[variant=underline]/tabs:h-9 group-data-[variant=underline]/tabs:text-base',
        'group-data-[variant=pill]/tabs:group-not-data-[measured]/tabs:data-[state=active]:bg-elevated group-data-[variant=pill]/tabs:group-not-data-[measured]/tabs:data-[state=active]:shadow-card',
        'group-data-[variant=underline]/tabs:group-not-data-[measured]/tabs:data-[state=active]:shadow-[inset_0_-2px_0_var(--ds-fg)]',
        className,
      )}
      {...props}
    />
  )
}

/* ─── Segmented control (single choice) ─────────────────────────────────────── */

export interface SegmentedOption<T extends string> {
  value: T
  label: ReactNode
  icon?: ReactNode
}

/** Day / Week / Month. One pill glides to the selection. */
export function SegmentedControl<T extends string>({
  value,
  onValueChange,
  options,
  size = 'md',
  className,
  label,
}: {
  value: T
  onValueChange: (value: T) => void
  options: SegmentedOption<T>[]
  size?: 'sm' | 'md'
  className?: string
  label?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const { box, ready } = useGlide(ref, '[data-state="on"]')
  return (
    <TG.Root
      ref={ref}
      type="single"
      value={value}
      aria-label={label}
      onValueChange={(next) => next && onValueChange(next as T)}
      className={cn(
        'relative inline-flex items-center rounded-[10px] bg-muted p-[3px] select-none',
        className,
      )}
    >
      {box ? (
        <span
          aria-hidden
          className={cn(
            'absolute top-[3px] bottom-[3px] left-0 rounded-[7px] bg-elevated shadow-card',
            ready && 'transition-[translate,width] duration-400 ease-spring',
          )}
          style={{ translate: `${box.x}px 0`, width: box.w }}
        />
      ) : null}
      {options.map((option) => (
        <TG.Item
          key={option.value}
          value={option.value}
          className={cn(
            'relative z-10 inline-flex flex-1 items-center justify-center gap-1.5 rounded-[7px] font-medium whitespace-nowrap text-fg-muted transition-colors duration-200 ease-pk outline-none hover:text-fg data-[state=on]:text-fg [&_svg]:size-3.5',
            size === 'sm' ? 'h-6 px-2.5 text-xs' : 'h-7 px-3.5 text-sm',
            !box && 'data-[state=on]:bg-elevated data-[state=on]:shadow-card',
          )}
        >
          {option.icon}
          {option.label}
        </TG.Item>
      ))}
    </TG.Root>
  )
}

/* ─── Switch ────────────────────────────────────────────────────────────────── */

/** iOS-style switch. The thumb stretches while pressed, then springs into place. */
export function Switch({ className, ...props }: Sw.SwitchProps) {
  return (
    <Sw.Root
      className={cn(
        'group/switch peer relative inline-flex h-[26px] w-[44px] shrink-0 cursor-pointer items-center rounded-full p-[2px]',
        'bg-fg/12 transition-colors duration-200 ease-pk data-[state=checked]:bg-success',
        'disabled:cursor-not-allowed disabled:opacity-40',
        className,
      )}
      {...props}
    >
      <Sw.Thumb
        className={cn(
          'pointer-events-none block size-[22px] rounded-full bg-white shadow-thumb',
          'transition-[width,translate] duration-300 ease-spring',
          'group-active/switch:w-[27px] data-[state=checked]:translate-x-[18px] group-active/switch:data-[state=checked]:translate-x-[13px]',
        )}
      />
    </Sw.Root>
  )
}

/** A labelled switch row, as used in settings lists. */
export function SwitchRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  id: string
  label: ReactNode
  description?: ReactNode
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
}) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-6 py-2.5">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-base text-fg">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-xs text-fg-muted">{description}</span>
        ) : null}
      </label>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} />
    </div>
  )
}

/* ─── Select ────────────────────────────────────────────────────────────────── */

export interface SelectOption {
  value: string
  label: ReactNode
}

export function Select({
  value,
  onValueChange,
  options,
  placeholder,
  prefix,
  className,
  size = 'md',
  label,
}: {
  value?: string
  onValueChange: (value: string) => void
  options: SelectOption[]
  placeholder?: ReactNode
  /** Shown before the value, e.g. "状态". */
  prefix?: ReactNode
  className?: string
  size?: 'sm' | 'md'
  label?: string
}) {
  return (
    <S.Root value={value} onValueChange={onValueChange}>
      <S.Trigger
        aria-label={label}
        className={cn(
          'inline-flex items-center gap-1.5 bg-muted whitespace-nowrap text-fg-muted outline-none transition-[background-color,box-shadow,transform] duration-150 ease-pk hover:bg-muted-hover active:scale-[0.99] data-[placeholder]:text-fg-subtle',
          fieldFocus,
          size === 'sm' ? 'h-7 rounded-md px-2.5 text-sm' : 'h-9 rounded-lg px-3 text-base',
          className,
        )}
      >
        {prefix ? <span>{prefix}</span> : null}
        <span className="font-medium text-fg">
          <S.Value placeholder={placeholder} />
        </span>
        <S.Icon className="ml-auto text-fg-subtle">
          <ChevronDown className="size-4" />
        </S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content
          position="popper"
          sideOffset={6}
          className="z-50 max-h-[var(--radix-select-content-available-height)] min-w-[var(--radix-select-trigger-width)] origin-(--radix-select-content-transform-origin) overflow-hidden rounded-xl bg-elevated p-1 shadow-popover data-[state=closed]:animate-pop-out data-[state=open]:animate-pop-in"
        >
          <S.Viewport>
            {options.map((option) => (
              <S.Item
                key={option.value}
                value={option.value}
                className="relative flex h-8 cursor-default items-center rounded-lg pr-8 pl-2.5 text-base text-fg outline-none transition-colors duration-75 select-none data-[highlighted]:bg-muted"
              >
                <S.ItemText>{option.label}</S.ItemText>
                <S.ItemIndicator className="absolute right-2">
                  <Check className="size-4 text-accent" />
                </S.ItemIndicator>
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  )
}
