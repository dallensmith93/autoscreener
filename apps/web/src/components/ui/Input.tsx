import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

export function Input({
  className = "",
  label,
  hint,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-xs font-medium uppercase tracking-wide text-muted">{label}</span>}
      <input
        className={`w-full rounded-xl border border-border bg-elevated px-4 py-3 text-sm text-zinc-100 outline-none ring-0 transition placeholder:text-muted focus:border-accent/60 focus:ring-2 focus:ring-accent/20 ${className}`}
        {...props}
      />
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function TextArea({
  className = "",
  label,
  hint,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; hint?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-xs font-medium uppercase tracking-wide text-muted">{label}</span>}
      <textarea
        className={`min-h-[120px] w-full resize-y rounded-xl border border-border bg-elevated px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-muted focus:border-accent/60 focus:ring-2 focus:ring-accent/20 ${className}`}
        {...props}
      />
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}
