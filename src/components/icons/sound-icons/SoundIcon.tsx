import type { SVGProps } from "react";
import { soundIconPath, type SoundIconName } from "./shapes";

interface SoundIconProps extends Omit<SVGProps<SVGSVGElement>, "children" | "name"> {
  name: SoundIconName;
  /** Rendered width in px. Best at 32 and up; the holes close up below that. */
  size?: number | string;
  /** Accessible name. Leave out when the icon sits next to visible text. */
  label?: string;
}

/** A still sound icon in `currentColor`. Same drawing as SoundIconMorph. */
export function SoundIcon({ name, size = 64, label, ...rest }: SoundIconProps) {
  return (
    <svg
      width={size}
      viewBox="-135 -125 270 250"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      focusable="false"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      {...rest}
    >
      <path d={soundIconPath(name)} fillRule="evenodd" />
    </svg>
  );
}
