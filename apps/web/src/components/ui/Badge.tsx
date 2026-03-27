export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "jack" | "success" | "warn" | "danger";
  className?: string;
}) {
  const map = {
    neutral: "border-border bg-elevated text-muted",
    jack: "border-jack/40 bg-jack/10 text-jack",
    success: "border-success/40 bg-success/10 text-success",
    warn: "border-warn/40 bg-warn/10 text-warn",
    danger: "border-danger/40 bg-danger/10 text-danger",
  } as const;
  return (
    <span
      className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-medium ${map[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
