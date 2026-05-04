"use client";

import { cn } from "@/lib/utils";
import { motion, type HTMLMotionProps } from "motion/react";

// rgba channels for --success (#30d158). motion can't interpolate var()
// colors inside a box-shadow string, so we encode the channels explicitly.
const SUCCESS_RGB = "48, 209, 88";

export function BadgeDot({ className, ...props }: HTMLMotionProps<"span">) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{
        opacity: 1,
        scale: 1,
        boxShadow: [
          `0 0 0 0 rgba(${SUCCESS_RGB}, 0.45)`,
          `0 0 0 5px rgba(${SUCCESS_RGB}, 0)`,
        ],
      }}
      transition={{
        opacity: { duration: 0.2, ease: "easeOut" },
        scale: { duration: 0.2, ease: "easeOut" },
        boxShadow: { duration: 1.5, ease: "easeOut", repeat: Infinity },
      }}
      {...props}
      className={cn(
        "inline-block size-1.5 shrink-0 rounded-full bg-success",
        className,
      )}
    />
  );
}
