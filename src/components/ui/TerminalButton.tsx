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
  const baseStyles =
    "border font-body text-[9px] uppercase tracking-[2px] transition-colors duration-150 inline-flex items-center justify-center focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent/50 focus-visible:outline-offset-2";

  const variantStyles = {
    default:
      "border-border text-text-muted hover:border-border-active hover:text-text-secondary",
    accent:
      "border-accent/30 text-accent/60 hover:border-accent/60 hover:text-accent",
  };

  const sizeStyles = {
    sm: "px-3 py-1.5",
    md: "px-5 py-2.5",
  };

  const classes = cn(
    baseStyles,
    variantStyles[variant],
    sizeStyles[size],
    className
  );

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
