"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { cn } from "@/lib/cn";

interface Pad {
  id: number;
  name: string;
  key: string;
  play: (ctx: AudioContext) => void;
}

// Synth drum sounds using Web Audio API
function kick(ctx: AudioContext) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(150, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.15);
  gain.gain.setValueAtTime(0.8, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.3);
}

function snare(ctx: AudioContext) {
  // Noise burst
  const bufferSize = ctx.sampleRate * 0.15;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.5, ctx.currentTime);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 1000;
  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start();
  // Body
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(180, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.08);
  oscGain.gain.setValueAtTime(0.6, ctx.currentTime);
  oscGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.1);
}

function hihat(ctx: AudioContext, open = false) {
  const bufferSize = ctx.sampleRate * (open ? 0.3 : 0.05);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const gain = ctx.createGain();
  const decay = open ? 0.3 : 0.05;
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + decay);
  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 5000;
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start();
}

function clap(ctx: AudioContext) {
  for (let i = 0; i < 3; i++) {
    const bufferSize = ctx.sampleRate * 0.02;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let j = 0; j < bufferSize; j++) data[j] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = ctx.createGain();
    const offset = i * 0.01;
    gain.gain.setValueAtTime(0, ctx.currentTime + offset);
    gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + offset + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.08);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2000;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(ctx.currentTime + offset);
  }
}

function tom(ctx: AudioContext, freq: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.4, ctx.currentTime + 0.2);
  gain.gain.setValueAtTime(0.6, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.25);
}

function rim(ctx: AudioContext) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(800, ctx.currentTime);
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.03);
}

function cowbell(ctx: AudioContext) {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();
  osc1.type = "square";
  osc2.type = "square";
  osc1.frequency.value = 587;
  osc2.frequency.value = 845;
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
  osc1.connect(gain);
  osc2.connect(gain);
  gain.connect(ctx.destination);
  osc1.start();
  osc2.start();
  osc1.stop(ctx.currentTime + 0.15);
  osc2.stop(ctx.currentTime + 0.15);
}

function perc(ctx: AudioContext, freq: number, decay: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.5, ctx.currentTime + decay);
  gain.gain.setValueAtTime(0.4, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + decay);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + decay);
}

// 4x4 pad layout — keyboard mapped to:
// 1 2 3 4
// Q W E R
// A S D F
// Z X C V
const PADS: Pad[] = [
  { id: 0,  name: "KICK",    key: "1", play: kick },
  { id: 1,  name: "SNARE",   key: "2", play: snare },
  { id: 2,  name: "CLAP",    key: "3", play: clap },
  { id: 3,  name: "RIM",     key: "4", play: rim },
  { id: 4,  name: "HI-HAT",  key: "q", play: (ctx) => hihat(ctx, false) },
  { id: 5,  name: "OPEN HH", key: "w", play: (ctx) => hihat(ctx, true) },
  { id: 6,  name: "COWBELL", key: "e", play: cowbell },
  { id: 7,  name: "PERC 1",  key: "r", play: (ctx) => perc(ctx, 800, 0.08) },
  { id: 8,  name: "TOM HI",  key: "a", play: (ctx) => tom(ctx, 300) },
  { id: 9,  name: "TOM MID", key: "s", play: (ctx) => tom(ctx, 200) },
  { id: 10, name: "TOM LO",  key: "d", play: (ctx) => tom(ctx, 120) },
  { id: 11, name: "PERC 2",  key: "f", play: (ctx) => perc(ctx, 1200, 0.05) },
  { id: 12, name: "KICK 2",  key: "z", play: (ctx) => { kick(ctx); perc(ctx, 60, 0.2); } },
  { id: 13, name: "SNARE 2", key: "x", play: (ctx) => { snare(ctx); rim(ctx); } },
  { id: 14, name: "PERC 3",  key: "c", play: (ctx) => perc(ctx, 500, 0.12) },
  { id: 15, name: "CRASH",   key: "v", play: (ctx) => hihat(ctx, true) },
];

export default function DrumPad() {
  const [activePads, setActivePads] = useState<Set<number>>(new Set());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timeoutsRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const triggerPad = useCallback((pad: Pad) => {
    const ctx = getAudioContext();
    pad.play(ctx);

    // Visual feedback — flash the pad
    setActivePads((prev) => new Set(prev).add(pad.id));

    // Clear previous timeout for this pad
    const existing = timeoutsRef.current.get(pad.id);
    if (existing) clearTimeout(existing);

    const timeout = setTimeout(() => {
      setActivePads((prev) => {
        const next = new Set(prev);
        next.delete(pad.id);
        return next;
      });
      timeoutsRef.current.delete(pad.id);
    }, 120);
    timeoutsRef.current.set(pad.id, timeout);
  }, [getAudioContext]);

  // Keyboard listeners
  useEffect(() => {
    const keyMap = new Map<string, Pad>(PADS.map((p) => [p.key, p]));

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const pad = keyMap.get(e.key.toLowerCase());
      if (pad) {
        e.preventDefault();
        triggerPad(pad);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [triggerPad]);

  // Cleanup
  useEffect(() => {
    const timeouts = timeoutsRef.current;
    return () => {
      timeouts.forEach(clearTimeout);
      timeouts.clear();
    };
  }, []);

  return (
    <div>
      {/* Branding */}
      <div className="font-display text-xs text-accent tracking-[3px] mb-4">
        VCEEZY DRUMS
      </div>

      {/* 4x4 Pad Grid */}
      <div className="grid grid-cols-4 gap-1.5 max-w-sm select-none">
        {PADS.map((pad) => (
          <button
            key={pad.id}
            type="button"
            onMouseDown={() => triggerPad(pad)}
            onTouchStart={(e) => { e.preventDefault(); triggerPad(pad); }}
            className={cn(
              "aspect-square border border-border flex flex-col items-center justify-center",
              "cursor-pointer transition-all duration-75 touch-manipulation",
              "active:scale-95",
              activePads.has(pad.id)
                ? "bg-accent/30 border-accent shadow-[0_0_12px_rgba(133,255,137,0.3)]"
                : "bg-accent/[0.04] hover:bg-accent/10 hover:border-accent/40"
            )}
          >
            <span className="font-mono text-[10px] sm:text-xs text-accent leading-tight">
              {pad.name}
            </span>
            <span className="font-mono text-[9px] text-text-muted mt-1 uppercase">
              {pad.key}
            </span>
          </button>
        ))}
      </div>

      {/* Help text */}
      <p className="font-mono text-xs text-text-muted mt-4">
        tap pads or use keyboard: 1-4, Q-R, A-F, Z-V
      </p>
    </div>
  );
}
