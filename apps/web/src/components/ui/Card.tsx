import type { HTMLAttributes } from "react";
import { motion } from "framer-motion";

export function Card({ className = "", children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`rounded-2xl border border-border bg-surface/80 p-6 shadow-card backdrop-blur-sm ${className}`}
    >
      <div className="contents" {...props}>
        {children}
      </div>
    </motion.div>
  );
}
