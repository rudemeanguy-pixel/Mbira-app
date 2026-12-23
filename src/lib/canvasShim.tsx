import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
} from "react";

export {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
};
export type {
  ChangeEvent,
  CSSProperties,
  FocusEvent,
  FormEvent,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  ReactNode,
  RefObject,
  SyntheticEvent,
};

export type PageWidth = "column" | "wide" | "full";

export interface GrokTheme {
  kind: "light" | "dark";
  bg: { base: string; subtle: string; elevated: string };
  text: { primary: string; secondary: string; tertiary: string; onColor: string; onPrimary: string };
  fill: { primary: string; secondary: string };
  border: { subtle: string; weak: string; default: string; strong: string; focus: string };
  font: { family: string; mono: string };
  radius: { sm: number; md: number; lg: number; xl: number; full: number };
}

const DARK: GrokTheme = {
  kind: "dark",
  bg: { base: "#1A120C", subtle: "#2A1C12", elevated: "#26180F" },
  text: { primary: "#F6E8D4", secondary: "#C4A882", tertiary: "#8F7356", onColor: "#1A120C", onPrimary: "#1A120C" },
  fill: { primary: "#F6E8D4", secondary: "rgba(246,232,212,0.10)" },
  border: {
    subtle: "rgba(246,232,212,0.12)",
    weak: "rgba(246,232,212,0.16)",
    default: "rgba(246,232,212,0.22)",
    strong: "rgba(246,232,212,0.32)",
    focus: "rgba(245,158,11,0.70)",
  },
  font: {
    family: '"Iowan Old Style", "Palatino Linotype", Palatino, "Times New Roman", serif',
    mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  },
  radius: { sm: 4, md: 8, lg: 12, xl: 16, full: 9999 },
};

const LIGHT: GrokTheme = {
  kind: "light",
  bg: { base: "#F6EFE4", subtle: "#EFE3D2", elevated: "#FFF8EE" },
  text: { primary: "#2A1C12", secondary: "#6B5340", tertiary: "#8A7058", onColor: "#FFF8EE", onPrimary: "#FFF8EE" },
  fill: { primary: "#2A1C12", secondary: "rgba(42,28,18,0.08)" },
  border: {
    subtle: "rgba(42,28,18,0.10)",
    weak: "rgba(42,28,18,0.16)",
    default: "rgba(42,28,18,0.22)",
    strong: "rgba(42,28,18,0.32)",
    focus: "rgba(180,83,9,0.70)",
  },
  font: DARK.font,
  radius: DARK.radius,
};

function currentTheme(): GrokTheme {
  if (typeof window === "undefined") return DARK;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? LIGHT : DARK;
}

export function useGrokTheme(): GrokTheme {
  const [theme, setTheme] = useState<GrokTheme>(currentTheme);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => setTheme(currentTheme());
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return theme;
}

export function Page({
  title,
  summary,
  width = "wide",
  children,
}: {
  title: string;
  summary?: string;
  width?: PageWidth;
  children?: ReactNode;
  sources?: readonly string[];
  lang?: string;
  palette?: readonly string[];
}) {
  const theme = useGrokTheme();
  const maxWidth = width === "full" ? "100%" : width === "column" ? 720 : 1280;
  return (
    <div
      style={{
        maxWidth,
        margin: "0 auto",
        padding: "8px 12px 28px",
        color: theme.text.primary,
        fontFamily: theme.font.family,
      }}
    >
      <header style={{ marginBottom: 12 }}>
        <h1 style={{ margin: 0, fontSize: 22, lineHeight: 1.25, fontWeight: 800 }}>{title}</h1>
        {summary ? (
          <p style={{ margin: "6px 0 0", color: theme.text.secondary, fontSize: 13, lineHeight: 1.45 }}>{summary}</p>
        ) : null}
      </header>
      {children}
    </div>
  );
}

export function Section({
  heading,
  caption,
  actions,
  children,
}: {
  heading?: string;
  caption?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  id?: string;
  collapsible?: boolean;
  defaultOpen?: boolean;
}) {
  const theme = useGrokTheme();
  return (
    <section style={{ marginTop: 18 }}>
      {(heading || actions) && (
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, marginBottom: 8 }}>
          {heading ? <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{heading}</h2> : <span />}
          {actions}
        </div>
      )}
      {caption ? (
        <div style={{ margin: "0 0 10px", color: theme.text.secondary, fontSize: 12.5, lineHeight: 1.4 }}>{caption}</div>
      ) : null}
      {children}
    </section>
  );
}

export function Text({ children }: { children?: ReactNode }) {
  const theme = useGrokTheme();
  return <p style={{ margin: "8px 0", color: theme.text.secondary, fontSize: 13.5, lineHeight: 1.5 }}>{children}</p>;
}

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

export function Select<T extends string = string>({
  label,
  options,
  value,
  onChange,
  placeholder,
  disabled,
}: {
  label?: string;
  options: readonly (T | SelectOption<T>)[];
  value: T;
  onChange: (value: T) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  const theme = useGrokTheme();
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
      {label ? <span style={{ fontSize: 11.5, fontWeight: 700, color: theme.text.secondary }}>{label}</span> : null}
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as T)}
        style={{
          width: "100%",
          minHeight: 36,
          borderRadius: 8,
          border: `1px solid ${theme.border.strong}`,
          background: theme.bg.elevated,
          color: theme.text.primary,
          padding: "6px 8px",
          fontSize: 13,
        }}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((opt) => {
          const item = typeof opt === "string" ? { value: opt, label: opt } : opt;
          return (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          );
        })}
      </select>
    </label>
  );
}

export function Toggle({
  label,
  value,
  onChange,
  disabled,
}: {
  label?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const theme = useGrokTheme();
  return (
    <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: disabled ? "default" : "pointer" }}>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        disabled={disabled}
        onClick={() => onChange(!value)}
        style={{
          width: 36,
          height: 20,
          borderRadius: 999,
          border: "none",
          padding: 2,
          background: value ? "#B45309" : theme.border.strong,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: value ? "flex-end" : "flex-start",
        }}
      >
        <span style={{ width: 16, height: 16, borderRadius: 999, background: "#FFF8EE", display: "block" }} />
      </button>
      {label ? <span style={{ fontSize: 13, fontWeight: 700, color: theme.text.primary }}>{label}</span> : null}
    </label>
  );
}

export function Button({
  label,
  onClick,
  variant = "quiet",
  disabled,
}: {
  label: string;
  onClick: () => unknown;
  variant?: "primary" | "quiet";
  disabled?: boolean;
}) {
  const theme = useGrokTheme();
  const primary = variant === "primary";
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        void onClick();
      }}
      style={{
        minHeight: 36,
        padding: "0 12px",
        borderRadius: 8,
        border: primary ? "none" : `1px solid ${theme.border.strong}`,
        background: primary ? "#B45309" : theme.bg.subtle,
        color: primary ? "#FFFFFF" : theme.text.primary,
        fontWeight: 800,
        fontSize: 13,
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {label}
    </button>
  );
}

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

export function Segmented<T extends string = string>({
  options,
  value,
  onChange,
}: {
  options: readonly (T | SegmentedOption<T>)[];
  value: T;
  onChange: (value: T) => void;
}) {
  const theme = useGrokTheme();
  return (
    <div
      style={{
        display: "inline-flex",
        flexWrap: "wrap",
        gap: 4,
        padding: 4,
        borderRadius: 10,
        background: theme.bg.subtle,
        border: `1px solid ${theme.border.subtle}`,
      }}
    >
      {options.map((opt) => {
        const item = typeof opt === "string" ? { value: opt, label: opt } : opt;
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onChange(item.value)}
            style={{
              border: "none",
              borderRadius: 8,
              padding: "7px 10px",
              background: active ? "#B45309" : "transparent",
              color: active ? "#FFFFFF" : theme.text.primary,
              fontWeight: 800,
              fontSize: 12.5,
              cursor: "pointer",
            }}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
