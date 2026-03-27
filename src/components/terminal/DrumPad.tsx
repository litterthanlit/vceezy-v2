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

interface RecordedHit {
  padId: number;
  time: number; // ms offset from loop start
}

const LOOP_LENGTH = 8000; // 8 seconds (4 bars at 120 BPM)

export default function DrumPad() {
  const [activePads, setActivePads] = useState<Set<number>>(new Set());
  const [lastHit, setLastHit] = useState<string>("—");
  const [hitCount, setHitCount] = useState(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timeoutsRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  // Loop recorder state
  const [mode, setMode] = useState<"idle" | "recording" | "playing">("idle");
  const [progress, setProgress] = useState(0); // 0-1 progress through loop
  const recordedHits = useRef<RecordedHit[]>([]);
  const loopStartTime = useRef(0);
  const playbackTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const progressInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const loopTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const flashPad = useCallback((padId: number) => {
    setActivePads((prev) => new Set(prev).add(padId));
    const existing = timeoutsRef.current.get(padId);
    if (existing) clearTimeout(existing);
    const timeout = setTimeout(() => {
      setActivePads((prev) => {
        const next = new Set(prev);
        next.delete(padId);
        return next;
      });
      timeoutsRef.current.delete(padId);
    }, 150);
    timeoutsRef.current.set(padId, timeout);
  }, []);

  const triggerPad = useCallback((pad: Pad) => {
    const ctx = getAudioContext();
    pad.play(ctx);

    setLastHit(pad.name);
    setHitCount((c) => c + 1);
    flashPad(pad.id);

    // Record the hit if recording
    if (mode === "recording") {
      const offset = Date.now() - loopStartTime.current;
      if (offset < LOOP_LENGTH) {
        recordedHits.current.push({ padId: pad.id, time: offset });
      }
    }
  }, [getAudioContext, flashPad, mode]);

  // Start progress tracker
  const startProgress = useCallback(() => {
    if (progressInterval.current) clearInterval(progressInterval.current);
    const start = Date.now();
    progressInterval.current = setInterval(() => {
      const elapsed = (Date.now() - start) % LOOP_LENGTH;
      setProgress(elapsed / LOOP_LENGTH);
    }, 50);
  }, []);

  const stopProgress = useCallback(() => {
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
      progressInterval.current = null;
    }
    setProgress(0);
  }, []);

  // Play back recorded hits for one loop cycle, then schedule next
  const playLoop = useCallback(() => {
    // Clear any existing playback timers
    playbackTimers.current.forEach(clearTimeout);
    playbackTimers.current = [];

    const padMap = new Map(PADS.map((p) => [p.id, p]));

    for (const hit of recordedHits.current) {
      const timer = setTimeout(() => {
        const pad = padMap.get(hit.padId);
        if (pad) {
          const ctx = getAudioContext();
          pad.play(ctx);
          setLastHit(pad.name);
          flashPad(pad.id);
        }
      }, hit.time);
      playbackTimers.current.push(timer);
    }

    // Schedule next loop
    loopTimeout.current = setTimeout(() => {
      playLoop();
    }, LOOP_LENGTH);
  }, [getAudioContext, flashPad]);

  // Recording
  const startRecording = useCallback(() => {
    recordedHits.current = [];
    loopStartTime.current = Date.now();
    setMode("recording");
    startProgress();

    // Auto-stop after one loop
    loopTimeout.current = setTimeout(() => {
      setMode((m) => {
        if (m === "recording") {
          stopProgress();
          // Auto-play if we recorded hits
          if (recordedHits.current.length > 0) {
            startProgress();
            playLoop();
            return "playing";
          }
          return "idle";
        }
        return m;
      });
    }, LOOP_LENGTH);
  }, [startProgress, stopProgress, playLoop]);

  // Playback
  const startPlayback = useCallback(() => {
    if (recordedHits.current.length === 0) return;
    setMode("playing");
    startProgress();
    playLoop();
  }, [startProgress, playLoop]);

  // Stop everything
  const stopAll = useCallback(() => {
    setMode("idle");
    stopProgress();
    playbackTimers.current.forEach(clearTimeout);
    playbackTimers.current = [];
    if (loopTimeout.current) {
      clearTimeout(loopTimeout.current);
      loopTimeout.current = null;
    }
  }, [stopProgress]);

  // Clear pattern
  const clearPattern = useCallback(() => {
    stopAll();
    recordedHits.current = [];
    setLastHit("—");
  }, [stopAll]);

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

  // Cleanup on unmount
  useEffect(() => {
    const timeouts = timeoutsRef.current;
    return () => {
      timeouts.forEach(clearTimeout);
      timeouts.clear();
      playbackTimers.current.forEach(clearTimeout);
      if (progressInterval.current) clearInterval(progressInterval.current);
      if (loopTimeout.current) clearTimeout(loopTimeout.current);
    };
  }, []);

  return (
    <div className="max-w-md">
      {/* ═══ DEVICE HOUSING ═══ */}
      <div
        className="relative border border-accent/20 bg-[#0a0f0a] p-4 sm:p-5"
        style={{
          boxShadow: "inset 0 1px 0 rgba(133,255,137,0.06), 0 0 30px rgba(0,0,0,0.5)",
        }}
      >
        {/* Corner screws */}
        {[
          "top-2 left-2",
          "top-2 right-2",
          "bottom-2 left-2",
          "bottom-2 right-2",
        ].map((pos) => (
          <div
            key={pos}
            className={`absolute ${pos} w-1.5 h-1.5 rounded-full border border-accent/20 bg-accent/[0.06]`}
          />
        ))}

        {/* ─── TOP PANEL: Brand + Display ─── */}
        <div className="flex items-start justify-between mb-4">
          {/* Brand */}
          <div>
            <div className="font-mono text-accent text-xs tracking-[4px] font-medium">
              VCEEZY
            </div>
            <div className="font-mono text-accent/30 text-[9px] tracking-[2px] mt-0.5">
              DRUM SYSTEM V1.0
            </div>
          </div>

          {/* Status LEDs */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 bg-accent/80 animate-pulse" />
              <span className="font-mono text-[8px] text-accent/40 tracking-wider">PWR</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className={cn(
                "w-1.5 h-1.5 transition-colors duration-75",
                mode === "recording" ? "bg-error animate-pulse" :
                activePads.size > 0 ? "bg-accent" : "bg-accent/20"
              )} />
              <span className={cn(
                "font-mono text-[8px] tracking-wider",
                mode === "recording" ? "text-error/60" : "text-accent/40"
              )}>
                {mode === "recording" ? "REC" : "SIG"}
              </span>
            </div>
          </div>
        </div>

        {/* ─── LCD DISPLAY ─── */}
        <div
          className="border border-accent/15 mb-4 p-3 relative overflow-hidden"
          style={{
            background: "linear-gradient(180deg, #040a04 0%, #071007 100%)",
            boxShadow: "inset 0 2px 8px rgba(0,0,0,0.5)",
          }}
        >
          {/* Scanline overlay on display */}
          <div
            className="absolute inset-0 pointer-events-none opacity-30"
            style={{
              background: "repeating-linear-gradient(0deg, transparent 0px, transparent 2px, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.3) 4px)",
            }}
          />
          <div className="flex items-center justify-between relative">
            <div>
              <div className="font-mono text-[9px] text-accent/40 tracking-wider mb-1">
                {mode === "recording" ? (
                  <span className="text-error/60">● REC</span>
                ) : mode === "playing" ? (
                  <span className="text-accent/60">▶ LOOP</span>
                ) : (
                  "LAST HIT"
                )}
              </div>
              <div
                className={cn(
                  "font-mono text-lg sm:text-xl text-accent tracking-wider transition-all duration-75",
                  activePads.size > 0 && "drop-shadow-[0_0_8px_rgba(133,255,137,0.5)]"
                )}
              >
                {lastHit}
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-[9px] text-accent/40 tracking-wider mb-1">
                HITS
              </div>
              <div className="font-mono text-lg sm:text-xl text-accent/60 tabular-nums">
                {String(hitCount).padStart(4, "0")}
              </div>
            </div>
          </div>

          {/* Level meter — 8 bars that react to hits */}
          <div className="flex items-end gap-px mt-3 h-3">
            {Array.from({ length: 16 }).map((_, i) => {
              const active = activePads.size > 0;
              const height = active
                ? Math.random() * 100
                : 10 + Math.sin(i * 0.8) * 8;
              return (
                <div
                  key={i}
                  className="flex-1 transition-all duration-75"
                  style={{
                    height: `${height}%`,
                    background: active
                      ? height > 80
                        ? "#ff4444"
                        : "#85FF89"
                      : "rgba(133,255,137,0.15)",
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* ─── TRANSPORT CONTROLS ─── */}
        <div className="flex items-center gap-2 mb-4">
          {/* REC */}
          <button
            type="button"
            onClick={() => mode === "recording" ? stopAll() : startRecording()}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 border font-mono text-[10px] tracking-wider cursor-pointer transition-all duration-75",
              mode === "recording"
                ? "border-error/60 text-error bg-error/10"
                : "border-accent/20 text-accent/50 hover:border-accent/40 hover:text-accent/80"
            )}
          >
            <div className={cn(
              "w-2 h-2 rounded-full",
              mode === "recording" ? "bg-error animate-pulse" : "bg-error/40"
            )} />
            REC
          </button>

          {/* PLAY */}
          <button
            type="button"
            onClick={() => mode === "playing" ? stopAll() : startPlayback()}
            disabled={recordedHits.current.length === 0 && mode !== "playing"}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 border font-mono text-[10px] tracking-wider cursor-pointer transition-all duration-75",
              mode === "playing"
                ? "border-accent/60 text-accent bg-accent/10"
                : "border-accent/20 text-accent/50 hover:border-accent/40 hover:text-accent/80",
              recordedHits.current.length === 0 && mode !== "playing" && "opacity-30 cursor-not-allowed"
            )}
          >
            {mode === "playing" ? "■" : "▶"}
            <span>{mode === "playing" ? "STOP" : "PLAY"}</span>
          </button>

          {/* CLEAR */}
          <button
            type="button"
            onClick={clearPattern}
            className="px-3 py-1.5 border border-accent/20 text-accent/50 hover:border-accent/40 hover:text-accent/80 font-mono text-[10px] tracking-wider cursor-pointer transition-all duration-75"
          >
            CLR
          </button>

          {/* Loop progress bar */}
          <div className="flex-1 ml-2">
            <div className="h-1.5 bg-accent/[0.06] border border-accent/10 relative overflow-hidden">
              <div
                className={cn(
                  "absolute inset-y-0 left-0 transition-none",
                  mode === "recording" ? "bg-error/60" : "bg-accent/40"
                )}
                style={{ width: `${progress * 100}%` }}
              />
              {/* Beat markers — 4 bars */}
              {[0.25, 0.5, 0.75].map((pos) => (
                <div
                  key={pos}
                  className="absolute inset-y-0 w-px bg-accent/15"
                  style={{ left: `${pos * 100}%` }}
                />
              ))}
            </div>
            <div className="flex justify-between mt-0.5">
              <span className="font-mono text-[7px] text-accent/25">1</span>
              <span className="font-mono text-[7px] text-accent/25">2</span>
              <span className="font-mono text-[7px] text-accent/25">3</span>
              <span className="font-mono text-[7px] text-accent/25">4</span>
            </div>
          </div>
        </div>

        {/* ─── PAD GRID ─── */}
        <div className="grid grid-cols-4 gap-2 select-none">
          {PADS.map((pad) => {
            const isActive = activePads.has(pad.id);
            return (
              <button
                key={pad.id}
                type="button"
                onMouseDown={() => triggerPad(pad)}
                onTouchStart={(e) => { e.preventDefault(); triggerPad(pad); }}
                className={cn(
                  "relative aspect-square flex flex-col items-center justify-center",
                  "cursor-pointer touch-manipulation",
                  "transition-all duration-75",
                  "active:translate-y-[1px]",
                )}
                style={{
                  background: isActive
                    ? "linear-gradient(180deg, rgba(133,255,137,0.25) 0%, rgba(133,255,137,0.08) 100%)"
                    : "linear-gradient(180deg, #111611 0%, #0a0e0a 100%)",
                  border: `1px solid ${isActive ? "rgba(133,255,137,0.5)" : "rgba(133,255,137,0.1)"}`,
                  boxShadow: isActive
                    ? "0 0 15px rgba(133,255,137,0.2), inset 0 1px 0 rgba(133,255,137,0.15)"
                    : "inset 0 1px 0 rgba(255,255,255,0.03), inset 0 -2px 0 rgba(0,0,0,0.3)",
                }}
              >
                {/* LED indicator */}
                <div
                  className={cn(
                    "absolute top-1.5 right-1.5 w-1 h-1 transition-all duration-75",
                    isActive
                      ? "bg-accent shadow-[0_0_4px_rgba(133,255,137,0.8)]"
                      : "bg-accent/15"
                  )}
                />

                <span className={cn(
                  "font-mono text-[9px] sm:text-[10px] leading-tight transition-colors duration-75 text-center",
                  isActive ? "text-accent" : "text-accent/60"
                )}>
                  {pad.name}
                </span>
                <span className={cn(
                  "font-mono text-[8px] mt-1 uppercase transition-colors duration-75",
                  isActive ? "text-accent/60" : "text-accent/25"
                )}>
                  {pad.key}
                </span>
              </button>
            );
          })}
        </div>

        {/* ─── BOTTOM BAR ─── */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-accent/10">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[8px] text-accent/30 tracking-wider">
              SYNTH ENGINE
            </span>
            <div className="w-px h-2.5 bg-accent/10" />
            <span className="font-mono text-[8px] text-accent/30 tracking-wider">
              WEB AUDIO
            </span>
          </div>
          <span className="font-mono text-[8px] text-accent/20 tracking-wider">
            16 PADS
          </span>
        </div>
      </div>

      {/* Help text outside device */}
      <p className="font-mono text-[10px] text-text-muted mt-3 text-center">
        tap pads or use keyboard — 1234 / QWER / ASDF / ZXCV
      </p>
    </div>
  );
}
