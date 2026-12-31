import { useState, type ReactNode } from "react";
import { CalendarIcon, CheckIcon, ChevronDownIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";
import type { PeriodRange } from "@/entities/Statistic";
import { cn } from "@/shared/lib/utils";
import {
  Button,
  Calendar,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui";
import {
  formatPeriodRange,
  fromDateRange,
  getCalendarDefaultMonth,
  isSamePeriodRange,
  PERIOD_PRESETS,
  toDateRange,
} from "../model";

export interface DatePeriodPickerProps {
  range: PeriodRange;
  onChange: (range: PeriodRange) => void;
  className?: string;
  children?: ReactNode;
  footer?: (
    close: () => void,
    resetCalendar: (range: PeriodRange) => void,
  ) => ReactNode;
  summary?: string;
}

export function DatePeriodPicker({
  range,
  onChange,
  className,
  children,
  footer,
  summary,
}: DatePeriodPickerProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>(() =>
    toDateRange(range),
  );
  const [calendarKey, setCalendarKey] = useState(0);
  const presetRanges = PERIOD_PRESETS.map((preset) => ({
    preset,
    range: preset.getRange(),
  }));
  const activePreset = presetRanges.find(({ range: presetRange }) =>
    isSamePeriodRange(presetRange, range),
  );
  const triggerLabel = activePreset?.preset.label ?? formatPeriodRange(range);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);

    if (nextOpen) {
      setDraft(toDateRange(range));
      return;
    }
  };
  const updateDraft = (next: DateRange | undefined) => {
    if (!next?.from) return;
    setDraft(next);
    const period = next && fromDateRange(next);
    if (period) onChange(period);
  };
  function handlePresetClick(period: PeriodRange) {
    updateDraft(toDateRange(period));
    setCalendarKey((k) => k + 1);
    if (!children) setOpen(false);
  }
  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "relative min-w-[260px] justify-center rounded-2xl border-border bg-surface px-10 py-2.5 text-center text-base font-normal text-foreground hover:bg-[var(--secondary)]",
            className,
          )}
          aria-label={`Statistics filters: ${triggerLabel} ${summary ?? ""}`}
        >
          <CalendarIcon className="absolute left-4 size-4 text-[var(--foreground-secondary)]" />
          <span className="truncate">{triggerLabel}</span>
          {summary && (
            <span className="rounded-full bg-secondary px-2 text-xs">
              {summary}
            </span>
          )}
          <ChevronDownIcon className="absolute right-4 size-4 text-[var(--foreground-secondary)]" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="center"
        sideOffset={8}
        className="w-auto max-w-[calc(100vw-2rem)] max-h-[var(--radix-popover-content-available-height)] overflow-auto p-0"
      >
        <div className="flex flex-col lg:flex-row">
          <div className="flex flex-col min-[720px]:flex-row">
            <div className="flex shrink-0 flex-col gap-1 border-b border-border p-2 min-[720px]:w-44 min-[720px]:border-r min-[720px]:border-b-0 max-[719px]:grid max-[719px]:grid-cols-2">
              <p className="px-2 py-1 text-xs font-medium text-muted-foreground">
                Presets
              </p>
              {presetRanges.map(({ preset, range: presetRange }) => {
                const isActive = activePreset?.preset.id === preset.id;

                return (
                  <Button
                    key={preset.id}
                    variant="ghost"
                    size="sm"
                    className={cn(
                      "h-9 w-full justify-start gap-2 rounded-lg px-3 py-2 text-sm font-normal",
                      isActive && "bg-accent text-accent-foreground",
                    )}
                    onClick={() => handlePresetClick(presetRange)}
                  >
                    {preset.label}
                    {isActive && <CheckIcon className="ml-auto size-4" />}
                  </Button>
                );
              })}
            </div>

            <Calendar
              key={calendarKey}
              mode="range"
              selected={draft}
              onSelect={updateDraft}
              defaultMonth={
                getCalendarDefaultMonth(draft) ?? new Date(range.from)
              }
              numberOfMonths={window.innerWidth < 720 ? 1 : 2}
              className="p-3"
            />
          </div>
          {children}
        </div>
        {footer?.(
          () => setOpen(false),
          (period) => {
            setDraft(toDateRange(period));
            setCalendarKey((k) => k + 1);
          },
        )}
      </PopoverContent>
    </Popover>
  );
}
