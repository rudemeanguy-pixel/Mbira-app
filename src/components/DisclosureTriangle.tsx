import type { CSSProperties, ReactNode, SyntheticEvent } from "react";
import { useGrokTheme } from "../lib/canvasShim";

export function DisclosureTriangle({
  title,
  hint,
  badge,
  activeDot = false,
  testId,
  open,
  defaultOpen = false,
  onOpenChange,
  children,
  style,
}: {
  title: string;
  hint?: string;
  badge?: string;
  activeDot?: boolean;
  testId: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
  style?: CSSProperties;
}) {
  const theme = useGrokTheme();
  const controlled = typeof open === "boolean";

  return (
    <details
      className="disclosure-triangle"
      data-disclosure={testId}
      data-disclosure-default-open={defaultOpen ? "1" : "0"}
      {...(controlled ? { open } : defaultOpen ? { open: true } : {})}
      onToggle={(event: SyntheticEvent<HTMLDetailsElement>) => {
        onOpenChange?.(event.currentTarget.open);
      }}
      style={{
        gridColumn: "1 / -1",
        borderRadius: 10,
        background: theme.bg.subtle,
        border: `1px solid ${activeDot ? "#F59E0B" : theme.border.subtle}`,
        ...style,
      }}
    >
      <summary className="disclosure-triangle-summary" data-disclosure-summary={testId}>
        <span className="disclosure-triangle-icon" aria-hidden="true">
          ▸
        </span>
        <span className="disclosure-triangle-title">{title}</span>
        {activeDot ? <span className="disclosure-active-dot" data-disclosure-active="1" aria-hidden="true" /> : null}
        {badge ? <span className="disclosure-badge">{badge}</span> : null}
        {hint ? <span className="disclosure-hint">{hint}</span> : null}
      </summary>
      <div className="disclosure-triangle-body">{children}</div>
    </details>
  );
}
