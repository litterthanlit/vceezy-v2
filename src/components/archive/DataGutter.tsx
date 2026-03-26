"use client";

import { useReducedMotion } from "framer-motion";

const GUTTER_TEXT = `0x4F2A\nB7C1\n0021\nFF89\nHBAR\n0.0.8\n4729\nNFTS\n1111\nV1V2\nLOST\nTAPE\nSTEM\nDRUM\nVOCL\nGUIT\nFULL\n0xFF\nHBAR\n2021\n2022\n2023\n2024\n2025\nFREQ\n0001\n0047\n0111\nVCNZ\nHIP9\nLIFT\nOFF_`;

export default function DataGutter() {
  const reducedMotion = useReducedMotion();

  return (
    <>
      <style>{`
        @keyframes scroll-gutter {
          0% { transform: translateY(0); }
          100% { transform: translateY(-50%); }
        }
      `}</style>
      <div className="fixed top-12 left-0 bottom-0 w-12 border-r border-border overflow-hidden pointer-events-none z-10 hidden dark:lg:block">
        <div
          style={{
            animation: reducedMotion ? "none" : "scroll-gutter 60s linear infinite",
          }}
        >
          <pre className="text-[8px] leading-relaxed text-accent/[0.08] whitespace-pre p-1 font-body">
            {GUTTER_TEXT}
          </pre>
          <pre className="text-[8px] leading-relaxed text-accent/[0.08] whitespace-pre p-1 font-body">
            {GUTTER_TEXT}
          </pre>
        </div>
      </div>
    </>
  );
}
