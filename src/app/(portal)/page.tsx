"use client";

import { useColorScheme } from "@/hooks/useColorScheme";
import Portal from "@/components/portal/Portal";
import PortalLight from "@/components/portal/PortalLight";

export default function PortalPage() {
  const scheme = useColorScheme();
  return scheme === "dark" ? <Portal /> : <PortalLight />;
}
