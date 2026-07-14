import React, { useState, type ReactNode } from 'react'
import { Popover } from '@base-ui/react/popover'
import { format, parseISO } from 'date-fns'
import { CalendarIcon, ChevronDownIcon, CheckIcon } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet'
import { Calendar } from '@/components/ui/calendar'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface FormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  onSave: () => void
  saveDisabled?: boolean
  /** Read-only mode: hides Save, shows a single Close button. Used for the "View" row action. */
  readOnly?: boolean
  children: ReactNode
}

export function FormSheet({ open, onOpenChange, title, description, onSave, saveDisabled, readOnly, children }: FormSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="data-[side=right]:w-full data-[side=right]:min-[500px]:w-[500px] data-[side=right]:sm:max-w-none gap-0 p-0 flex flex-col"
      >
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="flex flex-col gap-4">
            {children}
          </div>
        </div>

        <SheetFooter className="border-t px-5 py-4 flex-row justify-end gap-2">
          {readOnly ? (
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={onSave} disabled={saveDisabled}>
                Save
              </Button>
            </>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

interface FieldProps {
  label: string
  required?: boolean
  children: ReactNode
  hint?: string
}

export function Field({ label, required, children, hint }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-foreground">
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

interface FormSelectProps {
  value?: string
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void
  disabled?: boolean
  className?: string
  children?: ReactNode
}

export function FormSelect({ value, onChange, disabled, className, children }: FormSelectProps) {
  const options = React.Children.toArray(children)
    .filter(React.isValidElement)
    .map((child) => {
      const el = child as React.ReactElement<{ value?: string; children?: ReactNode }>
      return {
        value: String(el.props.value ?? ''),
        label: String(el.props.children ?? el.props.value ?? ''),
      }
    })

  const selected = options.find(o => o.value === String(value ?? ''))

  function pick(v: string) {
    onChange?.({ target: { value: v } } as React.ChangeEvent<HTMLSelectElement>)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={disabled}
        className={cn(
          'h-9 w-full inline-flex items-center justify-between rounded-lg border border-input bg-transparent px-3 text-sm font-normal text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30',
          className
        )}
      >
        <span>{selected?.label ?? ''}</span>
        <ChevronDownIcon className="size-4 shrink-0 opacity-50" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {options.map(opt => (
          <DropdownMenuItem key={opt.value} onClick={() => pick(opt.value)}>
            {opt.label}
            {opt.value === String(value ?? '') && <CheckIcon className="ml-auto size-3.5" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  className?: string
}

export function FormInput({ className, ...props }: FormInputProps) {
  return (
    <Input
      className={cn('h-9 text-sm placeholder:text-sm', className)}
      {...props}
    />
  )
}

/** Single-date calendar picker for forms. value and onChange use YYYY-MM-DD strings. */
interface FormDatePickerProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
}

export function FormDatePicker({ value, onChange, placeholder = 'Pick a date', disabled }: FormDatePickerProps) {
  const [open, setOpen] = useState(false)

  const selected = value ? parseISO(value) : undefined
  const label = selected ? format(selected, 'dd MMM yyyy') : placeholder

  function handleSelect(date: Date | undefined) {
    onChange(date ? format(date, 'yyyy-MM-dd') : '')
    if (date) setOpen(false)
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        disabled={disabled}
        className={cn(
          buttonVariants({ variant: 'outline' }),
          'h-9 w-full justify-start gap-2 font-normal',
          !value && 'text-muted-foreground',
          disabled && 'pointer-events-none opacity-50'
        )}
      >
        <CalendarIcon className="size-4 shrink-0" />
        <span>{label}</span>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner side="bottom" align="start" sideOffset={4} className="z-[60]">
          <Popover.Popup
            className={cn(
              'rounded-lg border bg-popover shadow-md shadow-black/10 dark:shadow-black/40 ring-1 ring-foreground/10',
              'origin-(--transform-origin)',
              'data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95',
              'data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
              'duration-100 outline-none overflow-hidden'
            )}
          >
            <Calendar
              mode="single"
              selected={selected}
              onSelect={handleSelect}
              autoFocus
            />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
