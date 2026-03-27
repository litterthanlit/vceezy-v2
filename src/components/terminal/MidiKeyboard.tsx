"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { cn } from "@/lib/cn";

const NOTES = [
  { note: "C4",  freq: 261.63, type: "white", key: "a" },
  { note: "C#4", freq: 277.18, type: "black", key: "w" },
  { note: "D4",  freq: 293.66, type: "white", key: "s" },
  { note: "D#4", freq: 311.13, type: "black", key: "e" },
  { note: "E4",  freq: 329.63, type: "white", key: "d" },
  { note: "F4",  freq: 349.23, type: "white", key: "f" },
  { note: "F#4", freq: 369.99, type: "black", key: "t" },
  { note: "G4",  freq: 392.00, type: "white", key: "g" },
  { note: "G#4", freq: 415.30, type: "black", key: "y" },
  { note: "A4",  freq: 440.00, type: "white", key: "h" },
  { note: "A#4", freq: 466.16, type: "black", key: "u" },
  { note: "B4",  freq: 493.88, type: "white", key: "j" },
  { note: "C5",  freq: 523.25, type: "white", key: "k" },
] as const;

type Note = typeof NOTES[number];

const WHITE_NOTES = NOTES.filter((n): n is Note & { type: "white" } => n.type === "white");
const BLACK_NOTES = NOTES.filter((n): n is Note & { type: "black" } => n.type === "black");

// Black key positions: index of the white key to the LEFT
const BLACK_KEY_POSITIONS = [0, 1, 3, 4, 5];

export default function MidiKeyboard() {
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeOscillators = useRef<Map<string, { osc: OscillatorNode; gain: GainNode }>>(new Map());

  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const playNote = useCallback((note: Note) => {
    const ctx = getAudioContext();
    if (activeOscillators.current.has(note.note)) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(note.freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    activeOscillators.current.set(note.note, { osc, gain });
    setActiveNotes((prev) => new Set(prev).add(note.note));
  }, [getAudioContext]);

  const stopNote = useCallback((note: Note) => {
    const entry = activeOscillators.current.get(note.note);
    if (!entry) return;

    const ctx = getAudioContext();
    entry.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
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
  }, [getAudioContext]);

  // Keyboard event listeners
  useEffect(() => {
    const keyMap = new Map<string, Note>(NOTES.map((n) => [n.key, n]));
    const heldKeys = new Set<string>();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const note = keyMap.get(e.key.toLowerCase());
      if (note && !heldKeys.has(e.key.toLowerCase())) {
        heldKeys.add(e.key.toLowerCase());
        playNote(note);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const note = keyMap.get(e.key.toLowerCase());
      if (note) {
        heldKeys.delete(e.key.toLowerCase());
        stopNote(note);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [playNote, stopNote]);

  // Cleanup on unmount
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
      {/* Branding */}
      <div className="font-display text-xs text-accent tracking-[3px] mb-4">
        VCEEZY MIDI
      </div>

      {/* Keyboard */}
      <div className="relative max-w-lg select-none" style={{ height: "160px" }}>
        {/* White keys */}
        {WHITE_NOTES.map((note, i) => (
          <button
            key={note.note}
            type="button"
            onMouseDown={() => playNote(note)}
            onMouseUp={() => stopNote(note)}
            onMouseLeave={() => stopNote(note)}
            aria-label={`Play ${note.note}`}
            className={cn(
              "absolute top-0 border border-border cursor-pointer transition-colors duration-75",
              activeNotes.has(note.note)
                ? "bg-accent"
                : "bg-surface hover:bg-accent/10"
            )}
            style={{
              left: `${i * whiteKeyWidth}%`,
              width: `${whiteKeyWidth}%`,
              height: "100%",
            }}
          >
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 font-mono text-[10px] text-text-muted uppercase">
              {note.key}
            </span>
          </button>
        ))}

        {/* Black keys */}
        {BLACK_NOTES.map((note, i) => {
          const pos = BLACK_KEY_POSITIONS[i];
          const leftPercent = (pos + 1) * whiteKeyWidth - whiteKeyWidth * 0.3;
          return (
            <button
              key={note.note}
              type="button"
              onMouseDown={() => playNote(note)}
              onMouseUp={() => stopNote(note)}
              onMouseLeave={() => stopNote(note)}
              aria-label={`Play ${note.note}`}
              className={cn(
                "absolute top-0 border border-bg cursor-pointer transition-colors duration-75 z-10",
                activeNotes.has(note.note)
                  ? "bg-surface"
                  : "bg-accent hover:bg-accent/80"
              )}
              style={{
                left: `${leftPercent}%`,
                width: `${whiteKeyWidth * 0.6}%`,
                height: "60%",
              }}
            >
              <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 font-mono text-[9px] text-bg uppercase">
                {note.key}
              </span>
            </button>
          );
        })}
      </div>

      {/* Help text */}
      <p className="font-mono text-xs text-text-muted mt-4">
        use keyboard keys A-K to play
      </p>
    </div>
  );
}
