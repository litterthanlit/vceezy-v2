"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

// ─── NOTES (2 octaves) ───
const NOTES = [
  { note: "C3",  freq: 130.81, type: "white" as const, key: "z" },
  { note: "C#3", freq: 138.59, type: "black" as const, key: "s" },
  { note: "D3",  freq: 146.83, type: "white" as const, key: "x" },
  { note: "D#3", freq: 155.56, type: "black" as const, key: "d" },
  { note: "E3",  freq: 164.81, type: "white" as const, key: "c" },
  { note: "F3",  freq: 174.61, type: "white" as const, key: "v" },
  { note: "F#3", freq: 185.00, type: "black" as const, key: "g" },
  { note: "G3",  freq: 196.00, type: "white" as const, key: "b" },
  { note: "G#3", freq: 207.65, type: "black" as const, key: "h" },
  { note: "A3",  freq: 220.00, type: "white" as const, key: "n" },
  { note: "A#3", freq: 233.08, type: "black" as const, key: "j" },
  { note: "B3",  freq: 246.94, type: "white" as const, key: "m" },
  { note: "C4",  freq: 261.63, type: "white" as const, key: "q" },
  { note: "C#4", freq: 277.18, type: "black" as const, key: "2" },
  { note: "D4",  freq: 293.66, type: "white" as const, key: "w" },
  { note: "D#4", freq: 311.13, type: "black" as const, key: "3" },
  { note: "E4",  freq: 329.63, type: "white" as const, key: "e" },
  { note: "F4",  freq: 349.23, type: "white" as const, key: "r" },
  { note: "F#4", freq: 369.99, type: "black" as const, key: "5" },
  { note: "G4",  freq: 392.00, type: "white" as const, key: "t" },
  { note: "G#4", freq: 415.30, type: "black" as const, key: "6" },
  { note: "A4",  freq: 440.00, type: "white" as const, key: "y" },
  { note: "A#4", freq: 466.16, type: "black" as const, key: "7" },
  { note: "B4",  freq: 493.88, type: "white" as const, key: "u" },
  { note: "C5",  freq: 523.25, type: "white" as const, key: "i" },
];

type Note = typeof NOTES[number];
const WHITE_NOTES = NOTES.filter((n) => n.type === "white");
const BLACK_NOTES = NOTES.filter((n) => n.type === "black");

// Black key positions relative to white key indices
function getBlackKeyPositions(): number[] {
  const positions: number[] = [];
  let whiteIndex = 0;
  for (let i = 0; i < NOTES.length; i++) {
    if (NOTES[i].type === "white") {
      whiteIndex++;
    } else {
      positions.push(whiteIndex - 1);
    }
  }
  return positions;
}
const BLACK_KEY_POSITIONS = getBlackKeyPositions();

const SYNTH_TYPES = [
  { id: "sine", label: "SIN" },
  { id: "square", label: "SQR" },
  { id: "triangle", label: "TRI" },
  { id: "sawtooth", label: "SAW" },
] as const;

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function DesktopInstrument({ isOpen, onClose }: Props) {
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const [synthType, setSynthType] = useState<OscillatorType>("sawtooth");
  const [volume, setVolume] = useState(0.6);
  const [attack, setAttack] = useState(0.01);
  const [release, setRelease] = useState(0.15);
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
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + attack);
    osc.connect(gain);
    gain.connect(masterGainRef.current || ctx.destination);
    osc.start();

    activeOscillators.current.set(note.note, { osc, gain });
    setActiveNotes((prev) => new Set(prev).add(note.note));
  }, [getAudioContext, synthType, attack]);

  const stopNote = useCallback((note: Note) => {
    const entry = activeOscillators.current.get(note.note);
    if (!entry) return;

    entry.gain.gain.setTargetAtTime(0, entry.gain.context.currentTime, release * 0.3);
    const r = release;
    setTimeout(() => {
      try { entry.osc.stop(); } catch { /* already stopped */ }
      entry.osc.disconnect();
      entry.gain.disconnect();
      activeOscillators.current.delete(note.note);
    }, r * 1000 + 50);

    setActiveNotes((prev) => {
      const next = new Set(prev);
      next.delete(note.note);
      return next;
    });
  }, [release]);

  useEffect(() => {
    if (!isOpen) return;
    const keyMap = new Map(NOTES.map((n) => [n.key, n]));
    const held = new Set<string>();

    const down = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey) return;
      const note = keyMap.get(e.key.toLowerCase());
      if (note && !held.has(e.key.toLowerCase())) {
        e.preventDefault();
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
  }, [isOpen, playNote, stopNote]);

  useEffect(() => {
    const oscillators = activeOscillators.current;
    return () => {
      oscillators.forEach(({ osc, gain }) => {
        try { osc.stop(); } catch { /* */ }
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

  // Knob component
  const Knob = ({ label, value, onChange, min = 0, max = 1, step = 0.01 }: {
    label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number;
  }) => {
    const rotation = ((value - min) / (max - min)) * 270 - 135;
    return (
      <div className="flex flex-col items-center gap-1">
        <div
          className="w-8 h-8 rounded-full relative cursor-pointer"
          style={{
            background: "linear-gradient(145deg, #2a2a2e, #1a1a1e)",
            boxShadow: "0 2px 4px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
          }}
          onMouseDown={(e) => {
            const startY = e.clientY;
            const startVal = value;
            const onMove = (me: MouseEvent) => {
              const delta = (startY - me.clientY) * step * 3;
              onChange(Math.min(max, Math.max(min, startVal + delta)));
            };
            const onUp = () => {
              window.removeEventListener("mousemove", onMove);
              window.removeEventListener("mouseup", onUp);
            };
            window.addEventListener("mousemove", onMove);
            window.addEventListener("mouseup", onUp);
          }}
        >
          {/* Indicator line */}
          <div
            className="absolute top-1 left-1/2 w-0.5 h-3 bg-[#85FF89] rounded-full origin-bottom"
            style={{
              transform: `translateX(-50%) rotate(${rotation}deg)`,
              transformOrigin: "50% 250%",
            }}
          />
        </div>
        <span className="text-[8px] uppercase tracking-wider text-[#666] font-medium">{label}</span>
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed z-[9995] select-none"
          style={{ bottom: 60, left: "50%", x: "-50%" }}
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          drag
          dragMomentum={false}
        >
          {/* ═══ PLUGIN HOUSING ═══ */}
          <div
            className="rounded-lg overflow-hidden"
            style={{
              background: "linear-gradient(180deg, #2a2a2e 0%, #1e1e22 100%)",
              boxShadow: "0 20px 60px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.06), inset 0 1px 0 rgba(255,255,255,0.08)",
              width: "680px",
            }}
          >
            {/* ─── HEADER BAR ─── */}
            <div
              className="flex items-center justify-between px-3 py-2 cursor-grab active:cursor-grabbing"
              style={{
                background: "linear-gradient(180deg, #3a3a3e 0%, #2e2e32 100%)",
                borderBottom: "1px solid rgba(0,0,0,0.3)",
              }}
            >
              <div className="flex items-center gap-2">
                {/* Close button */}
                <button
                  onClick={onClose}
                  className="w-3 h-3 rounded-full bg-[#FF5F57] hover:brightness-110 transition-all"
                  style={{ boxShadow: "inset 0 -1px 0 rgba(0,0,0,0.2)" }}
                />
                <div className="w-3 h-3 rounded-full bg-[#FEBC2E] opacity-40" />
                <div className="w-3 h-3 rounded-full bg-[#28C840] opacity-40" />
              </div>

              <div className="text-[10px] text-[#888] font-medium tracking-wider uppercase">
                VCEEZY Keys v2.0
              </div>

              <div className="w-16" />
            </div>

            {/* ─── CONTROL PANEL ─── */}
            <div className="flex items-center gap-6 px-4 py-3" style={{ borderBottom: "1px solid rgba(0,0,0,0.2)" }}>
              {/* Waveform selector */}
              <div className="flex items-center gap-0.5">
                {SYNTH_TYPES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSynthType(s.id as OscillatorType)}
                    className="transition-all px-2 py-1 text-[9px] font-bold tracking-widest"
                    style={{
                      color: synthType === s.id ? "#85FF89" : "#555",
                      background: synthType === s.id ? "rgba(133,255,137,0.08)" : "transparent",
                      border: `1px solid ${synthType === s.id ? "rgba(133,255,137,0.2)" : "rgba(255,255,255,0.04)"}`,
                      borderRadius: "3px",
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="w-px h-6 bg-white/[0.06]" />

              {/* Knobs */}
              <div className="flex items-center gap-4">
                <Knob label="VOL" value={volume} onChange={setVolume} />
                <Knob label="ATK" value={attack} onChange={setAttack} min={0.001} max={0.5} step={0.005} />
                <Knob label="REL" value={release} onChange={setRelease} min={0.01} max={1} step={0.01} />
              </div>

              <div className="w-px h-6 bg-white/[0.06]" />

              {/* LCD Display */}
              <div
                className="flex-1 px-3 py-1.5 rounded"
                style={{
                  background: "linear-gradient(180deg, #0a0f0a 0%, #0d120d 100%)",
                  border: "1px solid rgba(133,255,137,0.1)",
                  boxShadow: "inset 0 1px 4px rgba(0,0,0,0.5)",
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[9px] text-[#85FF89]/40 font-mono tracking-wider">NOTE</span>
                  <span className="text-[9px] text-[#85FF89]/40 font-mono tracking-wider">FREQ</span>
                </div>
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono text-sm text-[#85FF89] tracking-wider transition-all"
                    style={{
                      textShadow: activeNotes.size > 0 ? "0 0 8px rgba(133,255,137,0.5)" : "none",
                    }}
                  >
                    {activeNotes.size > 0 ? Array.from(activeNotes).slice(-1)[0] : "—"}
                  </span>
                  <span className="font-mono text-xs text-[#85FF89]/50 tabular-nums">
                    {activeNotes.size > 0
                      ? `${NOTES.find((n) => n.note === Array.from(activeNotes).slice(-1)[0])?.freq.toFixed(1) || "—"} Hz`
                      : "— Hz"}
                  </span>
                </div>
              </div>
            </div>

            {/* ─── KEYBOARD ─── */}
            <div className="relative" style={{ height: "140px" }}>
              {/* White keys */}
              {WHITE_NOTES.map((note, i) => {
                const active = activeNotes.has(note.note);
                const isC = note.note.startsWith("C") && !note.note.includes("#");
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
                    transition={{ type: "spring", stiffness: 800, damping: 30 }}
                    className="absolute top-0 cursor-pointer"
                    style={{
                      left: `${i * whiteKeyWidth}%`,
                      width: `${whiteKeyWidth}%`,
                      height: "100%",
                      background: active
                        ? "linear-gradient(180deg, #D8D8D8 0%, #C8C8C8 100%)"
                        : "linear-gradient(180deg, #F0F0F0 0%, #E4E4E4 60%, #D8D8D8 100%)",
                      borderRight: "1px solid rgba(0,0,0,0.12)",
                      borderBottom: active ? "1px solid rgba(0,0,0,0.15)" : "3px solid rgba(0,0,0,0.1)",
                      boxShadow: active
                        ? "inset 0 2px 3px rgba(0,0,0,0.08)"
                        : "inset 0 -1px 0 rgba(255,255,255,0.8), 0 1px 0 rgba(0,0,0,0.05)",
                    }}
                  >
                    {isC && (
                      <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[8px] font-mono text-black/20 font-medium">
                        {note.note}
                      </span>
                    )}
                  </motion.button>
                );
              })}

              {/* Black keys */}
              {BLACK_NOTES.map((note, i) => {
                const pos = BLACK_KEY_POSITIONS[i];
                const leftPercent = (pos + 1) * whiteKeyWidth - whiteKeyWidth * 0.28;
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
                    transition={{ type: "spring", stiffness: 800, damping: 30 }}
                    className="absolute top-0 z-10 cursor-pointer"
                    style={{
                      left: `${leftPercent}%`,
                      width: `${whiteKeyWidth * 0.56}%`,
                      height: "60%",
                      background: active
                        ? "linear-gradient(180deg, #1a1a1a 0%, #111 100%)"
                        : "linear-gradient(180deg, #2a2a2a 0%, #1a1a1a 40%, #111 100%)",
                      borderRadius: "0 0 3px 3px",
                      boxShadow: active
                        ? "0 1px 1px rgba(0,0,0,0.3), inset 0 -1px 0 rgba(255,255,255,0.02)"
                        : "0 3px 5px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.3), inset 0 -1px 0 rgba(255,255,255,0.03)",
                    }}
                  />
                );
              })}
            </div>

            {/* ─── BOTTOM STRIP ─── */}
            <div
              className="flex items-center justify-between px-4 py-1.5"
              style={{ background: "rgba(0,0,0,0.15)", borderTop: "1px solid rgba(255,255,255,0.03)" }}
            >
              <span className="text-[8px] text-[#555] font-mono tracking-widest uppercase">C3 — C5 · 2 Oct</span>
              <span className="text-[8px] text-[#555] font-mono tracking-widest uppercase">Web Audio Synth</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
