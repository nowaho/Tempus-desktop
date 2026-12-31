import { useLayoutEffect, useRef, useState } from "react";
import { Check, Copy, Pin, PinOff, X } from "lucide-react";
import { windowMenu } from "@/shared/ipc/window";
import { useWindowState } from "@/shared/ipc/useWindowState";
import { formatTime } from "@/shared/lib/utils/formatTime";
import { usePreference } from "@/shared/model/preferences";
import { Button } from "@/shared/ui";
import { useMiniTimer } from "./model/useMiniTimer";

const MIN_WINDOW_WIDTH = 104;
const MIN_WINDOW_HEIGHT = 56;

export function TimerWindow() {
  const seconds = useMiniTimer();
  const time = formatTime(seconds);
  const { isPinned, isTimerHovered } = useWindowState();
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const CopyIcon = copyStatus === "copied" ? Check : Copy;
  const copyLabel = copyStatus === "failed" ? "Copy failed. Try again" : "Copy time";

  async function copyTime() {
    try {
      await navigator.clipboard.writeText(time);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  }
  const [textSize] = usePreference("timerWindow", "textSize");
  const [resizeToText] = usePreference("timerWindow", "resizeToText");
  const [backgroundColor] = usePreference("timerWindow", "backgroundColor");
  const [fontColor] = usePreference("timerWindow", "fontColor");
  const textRef = useRef<HTMLParagraphElement>(null);
  const pinLabel = isPinned ? "Unpin" : "Pin on top";
  const PinIcon = isPinned ? PinOff : Pin;

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;

    const applySize = () => {
      const rect = el.getBoundingClientRect();
      windowMenu.setSize(
        Math.max(MIN_WINDOW_WIDTH, Math.ceil(rect.width) + 40),
        Math.max(MIN_WINDOW_HEIGHT, Math.ceil(rect.height) + 44),
      );
    };

    applySize();
    if (!resizeToText) return;

    const observer = new ResizeObserver(applySize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [textSize, resizeToText]);

  return (
    <div
      style={{ backgroundColor: backgroundColor || undefined }}
      data-hovered={isTimerHovered}
      className="app-drag group flex h-screen w-screen flex-col select-none items-center overflow-hidden bg-surface pt-1.5 text-foreground"
    >
      <p
        ref={textRef}
        style={{
          fontSize: `${textSize}px`,
          color: fontColor || undefined,
        }}
        className="pointer-events-none my-auto w-fit shrink-0 whitespace-nowrap font-bold leading-none tabular-nums"
      >
        {time}
      </p>

      <div className="pointer-events-none order-first mr-1.5 flex shrink-0 gap-1 self-end opacity-0 transition-opacity duration-150 group-data-[hovered=true]:pointer-events-auto group-data-[hovered=true]:opacity-100 group-has-[:focus-visible]:opacity-100 group-data-[hovered=true]:[&>button]:app-nodrag">
        <Button
          variant="ghost"
          size="icon"
          aria-label={copyLabel}
          title={copyLabel}
          onClick={copyTime}
          onMouseLeave={() => setCopyStatus("idle")}
          onBlur={() => setCopyStatus("idle")}
          className={`size-7 rounded-md hover:bg-accent hover:text-foreground ${copyStatus === "failed" ? "text-danger" : "text-foreground-secondary"}`}
        >
          <CopyIcon className="size-4" aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={pinLabel}
          aria-pressed={isPinned}
          title={pinLabel}
          onClick={() => windowMenu.togglePin()}
          className={`size-7 rounded-md text-foreground-secondary hover:bg-accent hover:text-foreground ${isPinned ? "bg-accent text-foreground" : ""}`}
        >
          <PinIcon className="size-4" aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close"
          title="Close"
          onClick={() => windowMenu.close()}
          className="size-7 rounded-md text-foreground-secondary hover:bg-danger hover:text-foreground"
        >
          <X className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
