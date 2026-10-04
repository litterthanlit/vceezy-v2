import type { SVGProps } from "react";
import { iconPaths, type IconName } from "./icon-paths";

export type { IconName };
export { iconNames } from "./icon-paths";

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  name: IconName;
  /** Rendered width and height in px. Drawn on a 24px grid; 16, 20, 24 stay crispest. */
  size?: number | string;
  /**
   * Accessible name. Leave out when the icon sits next to visible text or
   * inside a button that already has an aria-label — it is then decorative.
   */
  label?: string;
}

/**
 * VCEEZY icon set: brush-weighted shapes drawn from the waves logo.
 * Inherits colour from `currentColor`, so `text-*` utilities and theme
 * tokens apply directly. Works in server and client components.
 *
 * Path data is generated — edit scripts/icons/icons.mjs, then `npm run icons`.
 */
export function Icon({ name, size = 20, label, className, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      focusable="false"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      {...rest}
    >
      {iconPaths[name].map((d, i) => (
        <path key={i} d={d} fillRule="evenodd" />
      ))}
    </svg>
  );
}

export default Icon;
