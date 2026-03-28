"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";

// ─── NOTES ───
const NOTES = [
  { note: "C4",  freq: 261.63, type: "white" as const, key: "a" },
  { note: "C#4", freq: 277.18, type: "black" as const, key: "w" },
  { note: "D4",  freq: 293.66, type: "white" as const, key: "s" },
  { note: "D#4", freq: 311.13, type: "black" as const, key: "e" },
  { note: "E4",  freq: 329.63, type: "white" as const, key: "d" },
  { note: "F4",  freq: 349.23, type: "white" as const, key: "f" },
  { note: "F#4", freq: 369.99, type: "black" as const, key: "t" },
  { note: "G4",  freq: 392.00, type: "white" as const, key: "g" },
  { note: "G#4", freq: 415.30, type: "black" as const, key: "y" },
  { note: "A4",  freq: 440.00, type: "white" as const, key: "h" },
  { note: "A#4", freq: 466.16, type: "black" as const, key: "u" },
  { note: "B4",  freq: 493.88, type: "white" as const, key: "j" },
  { note: "C5",  freq: 523.25, type: "white" as const, key: "k" },
];

type Note = typeof NOTES[number];
const WHITE_NOTES = NOTES.filter((n) => n.type === "white");
const BLACK_NOTES = NOTES.filter((n) => n.type === "black");
const BLACK_KEY_POSITIONS = [0, 1, 3, 4, 5];

// ─── SYNTH TYPES ───
const SYNTH_TYPES = [
  { id: "sine", label: "Sine", icon: "~" },
  { id: "square", label: "Square", icon: "⊓" },
  { id: "triangle", label: "Triangle", icon: "△" },
  { id: "sawtooth", label: "Saw", icon: "⩘" },
] as const;

export default function DesktopInstrument() {
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const [synthType, setSynthType] = useState<OscillatorType>("sine");
  const [volume, setVolume] = useState(0.5);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeOscillators = useRef<Map<string, { osc: OscillatorNode; gain: GainNode }>>(new Map());
  const masterGainRef = useRef<GainNode | null>(null);

  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
      masterGainRef.current = audioCtxRef.current.createGain();
      masterGainRef.current.gain.value = volume;
      masterGainRef.current.connect(audioCtxRef.current.destination);
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, [volume]);

  // Update master volume
  useEffect(() => {
    if (masterGainRef.current) {
      masterGainRef.current.gain.setTargetAtTime(volume, masterGainRef.current.context.currentTime, 0.01);
    }
  }, [volume]);

  const playNote = useCallback((note: Note) => {
    const ctx = getAudioContext();
    if (activeOscillators.current.has(note.note)) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = synthType;
    osc.frequency.setValueAtTime(note.freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    osc.connect(gain);
    gain.connect(masterGainRef.current || ctx.destination);
    osc.start();

    activeOscillators.current.set(note.note, { osc, gain });
    setActiveNotes((prev) => new Set(prev).add(note.note));
  }, [getAudioContext, synthType]);

  const stopNote = useCallback((note: Note) => {
    const entry = activeOscillators.current.get(note.note);
    if (!entry) return;

    entry.gain.gain.setTargetAtTime(0, entry.gain.context.currentTime, 0.03);
    setTimeout(() => {
      entry.osc.stop();
      entry.osc.disconnect();
      entry.gain.disconnect();
      activeOscillators.current.delete(note.note);
    }, 150);

    setActiveNotes((prev) => {
      const next = new Set(prev);
      next.delete(note.note);
      return next;
    });
  }, []);

  // Keyboard listeners
  useEffect(() => {
    const keyMap = new Map(NOTES.map((n) => [n.key, n]));
    const held = new Set<string>();

    const down = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const note = keyMap.get(e.key.toLowerCase());
      if (note && !held.has(e.key.toLowerCase())) {
        held.add(e.key.toLowerCase());
        playNote(note);
      }
    };

    const up = (e: KeyboardEvent) => {
      const note = keyMap.get(e.key.toLowerCase());
      if (note) {
        held.delete(e.key.toLowerCase());
        stopNote(note);
      }
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [playNote, stopNote]);

  // Cleanup
  useEffect(() => {
    const oscillators = activeOscillators.current;
    return () => {
      oscillators.forEach(({ osc, gain }) => {
        osc.stop();
        osc.disconnect();
        gain.disconnect();
      });
      oscillators.clear();
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    };
  }, []);

  const whiteKeyWidth = 100 / WHITE_NOTES.length;

  return (
    <div>
      {/* ─── TOOLBAR ─── */}
      <div
        className="flex items-center gap-4 px-4 py-2.5 mb-6 rounded-xl"
        style={{
          background: "rgba(255,255,255,0.6)",
          backdropFilter: "blur(12px)",
          border: "1px solid rgba(0,0,0,0.06)",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        {/* Synth type selector */}
        <div className="flex items-center gap-1">
          {SYNTH_TYPES.map((s) => (
            <button
              key={s.id}
              onClick={() => setSynthType(s.id as OscillatorType)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                synthType === s.id
                  ? "bg-[--color-accent] text-white shadow-sm"
                  : "text-[--color-text-secondary] hover:bg-black/[0.04]"
              }`}
            >
              <span className="mr-1 opacity-60">{s.icon}</span>
              {s.label}
            </button>
          ))}
        </div>

        <div className="w-px h-5 bg-black/[0.06]" />

        {/* Volume */}
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-[--color-text-muted]">
            <path d="M2 5.5h2l3-2.5v8l-3-2.5H2a.5.5 0 01-.5-.5V6a.5.5 0 01.5-.5z" fill="currentColor" />
            <path d="M9 4.5c.8.8 1.2 1.5 1.2 2.5S9.8 8.7 9 9.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
          </svg>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-20 h-1 appearance-none bg-black/[0.08] rounded-full cursor-pointer accent-[--color-accent]"
          />
        </div>

        {/* Current note indicator */}
        <div className="ml-auto text-xs text-[--color-text-muted] font-medium">
          {activeNotes.size > 0 ? Array.from(activeNotes).join(" ") : "VCEEZY Keys"}
        </div>
      </div>

      {/* ─── PIANO KEYBOARD ─── */}
      <div
        className="relative select-none rounded-xl overflow-hidden"
        style={{
          height: "180px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.8)",
        }}
      >
        {/* White keys */}
        {WHITE_NOTES.map((note, i) => {
          const active = activeNotes.has(note.note);
          return (
            <motion.button
              key={note.note}
              onMouseDown={() => playNote(note)}
              onMouseUp={() => stopNote(note)}
              onMouseLeave={() => stopNote(note)}
              onTouchStart={(e) => { e.preventDefault(); playNote(note); }}
              onTouchEnd={() => stopNote(note)}
              aria-label={`Play ${note.note}`}
              animate={active ? { y: 2 } : { y: 0 }}
              transition={{ type: "spring", stiffness: 600, damping: 30 }}
              className="absolute top-0 cursor-pointer"
              style={{
                left: `${i * whiteKeyWidth}%`,
                width: `${whiteKeyWidth}%`,
                height: "100%",
                background: active
                  ? "linear-gradient(180deg, #ECECEC 0%, #E0E0E0 100%)"
                  : "linear-gradient(180deg, #FFFFFF 0%, #F5F5F5 60%, #ECECEC 100%)",
                borderRight: i < WHITE_NOTES.length - 1 ? "1px solid rgba(0,0,0,0.08)" : "none",
                borderBottom: "3px solid rgba(0,0,0,0.08)",
                boxShadow: active
                  ? "inset 0 2px 4px rgba(0,0,0,0.06)"
                  : "inset 0 -1px 0 rgba(0,0,0,0.02)",
              }}
            >
              <span
                className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[10px] font-medium uppercase"
                style={{ color: active ? "var(--color-accent)" : "rgba(0,0,0,0.2)" }}
              >
                {note.key}
              </span>
            </motion.button>
          );
        })}

        {/* Black keys */}
        {BLACK_NOTES.map((note, i) => {
          const pos = BLACK_KEY_POSITIONS[i];
          const leftPercent = (pos + 1) * whiteKeyWidth - whiteKeyWidth * 0.3;
          const active = activeNotes.has(note.note);
          return (
            <motion.button
              key={note.note}
              onMouseDown={() => playNote(note)}
              onMouseUp={() => stopNote(note)}
              onMouseLeave={() => stopNote(note)}
              onTouchStart={(e) => { e.preventDefault(); playNote(note); }}
              onTouchEnd={() => stopNote(note)}
              aria-label={`Play ${note.note}`}
              animate={active ? { y: 1 } : { y: 0 }}
              transition={{ type: "spring", stiffness: 600, damping: 30 }}
              className="absolute top-0 z-10 cursor-pointer"
              style={{
                left: `${leftPercent}%`,
                width: `${whiteKeyWidth * 0.6}%`,
                height: "62%",
                background: active
                  ? "linear-gradient(180deg, #2A2A2A 0%, #1A1A1A 100%)"
                  : "linear-gradient(180deg, #333333 0%, #1A1A1A 60%, #111111 100%)",
                borderRadius: "0 0 4px 4px",
                boxShadow: active
                  ? "0 1px 2px rgba(0,0,0,0.3)"
                  : "0 3px 6px rgba(0,0,0,0.25), 0 1px 2px rgba(0,0,0,0.3)",
              }}
            >
              <span
                className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[8px] font-medium uppercase"
                style={{ color: active ? "#85FF89" : "rgba(255,255,255,0.25)" }}
              >
                {note.key}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* ─── HELP ─── */}
      <p className="text-[11px] text-[--color-text-muted] mt-4 text-center">
        Press <span className="font-medium">A-K</span> for white keys, <span className="font-medium">W E T Y U</span> for sharps
      </p>
    </div>
  );
}
