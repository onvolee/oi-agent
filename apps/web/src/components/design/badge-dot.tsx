"use client";

import { cn } from "@/lib/utils";
import { motion, type HTMLMotionProps } from "motion/react";

export function BadgeDot({ className, ...props }: HTMLMotionProps<"span">) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      {...props}
      className={cn(
        "relative inline-flex h-2 w-2 shrink-0 items-center justify-center",
        className,
      )}
    >
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
      <span className="relative size-1 rounded-full bg-success" />
    </motion.span>
  );
}
