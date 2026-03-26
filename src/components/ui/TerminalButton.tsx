"use client";

import Link from "next/link";
import { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

interface TerminalButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "accent";
  size?: "sm" | "md";
  className?: string;
  children: React.ReactNode;
  href?: string;
}

export function TerminalButton({
  variant = "default",
  size = "md",
  className,
  children,
  href,
  ...props
}: TerminalButtonProps) {
  const baseStyles = cn(
    "font-body text-[13px] dark:text-[9px] uppercase tracking-[1px] dark:tracking-[2px] transition-all duration-150 inline-flex items-center justify-center",
    "rounded-[--radius-button]",
    "focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2",
    // Light mode: physical press effect
    "hover:scale-[1.02] hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)]",
    "active:scale-[0.97] active:shadow-[0_1px_2px_rgba(0,0,0,0.1)]",
    // Dark mode: cancel transforms — terminal buttons don't bounce
    "dark:hover:scale-100 dark:active:scale-100 dark:hover:shadow-none dark:active:shadow-none"
  );

  const variantStyles = {
    default: cn(
      "bg-accent-soft text-text-secondary hover:bg-border hover:text-text-primary",
      "dark:bg-transparent dark:border dark:border-border dark:text-text-muted dark:hover:border-border-active dark:hover:text-text-secondary"
    ),
    accent: cn(
      "bg-accent text-white hover:bg-accent/90",
      "dark:bg-transparent dark:border dark:border-accent/30 dark:text-accent/60 dark:hover:border-accent/60 dark:hover:text-accent"
    ),
  };

  const sizeStyles = {
    sm: "px-3 py-1.5",
    md: "px-5 py-2.5",
  };

  const classes = cn(baseStyles, variantStyles[variant], sizeStyles[size], className);

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}

export default TerminalButton;
