"use client";

import Link from "next/link";
import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";
import type { ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const styles: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-strong",
  secondary: "border border-divider bg-raised text-text hover:border-accent hover:text-accent",
  ghost: "text-text hover:bg-surface",
  danger: "border border-divider text-danger hover:border-danger",
};

const shape = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55 md:min-h-10";
const nudge = { rest: { x: 0 }, hover: { x: 3 }, tap: { x: 3 } };
const spring = { type: "spring", stiffness: 520, damping: 30, mass: 0.6 } as const;

function useMotionProps() {
  const reduced = useReducedMotion();
  const variants = reduced
    ? { rest: { opacity: 1 }, hover: { opacity: 0.92 }, tap: { opacity: 0.8 } }
    : { rest: { y: 0, scale: 1 }, hover: { y: -1.5, scale: 1 }, tap: { y: 0, scale: 0.97 } };
  return {
    variants,
    initial: "rest",
    whileHover: "hover",
    whileTap: "tap",
    transition: reduced ? { duration: 0.12 } : spring,
    iconVariants: reduced ? undefined : nudge,
  } as const;
}

interface Common {
  variant?: Variant;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Button({ variant = "secondary", icon, children, className = "", ...rest }: Common & Omit<HTMLMotionProps<"button">, "children">) {
  const { iconVariants, ...motionProps } = useMotionProps();
  return (
    <motion.button {...motionProps} className={`${shape} ${styles[variant]} ${className}`} {...rest}>
      {children}
      {icon ? <motion.span variants={iconVariants} transition={spring} className="inline-flex">{icon}</motion.span> : null}
    </motion.button>
  );
}

const MotionLink = motion.create(Link);

export function LinkButton({ variant = "secondary", icon, children, className = "", href, ...rest }: Common & { href: string; "aria-label"?: string }) {
  const { iconVariants, ...motionProps } = useMotionProps();
  return (
    <MotionLink href={href} {...motionProps} className={`${shape} ${styles[variant]} ${className}`} {...rest}>
      {children}
      {icon ? <motion.span variants={iconVariants} transition={spring} className="inline-flex">{icon}</motion.span> : null}
    </MotionLink>
  );
}

export function IconButton({ label, children, className = "", ...rest }: { label: string; children: ReactNode; className?: string } & Omit<HTMLMotionProps<"button">, "children">) {
  const { iconVariants: _unused, ...motionProps } = useMotionProps();
  void _unused;
  return (
    <motion.button aria-label={label} title={label} {...motionProps} className={`inline-flex size-11 items-center justify-center rounded-md text-muted transition-colors duration-150 hover:bg-surface hover:text-text md:size-9 ${className}`} {...rest}>
      {children}
    </motion.button>
  );
}
