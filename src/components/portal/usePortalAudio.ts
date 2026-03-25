"use client";

import { useRef, useCallback, useEffect } from "react";

export function usePortalAudio() {
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const osc1Ref = useRef<OscillatorNode | null>(null);
  const osc2Ref = useRef<OscillatorNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const isStoppedRef = useRef(false);

  const startAmbient = useCallback(() => {
    // Guard: SSR or already running or already stopped
    if (typeof window === "undefined" || ctxRef.current || isStoppedRef.current) return;

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      ctxRef.current = ctx;

      // Low-pass filter for warm drone
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 200;
      filterRef.current = filter;

      // Gain node
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 2);
      gainRef.current = gain;

      // Connect filter -> gain -> output
      filter.connect(gain);
      gain.connect(ctx.destination);

      // Oscillator 1: deep bass sine at 55Hz
      const osc1 = ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.value = 55;
      osc1.connect(filter);
      osc1.start();
      osc1Ref.current = osc1;

      // Oscillator 2: sine at 110Hz
      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.value = 110;
      osc2.connect(filter);
      osc2.start();
      osc2Ref.current = osc2;
    } catch {
      // Web Audio not available — silently fail
    }
  }, []);

  const triggerWarp = useCallback(() => {
    const ctx = ctxRef.current;
    const gain = gainRef.current;
    const osc1 = osc1Ref.current;
    const osc2 = osc2Ref.current;

    if (!ctx || !gain || !osc1 || !osc2) return;

    try {
      const now = ctx.currentTime;

      // Ramp gain up
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.5);

      // Rising pitch
      osc1.frequency.cancelScheduledValues(now);
      osc1.frequency.setValueAtTime(osc1.frequency.value, now);
      osc1.frequency.linearRampToValueAtTime(75, now + 0.5);

      osc2.frequency.cancelScheduledValues(now);
      osc2.frequency.setValueAtTime(osc2.frequency.value, now);
      osc2.frequency.linearRampToValueAtTime(130, now + 0.5);

      // Fade out after 1 second
      gain.gain.linearRampToValueAtTime(0, now + 1.5);
    } catch {
      // Ignore errors during warp
    }
  }, []);

  const stopAll = useCallback(() => {
    isStoppedRef.current = true;
    const ctx = ctxRef.current;
    const gain = gainRef.current;

    if (!ctx) return;

    try {
      if (gain) {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.3);
      }

      // Close context after fade
      setTimeout(() => {
        try {
          osc1Ref.current?.stop();
          osc2Ref.current?.stop();
          ctx.close();
        } catch {
          // Already closed
        }
        ctxRef.current = null;
        gainRef.current = null;
        osc1Ref.current = null;
        osc2Ref.current = null;
        filterRef.current = null;
      }, 400);
    } catch {
      // Ignore cleanup errors
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        try {
          osc1Ref.current?.stop();
          osc2Ref.current?.stop();
          ctxRef.current.close();
        } catch {
          // Already closed
        }
      }
    };
  }, []);

  return { startAmbient, triggerWarp, stopAll };
}
