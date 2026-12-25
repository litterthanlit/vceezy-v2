import LogoLab from "@/components/lab/LogoLab";
import SoundIconLab from "@/components/lab/SoundIconLab";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Logo lab",
  description: "The VCEEZY logo in motion — a waveform, a speaker and a tape, drawn from the same eight brush strokes.",
  robots: { index: false, follow: false },
};

export default function LogoLabPage() {
  return (
    <div className="pt-20 dark:pt-16 pb-16 px-6 sm:px-8 max-w-5xl mx-auto flex flex-col gap-24">
      <LogoLab />
      <SoundIconLab />
    </div>
  );
}
