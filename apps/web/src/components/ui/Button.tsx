import type { ButtonHTMLAttributes } from "react";
import { motion } from "framer-motion";

type Variant = "primary" | "ghost" | "danger" | "jack";

export function Button({
  variant = "primary",
  className = "",
  children,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const styles: Record<Variant, string> = {
    primary:
      "bg-accent text-white hover:bg-accentDim shadow-glow border border-white/10",
    ghost: "bg-transparent border border-border text-zinc-200 hover:bg-elevated",
    danger: "bg-danger/20 text-danger border border-danger/40 hover:bg-danger/30",
    jack: "bg-jack/15 text-jack border border-jack/40 hover:bg-jack/25",
  };
  return (
    <motion.span whileTap={{ scale: 0.98 }} className="inline-flex">
      <button
        {...props}
        type={type}
        className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-40 ${styles[variant]} ${className}`}
      >
        {children}
      </button>
    </motion.span>
  );
}
