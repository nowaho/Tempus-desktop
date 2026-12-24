import { useId, useState, type FormEvent } from "react";
import type { ChartOptions } from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import type {
  PluginUiButtonBlock,
  PluginUiChartBlock,
  PluginUiFormBlock,
  PluginUiFormField,
  PluginUiListBlock,
  PluginUiProgressBlock,
  PluginUiStackBlock,
  PluginUiStatBlock,
  PluginUiTableBlock,
  PluginUiTextBlock,
  PluginUiBlock,
} from "shared/plugins/ui";
import { cn } from "@/shared/lib/utils";
import { ICONS, type IconName } from "@/shared/model/icons";
import {
  Button,
  Icon,
  Input,
  Label,
  ProgressBar,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui";

export interface PluginActionOptions {
  values?: Record<string, unknown>;
  payload?: unknown;
}

export type PluginActionDispatch = (
  actionId: string,
  options?: PluginActionOptions,
) => Promise<unknown>;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isIconName(value: string): value is IconName {
  return Object.prototype.hasOwnProperty.call(ICONS, value);
}

function StatBlockView({ block }: { block: PluginUiStatBlock }) {
  const iconName =
    block.icon !== undefined && isIconName(block.icon)
      ? block.icon
      : undefined;

  return (
    <div className="flex min-w-0 items-start gap-3">
      {iconName && (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background/40">
          <Icon name={iconName} width={20} height={20} />
        </span>
      )}
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-sm text-[var(--foreground-secondary)]">
          {block.label}
        </span>
        <span className="text-[28px] font-bold leading-none tracking-tight tabular-nums">
          {block.value}
        </span>
        {block.hint && (
          <span className="text-xs text-muted-foreground">{block.hint}</span>
        )}
      </div>
    </div>
  );
}

function TextBlockView({ block }: { block: PluginUiTextBlock }) {
  const variant = block.variant ?? "body";
  return (
    <p
      className={cn(
        "whitespace-pre-wrap break-words",
        variant === "heading"
          ? "text-base font-semibold"
          : variant === "muted"
            ? "text-sm text-muted-foreground"
            : "text-sm",
      )}
    >
      {block.text}
    </p>
  );
}

function ListBlockView({ block }: { block: PluginUiListBlock }) {
  if (block.items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {block.emptyText ?? "Nothing to show."}
      </p>
    );
  }

  return (
    <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
      {block.items.map((item, index) => (
        <li
          key={item.id ?? index}
          className="flex items-start justify-between gap-3 px-3 py-2 text-sm"
        >
          <div className="min-w-0">
            <p className="break-words">{item.label}</p>
            {item.description && (
              <p className="break-words text-xs text-muted-foreground">
                {item.description}
              </p>
            )}
          </div>
          {item.value !== undefined && (
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {item.value}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function TableBlockView({ block }: { block: PluginUiTableBlock }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            {block.columns.map((column) => (
              <TableHead key={column.key} className="px-3">
                {column.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {block.rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={Math.max(1, block.columns.length)}
                className="px-3 py-4 text-center text-sm text-muted-foreground"
              >
                {block.emptyText ?? "No rows."}
              </TableCell>
            </TableRow>
          ) : (
            block.rows.map((row, rowIndex) => (
              <TableRow key={rowIndex}>
                {block.columns.map((column) => {
                  const text = formatCell(row[column.key]);
                  return (
                    <TableCell
                      key={column.key}
                      className="max-w-[320px] truncate px-3"
                      title={text}
                    >
                      {text}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function ProgressBlockView({ block }: { block: PluginUiProgressBlock }) {
  const max = block.max ?? 1;
  const percent = (block.value / max) * 100;
  const clampedPercent = Math.min(100, Math.max(0, percent));

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <span className="break-words text-sm">{block.label}</span>
        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
          {Math.round(clampedPercent)}%
        </span>
      </div>
      <ProgressBar percent={percent} label={block.label} size="medium" />
      {block.hint && (
        <p className="break-words text-xs text-muted-foreground">
          {block.hint}
        </p>
      )}
    </div>
  );
}

interface ChartTheme {
  bar: string;
  line: string;
  grid: string;
  tick: string;
  tooltipBg: string;
  tooltipTitle: string;
}

function cssVar(name: string, fallback: string): string {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue(name)
      .trim() || fallback
  );
}

function readChartTheme(): ChartTheme {
  return {
    bar: cssVar("--chart-bar", "#d9d9d9"),
    line: cssVar("--chart-line", "#fafafa"),
    grid: cssVar("--chart-grid", "#262626"),
    tick: cssVar("--chart-tick", "#737373"),
    tooltipBg: cssVar("--chart-tooltip-bg", "#262626"),
    tooltipTitle: cssVar("--chart-tooltip-title", "#e5e5e5"),
  };
}

function buildChartOptions(theme: ChartTheme): ChartOptions<"bar"> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 200 },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: theme.tooltipBg,
        titleColor: theme.tooltipTitle,
        bodyColor: theme.tooltipTitle,
        displayColors: false,
        callbacks: {
          title: () => "",
          label: (context) =>
            `${context.label ? `${context.label}: ` : ""}${context.parsed.y ?? 0}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { color: theme.tick, font: { size: 11 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: theme.grid },
        border: { display: false },
        ticks: { color: theme.tick, font: { size: 11 } },
      },
    },
  };
}

function ChartBlockView({ block }: { block: PluginUiChartBlock }) {
  const labels = block.data.map((point) => point.label);
  const values = block.data.map((point) => point.value);

  return (
    <div className="flex min-w-0 flex-col gap-2">
      {block.label && (
        <p className="text-sm text-[var(--foreground-secondary)]">
          {block.label}
        </p>
      )}
      {block.data.length === 0 ? (
        <p className="flex h-[160px] items-center justify-center text-sm text-muted-foreground">
          No data.
        </p>
      ) : (
        <div className="relative h-[180px] w-full min-w-0">
          {block.kind === "line" ? (
            <Line
              data={{
                labels,
                datasets: [
                  {
                    data: values,
                    borderColor: cssVar("--chart-line", "#fafafa"),
                    backgroundColor: cssVar("--chart-line", "#fafafa"),
                    borderWidth: 2,
                    pointRadius: 2.5,
                    tension: 0.35,
                    fill: false,
                  },
                ],
              }}
              options={
                buildChartOptions(
                  readChartTheme(),
                ) as unknown as ChartOptions<"line">
              }
            />
          ) : (
            <Bar
              data={{
                labels,
                datasets: [
                  {
                    data: values,
                    backgroundColor: cssVar("--chart-bar", "#d9d9d9"),
                    hoverBackgroundColor: cssVar("--chart-bar", "#d9d9d9"),
                    borderRadius: 4,
                    borderSkipped: false,
                    maxBarThickness: 36,
                  },
                ],
              }}
              options={buildChartOptions(readChartTheme())}
            />
          )}
        </div>
      )}
    </div>
  );
}

type FormFieldValue = string | boolean;

function createInitialValues(
  fields: readonly PluginUiFormField[],
): Record<string, FormFieldValue> {
  const values: Record<string, FormFieldValue> = {};
  for (const field of fields) {
    values[field.name] = field.type === "boolean" ? false : "";
  }
  return values;
}

function FormBlockView({
  block,
  dispatchAction,
}: {
  block: PluginUiFormBlock;
  dispatchAction: PluginActionDispatch;
}) {
  const formId = useId();
  const [values, setValues] = useState<Record<string, FormFieldValue>>(() =>
    createInitialValues(block.fields),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setFieldValue = (name: string, value: FormFieldValue) => {
    setValues((current) => ({ ...current, [name]: value }));
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const submitted: Record<string, unknown> = {};
    for (const field of block.fields) {
      const current =
        values[field.name] ??
        (field.type === "boolean" ? false : "");

      if (field.type === "boolean") {
        if (field.required && !current) {
          setError(`${field.label} is required`);
          return;
        }
        submitted[field.name] = Boolean(current);
        continue;
      }

      const raw = String(current).trim();
      if (raw.length === 0) {
        if (field.required) {
          setError(`${field.label} is required`);
          return;
        }
        continue;
      }

      if (field.type === "number") {
        const parsed = Number(raw);
        if (!Number.isFinite(parsed)) {
          setError(`${field.label} must be a number`);
          return;
        }
        submitted[field.name] = parsed;
      } else {
        submitted[field.name] = raw;
      }
    }

    setPending(true);
    setError(null);
    try {
      await dispatchAction(block.action, { values: submitted });
    } catch (actionError: unknown) {
      setError(errorMessage(actionError));
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      className="flex min-w-0 flex-col gap-3"
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
    >
      {block.fields.map((field) => {
        const inputId = `${formId}-${field.name}`;
        const current =
          values[field.name] ??
          (field.type === "boolean" ? false : "");
        const label = `${field.label}${field.required ? " *" : ""}`;

        if (field.type === "boolean") {
          return (
            <div
              key={field.name}
              className="flex items-center justify-between gap-3"
            >
              <Label htmlFor={inputId} className="font-normal">
                {label}
              </Label>
              <Switch
                id={inputId}
                checked={Boolean(current)}
                onCheckedChange={(checked) =>
                  setFieldValue(field.name, checked)
                }
              />
            </div>
          );
        }

        return (
          <div key={field.name} className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor={inputId}>{label}</Label>
            {field.type === "select" ? (
              <Select
                value={String(current) === "" ? undefined : String(current)}
                onValueChange={(value) => setFieldValue(field.name, value)}
              >
                <SelectTrigger id={inputId} className="w-full">
                  <SelectValue placeholder={field.placeholder ?? "Select..."} />
                </SelectTrigger>
                <SelectContent>
                  {(field.options ?? []).map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                id={inputId}
                type={field.type === "number" ? "number" : "text"}
                step={field.type === "number" ? "any" : undefined}
                value={String(current)}
                placeholder={field.placeholder}
                onChange={(event) =>
                  setFieldValue(field.name, event.target.value)
                }
              />
            )}
          </div>
        );
      })}

      {error && (
        <p role="alert" className="break-words text-xs text-destructive">
          {error}
        </p>
      )}

      <div>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Working..." : (block.submitLabel ?? "Submit")}
        </Button>
      </div>
    </form>
  );
}

function ButtonBlockView({
  block,
  dispatchAction,
}: {
  block: PluginUiButtonBlock;
  dispatchAction: PluginActionDispatch;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (pending || block.disabled) return;
    setPending(true);
    setError(null);
    try {
      await dispatchAction(
        block.action,
        block.payload !== undefined ? { payload: block.payload } : undefined,
      );
    } catch (actionError: unknown) {
      setError(errorMessage(actionError));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <Button
        variant={block.variant ?? "default"}
        size="sm"
        disabled={block.disabled || pending}
        onClick={() => void handleClick()}
      >
        {pending ? "Working..." : block.label}
      </Button>
      {error && (
        <p role="alert" className="break-words text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

const stackGapClass: Record<"sm" | "md" | "lg", string> = {
  sm: "gap-2",
  md: "gap-4",
  lg: "gap-6",
};

function StackBlockView({
  block,
  dispatchAction,
}: {
  block: PluginUiStackBlock;
  dispatchAction: PluginActionDispatch;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0",
        block.direction === "row"
          ? "flex-row flex-wrap items-start"
          : "flex-col",
        stackGapClass[block.gap ?? "md"],
      )}
    >
      {block.children.map((child, index) => (
        <PluginBlockRenderer
          key={index}
          block={child}
          dispatchAction={dispatchAction}
        />
      ))}
    </div>
  );
}

export function PluginBlockRenderer({
  block,
  dispatchAction,
}: {
  block: PluginUiBlock;
  dispatchAction: PluginActionDispatch;
}) {
  switch (block.type) {
    case "stat":
      return <StatBlockView block={block} />;
    case "text":
      return <TextBlockView block={block} />;
    case "list":
      return <ListBlockView block={block} />;
    case "table":
      return <TableBlockView block={block} />;
    case "progress":
      return <ProgressBlockView block={block} />;
    case "chart":
      return <ChartBlockView block={block} />;
    case "form":
      return <FormBlockView block={block} dispatchAction={dispatchAction} />;
    case "button":
      return (
        <ButtonBlockView block={block} dispatchAction={dispatchAction} />
      );
    case "stack":
      return (
        <StackBlockView block={block} dispatchAction={dispatchAction} />
      );
  }
  return null;
}
