import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type TerminalScreenProps = {
  topLeft?: ReactNode;
  topRight?: ReactNode;
  bottomLeft?: ReactNode;
  className?: string;
  children: ReactNode;
};

const hud = "absolute font-mono text-[10px] uppercase tracking-widest text-muted";

/** fica sempre escura, mesmo no tema claro, como a tela de um aparelho. */
export function TerminalScreen({ topLeft, topRight, bottomLeft, className, children }: TerminalScreenProps) {
  return (
    <div className={cn(
      "relative grid min-h-[320px] place-items-center overflow-hidden rounded-lg border border-border bg-[#040209] p-6 text-[#F1EBFF]",
      className,
    )}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 1px, transparent 1px 3px)" }} />
      {topLeft && <div className={cn(hud, "left-3.5 top-3")}>{topLeft}</div>}
      {topRight && <div className={cn(hud, "right-3.5 top-3 text-right")}>{topRight}</div>}
      {bottomLeft && <div className={cn(hud, "bottom-3 left-3.5")}>{bottomLeft}</div>}
      <div className="relative z-10 grid place-items-center">{children}</div>
    </div>
  );
}
