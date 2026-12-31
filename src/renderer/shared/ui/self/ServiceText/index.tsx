import type { ComponentPropsWithoutRef } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/shared/lib/utils";

const variants = {
  success: {
    icon: CircleCheck,
    colors: "border-success/30 bg-success/10 text-success",
  },
  inform: {
    icon: Info,
    colors: "border-info/30 bg-info/10 text-info",
  },
  warning: {
    icon: TriangleAlert,
    colors: "border-warning/30 bg-warning/10 text-warning",
  },
  destructive: {
    icon: CircleAlert,
    colors: "border-destructive/30 bg-destructive/10 text-destructive",
  },
};

type ServiceTextProps = ComponentPropsWithoutRef<"p"> & {
  variant: keyof typeof variants;
  size?: "default" | "compact";
};

export function ServiceText({ variant, size = "default", className, children, ...props }: ServiceTextProps) {
  const { icon: Icon, colors } = variants[variant];
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-lg border",
        size === "compact" ? "p-2 text-xs" : "p-3 text-sm",
        colors,
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" className={cn("size-4 shrink-0", size === "default" && "mt-0.5")} />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}
