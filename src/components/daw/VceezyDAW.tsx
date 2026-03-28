"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { cn } from "@/lib/cn";

// ═══════════════════════════════════════════════
// AUDIO ENGINE — all sounds route to `out` node
// ═══════════════════════════════════════════════

function kick(ctx: AudioContext, out: AudioNode) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(150, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.15);
  gain.gain.setValueAtTime(0.8, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
  osc.connect(gain).connect(out);
  osc.start();
  osc.stop(ctx.currentTime + 0.3);
}

function snare(ctx: AudioContext, out: AudioNode) {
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
  noise.connect(filter).connect(noiseGain).connect(out);
  noise.start();
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(180, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.08);
  oscGain.gain.setValueAtTime(0.6, ctx.currentTime);
  oscGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
  osc.connect(oscGain).connect(out);
  osc.start();
  osc.stop(ctx.currentTime + 0.1);
}

function hihat(ctx: AudioContext, out: AudioNode, open = false) {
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
  noise.connect(filter).connect(gain).connect(out);
  noise.start();
}

function clap(ctx: AudioContext, out: AudioNode) {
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
    noise.connect(filter).connect(gain).connect(out);
    noise.start(ctx.currentTime + offset);
  }
}

function tom(ctx: AudioContext, out: AudioNode, freq: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.4, ctx.currentTime + 0.2);
  gain.gain.setValueAtTime(0.6, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
  osc.connect(gain).connect(out);
  osc.start();
  osc.stop(ctx.currentTime + 0.25);
}

function rim(ctx: AudioContext, out: AudioNode) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(800, ctx.currentTime);
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
  osc.connect(gain).connect(out);
  osc.start();
  osc.stop(ctx.currentTime + 0.03);
}

function cowbell(ctx: AudioContext, out: AudioNode) {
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
  gain.connect(out);
  osc1.start();
  osc2.start();
  osc1.stop(ctx.currentTime + 0.15);
  osc2.stop(ctx.currentTime + 0.15);
}

function perc(ctx: AudioContext, out: AudioNode, freq: number, decay: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.5, ctx.currentTime + decay);
  gain.gain.setValueAtTime(0.4, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + decay);
  osc.connect(gain).connect(out);
  osc.start();
  osc.stop(ctx.currentTime + decay);
}

// ═══════════════════════════════════════════════
// SEQUENCER ROWS
// ═══════════════════════════════════════════════

interface SeqRow {
  id: string;
  name: string;
  shortName: string;
  play: (ctx: AudioContext, out: AudioNode) => void;
}

const SEQ_ROWS: SeqRow[] = [
  { id: "kick", name: "KICK", shortName: "KCK", play: kick },
  { id: "snare", name: "SNARE", shortName: "SNR", play: snare },
  { id: "hihat", name: "HI-HAT", shortName: "HH", play: (ctx, out) => hihat(ctx, out, false) },
  { id: "open-hh", name: "OPEN HH", shortName: "OH", play: (ctx, out) => hihat(ctx, out, true) },
  { id: "clap", name: "CLAP", shortName: "CLP", play: clap },
  { id: "rim", name: "RIM", shortName: "RIM", play: rim },
  { id: "tom", name: "TOM", shortName: "TOM", play: (ctx, out) => tom(ctx, out, 200) },
  { id: "cowbell", name: "COWBELL", shortName: "COW", play: cowbell },
];

// ═══════════════════════════════════════════════
// PRESET PATTERNS
// ═══════════════════════════════════════════════

const PRESETS: { name: string; shortName: string; bpm: number; grid: boolean[][] }[] = [
  {
    name: "Boom Bap", shortName: "BOOM", bpm: 90,
    grid: [
      [true,false,false,false, false,false,false,false, true,false,true,false, false,false,false,false], // kick
      [false,false,false,false, true,false,false,false, false,false,false,false, true,false,false,false], // snare
      [true,false,true,false, true,false,true,false, true,false,true,false, true,false,true,false], // hh
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false], // oh
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false], // clap
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false], // rim
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false], // tom
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false], // cow
    ],
  },
  {
    name: "Four on the Floor", shortName: "4x4", bpm: 128,
    grid: [
      [true,false,false,false, true,false,false,false, true,false,false,false, true,false,false,false], // kick
      [false,false,false,false, true,false,false,false, false,false,false,false, true,false,false,false], // snare
      [false,false,true,false, false,false,true,false, false,false,true,false, false,false,true,false], // hh
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,true,false], // oh
      [false,false,false,false, true,false,false,false, false,false,false,false, true,false,false,false], // clap
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false],
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false],
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false],
    ],
  },
  {
    name: "Trap", shortName: "TRAP", bpm: 140,
    grid: [
      [true,false,false,false, false,false,false,true, false,false,true,false, false,false,false,false], // kick
      [false,false,false,false, true,false,false,false, false,false,false,false, true,false,false,false], // snare
      [true,true,true,true, true,true,true,true, true,true,true,true, true,true,true,true], // hh
      [false,false,false,false, false,false,false,false, false,false,false,false, false,true,false,false], // oh
      [false,false,false,false, true,false,false,false, false,false,false,false, true,false,false,false], // clap
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false],
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false],
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false],
    ],
  },
  {
    name: "Reggaeton", shortName: "REGG", bpm: 95,
    grid: [
      [true,false,false,true, false,false,false,false, true,false,false,true, false,false,false,false], // kick
      [false,false,false,false, true,false,false,false, false,false,false,false, true,false,false,false], // snare
      [true,false,true,false, true,false,true,false, true,false,true,false, true,false,true,false], // hh
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false],
      [false,false,false,false, true,false,false,false, false,false,false,false, true,false,false,false], // clap
      [false,false,true,false, false,false,true,false, false,false,true,false, false,false,true,false], // rim
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false],
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false],
    ],
  },
  {
    name: "Dembow", shortName: "DEMB", bpm: 118,
    grid: [
      [true,false,false,false, false,false,true,false, false,false,false,false, true,false,false,false], // kick
      [false,false,false,true, false,false,false,false, false,false,true,false, false,false,false,false], // snare
      [true,false,true,false, true,false,true,false, true,false,true,false, true,false,true,false], // hh
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,true], // oh
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false],
      [false,true,false,false, false,true,false,false, false,true,false,false, false,true,false,false], // rim
      [false,false,false,false, false,false,false,false, false,false,false,false, false,false,false,false],
      [false,false,false,false, false,false,false,false, true,false,false,false, false,false,false,false], // cow
    ],
  },
];

// ═══════════════════════════════════════════════
// MINI KEYBOARD — 1 octave for live synth jam
// ═══════════════════════════════════════════════

const SYNTH_NOTES = [
  { note: "C4", freq: 261.63, type: "white" as const, key: "z" },
  { note: "C#4", freq: 277.18, type: "black" as const, key: "s" },
  { note: "D4", freq: 293.66, type: "white" as const, key: "x" },
  { note: "D#4", freq: 311.13, type: "black" as const, key: "d" },
  { note: "E4", freq: 329.63, type: "white" as const, key: "c" },
  { note: "F4", freq: 349.23, type: "white" as const, key: "v" },
  { note: "F#4", freq: 369.99, type: "black" as const, key: "g" },
  { note: "G4", freq: 392.00, type: "white" as const, key: "b" },
  { note: "G#4", freq: 415.30, type: "black" as const, key: "h" },
  { note: "A4", freq: 440.00, type: "white" as const, key: "n" },
  { note: "A#4", freq: 466.16, type: "black" as const, key: "j" },
  { note: "B4", freq: 493.88, type: "white" as const, key: "m" },
  { note: "C5", freq: 523.25, type: "white" as const, key: "," },
];

const WHITE_SYNTH = SYNTH_NOTES.filter((n) => n.type === "white");
const BLACK_SYNTH = SYNTH_NOTES.filter((n) => n.type === "black");
const BLACK_SYNTH_POS = [0, 1, 3, 4, 5];

// ═══════════════════════════════════════════════
// PATTERN STORAGE
// ═══════════════════════════════════════════════

const STORAGE_KEY = "vceezy-daw-pattern";

interface PatternData {
  grid: boolean[][];
  bpm: number;
}

function savePattern(slot: number, data: PatternData) {
  try { localStorage.setItem(`${STORAGE_KEY}-${slot}`, JSON.stringify(data)); } catch { /* */ }
}

function loadPattern(slot: number): PatternData | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}-${slot}`);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function hasPattern(slot: number): boolean {
  try { return localStorage.getItem(`${STORAGE_KEY}-${slot}`) !== null; } catch { return false; }
}

// ═══════════════════════════════════════════════
// RECORDED SYNTH NOTE
// ═══════════════════════════════════════════════

interface RecordedNote {
  freq: number;
  time: number; // ms offset from bar start
}

// ═══════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════

interface VceezyDAWProps {
  variant: "terminal" | "desktop";
}

export default function VceezyDAW({ variant }: VceezyDAWProps) {
  const isTerminal = variant === "terminal";

  // ─── Core State ───
  const [grid, setGrid] = useState<boolean[][]>(() => SEQ_ROWS.map(() => Array(16).fill(false)));
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [bpm, setBpm] = useState(120);
  const [patternSlots, setPatternSlots] = useState<boolean[]>([false, false, false, false]);
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  const [flashRows, setFlashRows] = useState<Set<number>>(new Set());

  // ─── New Feature State ───
  const [swing, setSwing] = useState(0); // 0-75%
  const [mutedRows, setMutedRows] = useState<Set<number>>(new Set());
  const [soloRow, setSoloRow] = useState<number | null>(null);
  const [lofi, setLofi] = useState(false);
  const [delayMix, setDelayMix] = useState(0);
  const [delayTime, setDelayTime] = useState(0.3);
  const [synthRecording, setSynthRecording] = useState(false);
  const [hasRecordedNotes, setHasRecordedNotes] = useState(false);
  const [showPresets, setShowPresets] = useState(false);

  // ─── Refs ───
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const delayNodeRef = useRef<DelayNode | null>(null);
  const delayGainRef = useRef<GainNode | null>(null);
  const lofiFilterRef = useRef<BiquadFilterNode | null>(null);
  const lofiShaperRef = useRef<WaveShaperNode | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isPlayingRef = useRef(false);
  const gridRef = useRef(grid);
  const bpmRef = useRef(bpm);
  const swingRef = useRef(swing);
  const mutedRowsRef = useRef(mutedRows);
  const soloRowRef = useRef(soloRow);
  const stepRef = useRef(-1);
  const lastStepTime = useRef(0);
  const rafRef = useRef<number>(0);
  const activeOscillators = useRef<Map<string, { osc: OscillatorNode; gain: GainNode }>>(new Map());

  // Synth recording
  const recordedNotes = useRef<RecordedNote[]>([]);
  const synthRecordingRef = useRef(false);
  const barStartTime = useRef(0);
  const notePlaybackTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Keep refs in sync
  useEffect(() => { gridRef.current = grid; }, [grid]);
  useEffect(() => { bpmRef.current = bpm; }, [bpm]);
  useEffect(() => { swingRef.current = swing; }, [swing]);
  useEffect(() => { mutedRowsRef.current = mutedRows; }, [mutedRows]);
  useEffect(() => { soloRowRef.current = soloRow; }, [soloRow]);
  useEffect(() => { synthRecordingRef.current = synthRecording; }, [synthRecording]);

  useEffect(() => {
    setPatternSlots([hasPattern(0), hasPattern(1), hasPattern(2), hasPattern(3)]);
  }, []);

  // ─── Audio Setup ───
  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;

      // Build audio graph: masterGain → delay wet/dry → lofi → analyser → destination
      const master = ctx.createGain();
      master.gain.value = 0.8;
      masterGainRef.current = master;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyserRef.current = analyser;

      // Delay
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.3;
      delayNodeRef.current = delay;
      const delayGain = ctx.createGain();
      delayGain.gain.value = 0;
      delayGainRef.current = delayGain;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.4;

      // Lo-fi chain
      const lofiFilter = ctx.createBiquadFilter();
      lofiFilter.type = "lowpass";
      lofiFilter.frequency.value = 20000; // off by default
      lofiFilterRef.current = lofiFilter;

      const lofiShaper = ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 256 - 1;
        curve[i] = (Math.PI + 200 * x) / (Math.PI + 200 * Math.abs(x)); // soft clip
      }
      lofiShaper.curve = curve;
      lofiShaper.oversample = "2x";
      lofiShaperRef.current = lofiShaper;

      // Connections
      // Dry path: master → lofi → analyser → dest
      master.connect(lofiShaper);
      lofiShaper.connect(lofiFilter);
      lofiFilter.connect(analyser);
      analyser.connect(ctx.destination);

      // Delay wet path: master → delay → delayGain → lofi
      master.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay); // feedback loop
      delay.connect(delayGain);
      delayGain.connect(lofiShaper);
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  // Update delay params
  useEffect(() => {
    if (delayNodeRef.current) delayNodeRef.current.delayTime.value = delayTime;
    if (delayGainRef.current) delayGainRef.current.gain.value = delayMix;
  }, [delayMix, delayTime]);

  // Update lo-fi
  useEffect(() => {
    if (lofiFilterRef.current) {
      lofiFilterRef.current.frequency.value = lofi ? 3500 : 20000;
    }
  }, [lofi]);

  // Get the master output node (where drum/synth sounds connect)
  const getMasterOut = useCallback(() => {
    getAudioContext();
    return masterGainRef.current!;
  }, [getAudioContext]);

  // ─── Oscilloscope Drawing ───
  useEffect(() => {
    let animId: number;
    const draw = () => {
      const canvas = canvasRef.current;
      const analyser = analyserRef.current;
      if (!canvas || !analyser) {
        animId = requestAnimationFrame(draw);
        return;
      }
      const ctx2d = canvas.getContext("2d");
      if (!ctx2d) return;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      analyser.getByteTimeDomainData(dataArray);

      const w = canvas.width;
      const h = canvas.height;
      ctx2d.clearRect(0, 0, w, h);

      // Draw waveform
      const color = isTerminal ? "#85FF89" : "#85FF89";
      ctx2d.lineWidth = 1.5;
      ctx2d.strokeStyle = color;
      ctx2d.shadowColor = color;
      ctx2d.shadowBlur = 4;
      ctx2d.beginPath();

      const sliceWidth = w / bufferLength;
      let x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * h) / 2;
        if (i === 0) ctx2d.moveTo(x, y);
        else ctx2d.lineTo(x, y);
        x += sliceWidth;
      }
      ctx2d.lineTo(w, h / 2);
      ctx2d.stroke();
      ctx2d.shadowBlur = 0;

      animId = requestAnimationFrame(draw);
    };
    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [isTerminal]);

  // ─── Sequencer Clock ───
  const tick = useCallback(() => {
    if (!isPlayingRef.current) return;

    const now = performance.now();
    const baseStepDuration = (60 / bpmRef.current / 4) * 1000;

    // Swing: even-numbered steps (0-indexed: 1,3,5...) get delayed
    const isSwungStep = stepRef.current >= 0 && stepRef.current % 2 === 0;
    const swingDelay = isSwungStep ? 0 : (swingRef.current / 100) * baseStepDuration * 0.5;
    const stepDuration = baseStepDuration + (stepRef.current % 2 === 1 ? swingDelay : -swingDelay * 0.5);

    if (now - lastStepTime.current >= Math.max(stepDuration, baseStepDuration * 0.5)) {
      lastStepTime.current = now;
      const nextStep = (stepRef.current + 1) % 16;
      stepRef.current = nextStep;
      setCurrentStep(nextStep);

      // Reset bar timer on step 0
      if (nextStep === 0) {
        barStartTime.current = now;
      }

      const out = masterGainRef.current;
      const ctx = audioCtxRef.current;
      if (ctx && out) {
        const triggered = new Set<number>();
        const solo = soloRowRef.current;
        const muted = mutedRowsRef.current;

        for (let row = 0; row < SEQ_ROWS.length; row++) {
          if (solo !== null && row !== solo) continue;
          if (solo === null && muted.has(row)) continue;
          if (gridRef.current[row][nextStep]) {
            SEQ_ROWS[row].play(ctx, out);
            triggered.add(row);
          }
        }
        if (triggered.size > 0) {
          setFlashRows(triggered);
          setTimeout(() => setFlashRows(new Set()), 80);
        }
      }
    }

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  // ─── Replay recorded synth notes on bar loop ───
  const scheduleNotePlayback = useCallback(() => {
    notePlaybackTimers.current.forEach(clearTimeout);
    notePlaybackTimers.current = [];

    if (recordedNotes.current.length === 0) return;
    const out = masterGainRef.current;
    const ctx = audioCtxRef.current;
    if (!ctx || !out) return;

    const barLength = (60 / bpmRef.current) * 4 * 1000; // 4 beats in ms

    for (const note of recordedNotes.current) {
      const timer = setTimeout(() => {
        if (!isPlayingRef.current) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(note.freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 1800;
        osc.connect(filter).connect(gain).connect(out);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      }, note.time % barLength);
      notePlaybackTimers.current.push(timer);
    }

    // Schedule next bar
    const nextBar = setTimeout(() => {
      if (isPlayingRef.current) scheduleNotePlayback();
    }, barLength);
    notePlaybackTimers.current.push(nextBar);
  }, []);

  // ─── Transport ───
  const handlePlay = useCallback(() => {
    getAudioContext();
    isPlayingRef.current = true;
    setIsPlaying(true);
    stepRef.current = -1;
    lastStepTime.current = performance.now();
    barStartTime.current = performance.now();
    rafRef.current = requestAnimationFrame(tick);

    if (recordedNotes.current.length > 0) {
      scheduleNotePlayback();
    }
  }, [getAudioContext, tick, scheduleNotePlayback]);

  const handleStop = useCallback(() => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    cancelAnimationFrame(rafRef.current);
    setCurrentStep(-1);
    stepRef.current = -1;
    notePlaybackTimers.current.forEach(clearTimeout);
    notePlaybackTimers.current = [];
  }, []);

  // ─── Grid ───
  const toggleCell = useCallback((row: number, step: number) => {
    setGrid((prev) => {
      const next = prev.map((r) => [...r]);
      next[row][step] = !next[row][step];
      return next;
    });
  }, []);

  const clearGrid = useCallback(() => {
    setGrid(SEQ_ROWS.map(() => Array(16).fill(false)));
    recordedNotes.current = [];
    setHasRecordedNotes(false);
  }, []);

  // ─── Mute/Solo ───
  const toggleMute = useCallback((row: number) => {
    setMutedRows((prev) => {
      const next = new Set(prev);
      if (next.has(row)) next.delete(row);
      else next.add(row);
      return next;
    });
    setSoloRow(null);
  }, []);

  const toggleSolo = useCallback((row: number) => {
    setSoloRow((prev) => prev === row ? null : row);
    setMutedRows(new Set());
  }, []);

  // ─── Pattern Save/Load ───
  const handleSave = useCallback((slot: number) => {
    savePattern(slot, { grid, bpm });
    setPatternSlots((prev) => { const n = [...prev]; n[slot] = true; return n; });
  }, [grid, bpm]);

  const handleLoad = useCallback((slot: number) => {
    const data = loadPattern(slot);
    if (!data) return;
    setGrid(data.grid);
    setBpm(data.bpm);
  }, []);

  // ─── Load Preset ───
  const loadPreset = useCallback((idx: number) => {
    const p = PRESETS[idx];
    setGrid(p.grid.map((r) => [...r]));
    setBpm(p.bpm);
    setShowPresets(false);
  }, []);

  // ─── Synth Keyboard ───
  const playSynthKey = useCallback((note: typeof SYNTH_NOTES[number]) => {
    const ctx = getAudioContext();
    const out = getMasterOut();
    if (activeOscillators.current.has(note.note)) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(note.freq, ctx.currentTime);
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.01);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2000, ctx.currentTime);
    osc.connect(filter).connect(gain).connect(out);
    osc.start();

    activeOscillators.current.set(note.note, { osc, gain });
    setActiveNotes((prev) => new Set(prev).add(note.note));

    // Record if synth recording is active
    if (synthRecordingRef.current && isPlayingRef.current) {
      const offset = performance.now() - barStartTime.current;
      recordedNotes.current.push({ freq: note.freq, time: offset });
      setHasRecordedNotes(true);
    }
  }, [getAudioContext, getMasterOut]);

  const stopSynthKey = useCallback((note: typeof SYNTH_NOTES[number]) => {
    const entry = activeOscillators.current.get(note.note);
    if (!entry) return;
    entry.gain.gain.setTargetAtTime(0, entry.gain.context.currentTime, 0.03);
    setTimeout(() => {
      try { entry.osc.stop(); } catch { /* */ }
      entry.osc.disconnect();
      entry.gain.disconnect();
      activeOscillators.current.delete(note.note);
    }, 200);
    setActiveNotes((prev) => { const n = new Set(prev); n.delete(note.note); return n; });
  }, []);

  // ─── Keyboard Listeners ───
  useEffect(() => {
    const keyMap = new Map(SYNTH_NOTES.map((n) => [n.key, n]));
    const held = new Set<string>();
    const handleDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey) return;
      if (e.key === " ") {
        e.preventDefault();
        isPlayingRef.current ? handleStop() : handlePlay();
        return;
      }
      const note = keyMap.get(e.key.toLowerCase());
      if (note && !held.has(e.key.toLowerCase())) {
        e.preventDefault();
        held.add(e.key.toLowerCase());
        playSynthKey(note);
      }
    };
    const handleUp = (e: KeyboardEvent) => {
      const note = keyMap.get(e.key.toLowerCase());
      if (note) { held.delete(e.key.toLowerCase()); stopSynthKey(note); }
    };
    window.addEventListener("keydown", handleDown);
    window.addEventListener("keyup", handleUp);
    return () => { window.removeEventListener("keydown", handleDown); window.removeEventListener("keyup", handleUp); };
  }, [playSynthKey, stopSynthKey, handlePlay, handleStop]);

  // ─── Cleanup ───
  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      notePlaybackTimers.current.forEach(clearTimeout);
      activeOscillators.current.forEach(({ osc, gain }) => {
        try { osc.stop(); } catch { /* */ }
        osc.disconnect();
        gain.disconnect();
      });
      activeOscillators.current.clear();
    };
  }, []);

  const whiteKeyWidth = 100 / WHITE_SYNTH.length;

  // ─── Shared: Row label with mute/solo ───
  const rowLabel = (row: SeqRow, rowIdx: number, terminalMode: boolean) => {
    const isMuted = mutedRows.has(rowIdx);
    const isSolo = soloRow === rowIdx;
    return (
      <button
        type="button"
        onClick={(e) => e.shiftKey ? toggleSolo(rowIdx) : toggleMute(rowIdx)}
        title="Click: mute · Shift+click: solo"
        className={cn(
          "font-mono tracking-wider shrink-0 text-right cursor-pointer transition-colors duration-75 leading-none",
          terminalMode ? "w-8 text-[8px] pr-0" : "w-9 text-[8px] pr-2",
          isSolo
            ? "text-[#FFD700]"
            : isMuted
              ? (terminalMode ? "text-accent/15 line-through" : "text-[#333] line-through")
              : flashRows.has(rowIdx)
                ? "text-[#85FF89]"
                : (terminalMode ? "text-accent/40" : "text-[#555]"),
        )}
      >
        {row.shortName}
      </button>
    );
  };

  // ═══════════════════════════════════════════════
  // RENDER — Terminal
  // ═══════════════════════════════════════════════

  if (isTerminal) {
    return (
      <div className="max-w-2xl select-none">
        <div
          className="relative border border-accent/20 bg-[#0a0f0a] p-4 sm:p-5"
          style={{ boxShadow: "inset 0 1px 0 rgba(133,255,137,0.06), 0 0 30px rgba(0,0,0,0.5)" }}
        >
          {["top-2 left-2", "top-2 right-2", "bottom-2 left-2", "bottom-2 right-2"].map((pos) => (
            <div key={pos} className={`absolute ${pos} w-1.5 h-1.5 rounded-full border border-accent/20 bg-accent/[0.06]`} />
          ))}

          {/* ─── TOP PANEL ─── */}
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="font-mono text-accent text-xs tracking-[4px] font-medium">VCEEZY</div>
              <div className="font-mono text-accent/30 text-[9px] tracking-[2px] mt-0.5">DAW SYSTEM V2.0</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 bg-accent/80 animate-pulse" />
                <span className="font-mono text-[8px] text-accent/40 tracking-wider">PWR</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className={cn("w-1.5 h-1.5 transition-colors duration-75", isPlaying ? "bg-accent animate-pulse" : "bg-accent/20")} />
                <span className="font-mono text-[8px] text-accent/40 tracking-wider">{isPlaying ? "SEQ" : "RDY"}</span>
              </div>
            </div>
          </div>

          {/* ─── OSCILLOSCOPE ─── */}
          <div
            className="border border-accent/15 mb-3 relative overflow-hidden"
            style={{ background: "linear-gradient(180deg, #040a04 0%, #071007 100%)", boxShadow: "inset 0 2px 8px rgba(0,0,0,0.5)" }}
          >
            <div className="absolute inset-0 pointer-events-none opacity-20" style={{
              background: "repeating-linear-gradient(0deg, transparent 0px, transparent 2px, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.3) 4px)",
            }} />
            <canvas ref={canvasRef} width={500} height={50} className="w-full h-[50px] relative" />
            {/* Overlay info */}
            <div className="absolute top-1.5 left-2 flex items-center gap-3">
              <span className="font-mono text-[8px] text-accent/30 tracking-wider">
                {isPlaying ? "▶ PLAYING" : "■ STOPPED"}
              </span>
              <span className="font-mono text-[8px] text-accent/30 tracking-wider">
                STEP {isPlaying ? String(currentStep + 1).padStart(2, "0") : "--"}
              </span>
            </div>
            <div className="absolute top-1.5 right-2">
              <span className="font-mono text-[8px] text-accent/30 tracking-wider">{bpm} BPM</span>
            </div>
            {/* Step indicator */}
            <div className="flex gap-px px-2 pb-1.5">
              {Array.from({ length: 16 }).map((_, i) => (
                <div key={i} className="flex-1 h-1 transition-all duration-75"
                  style={{ background: i === currentStep ? "#85FF89" : i % 4 === 0 ? "rgba(133,255,137,0.2)" : "rgba(133,255,137,0.06)" }}
                />
              ))}
            </div>
          </div>

          {/* ─── TRANSPORT + CONTROLS ─── */}
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <button type="button" onClick={isPlaying ? handleStop : handlePlay}
              className={cn("flex items-center gap-1.5 px-3 py-1.5 border font-mono text-[10px] tracking-wider cursor-pointer transition-all duration-75",
                isPlaying ? "border-accent/60 text-accent bg-accent/10" : "border-accent/20 text-accent/50 hover:border-accent/40 hover:text-accent/80"
              )}
            >
              {isPlaying ? "■" : "▶"} {isPlaying ? "STOP" : "PLAY"}
            </button>
            <button type="button" onClick={clearGrid}
              className="px-3 py-1.5 border border-accent/20 text-accent/50 hover:border-accent/40 hover:text-accent/80 font-mono text-[10px] tracking-wider cursor-pointer transition-all duration-75"
            >CLR</button>

            {/* Lo-fi toggle */}
            <button type="button" onClick={() => setLofi(!lofi)}
              className={cn("px-2 py-1.5 border font-mono text-[10px] tracking-wider cursor-pointer transition-all duration-75",
                lofi ? "border-error/40 text-error bg-error/10" : "border-accent/20 text-accent/30 hover:text-accent/60"
              )}
            >LO-FI</button>

            {/* Presets */}
            <div className="relative">
              <button type="button" onClick={() => setShowPresets(!showPresets)}
                className="px-2 py-1.5 border border-accent/20 text-accent/40 hover:text-accent/80 font-mono text-[10px] tracking-wider cursor-pointer transition-all duration-75"
              >PRESET</button>
              {showPresets && (
                <div className="absolute top-full left-0 mt-1 z-20 border border-accent/20 bg-[#0a0f0a] p-1 min-w-[120px]">
                  {PRESETS.map((p, i) => (
                    <button key={i} type="button" onClick={() => loadPreset(i)}
                      className="block w-full text-left px-2 py-1 font-mono text-[9px] text-accent/60 hover:text-accent hover:bg-accent/10 cursor-pointer transition-colors"
                    >{p.name} ({p.bpm})</button>
                  ))}
                </div>
              )}
            </div>

            {/* BPM */}
            <div className="flex items-center gap-2 ml-auto">
              <span className="font-mono text-[9px] text-accent/40 tracking-wider">BPM</span>
              <input type="range" min={60} max={180} value={bpm} onChange={(e) => setBpm(Number(e.target.value))}
                className="w-20 h-1 accent-[#85FF89] bg-accent/10 cursor-pointer" style={{ colorScheme: "dark" }}
              />
              <span className="font-mono text-[10px] text-accent/60 tabular-nums w-7">{bpm}</span>
            </div>
          </div>

          {/* ─── SWING + EFFECTS ─── */}
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[8px] text-accent/30 tracking-wider">SWING</span>
              <input type="range" min={0} max={75} value={swing} onChange={(e) => setSwing(Number(e.target.value))}
                className="w-14 h-0.5 accent-[#85FF89] cursor-pointer" style={{ colorScheme: "dark" }}
              />
              <span className="font-mono text-[8px] text-accent/40 tabular-nums w-5">{swing}%</span>
            </div>
            <div className="w-px h-3 bg-accent/10" />
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[8px] text-accent/30 tracking-wider">DELAY</span>
              <input type="range" min={0} max={80} value={delayMix * 100} onChange={(e) => setDelayMix(Number(e.target.value) / 100)}
                className="w-12 h-0.5 accent-[#85FF89] cursor-pointer" style={{ colorScheme: "dark" }}
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[8px] text-accent/30 tracking-wider">TIME</span>
              <input type="range" min={10} max={80} value={delayTime * 100} onChange={(e) => setDelayTime(Number(e.target.value) / 100)}
                className="w-12 h-0.5 accent-[#85FF89] cursor-pointer" style={{ colorScheme: "dark" }}
              />
            </div>
          </div>

          {/* ─── STEP SEQUENCER GRID ─── */}
          <div className="space-y-px mb-3">
            {SEQ_ROWS.map((row, rowIdx) => (
              <div key={row.id} className="flex items-center gap-1">
                {rowLabel(row, rowIdx, true)}
                <div className="flex gap-px flex-1">
                  {Array.from({ length: 16 }).map((_, step) => {
                    const active = grid[rowIdx][step];
                    const isCurrent = step === currentStep && isPlaying;
                    const isDownbeat = step % 4 === 0;
                    return (
                      <button key={step} type="button" onClick={() => toggleCell(rowIdx, step)}
                        className="flex-1 aspect-square cursor-pointer transition-all duration-75"
                        style={{
                          background: active && isCurrent ? "#85FF89" : active ? "rgba(133,255,137,0.4)"
                            : isCurrent ? "rgba(133,255,137,0.15)" : isDownbeat ? "rgba(133,255,137,0.06)" : "rgba(133,255,137,0.02)",
                          border: `1px solid ${active ? "rgba(133,255,137,0.3)" : "rgba(133,255,137,0.06)"}`,
                          boxShadow: active && isCurrent ? "0 0 6px rgba(133,255,137,0.4)" : "none",
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* ─── PATTERN SLOTS ─── */}
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-[8px] text-accent/30 tracking-wider">PATTERNS</span>
            {[0, 1, 2, 3].map((slot) => (
              <div key={slot} className="flex gap-0.5">
                <button type="button" onClick={() => handleSave(slot)}
                  className="px-1.5 py-1 border border-accent/15 font-mono text-[8px] text-accent/40 hover:text-accent/80 hover:border-accent/30 cursor-pointer transition-all"
                >S{slot + 1}</button>
                <button type="button" onClick={() => handleLoad(slot)} disabled={!patternSlots[slot]}
                  className={cn("px-1.5 py-1 border font-mono text-[8px] cursor-pointer transition-all",
                    patternSlots[slot] ? "border-accent/20 text-accent/50 hover:text-accent/80 hover:border-accent/40" : "border-accent/[0.06] text-accent/15 cursor-not-allowed"
                  )}
                >L{slot + 1}</button>
              </div>
            ))}
          </div>

          {/* ─── SYNTH KEYBOARD ─── */}
          <div className="border-t border-accent/10 pt-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[8px] text-accent/30 tracking-wider">SYNTH — SAW</span>
                {/* Record synth toggle */}
                <button type="button"
                  onClick={() => { setSynthRecording(!synthRecording); if (synthRecording) { /* stop recording */ } else { recordedNotes.current = []; setHasRecordedNotes(false); } }}
                  className={cn("px-1.5 py-0.5 border font-mono text-[8px] tracking-wider cursor-pointer transition-all",
                    synthRecording ? "border-error/60 text-error bg-error/10" : "border-accent/15 text-accent/30 hover:text-accent/60"
                  )}
                >
                  <span className="flex items-center gap-1">
                    <span className={cn("w-1.5 h-1.5 rounded-full", synthRecording ? "bg-error animate-pulse" : "bg-error/30")} />
                    REC
                  </span>
                </button>
                {hasRecordedNotes && (
                  <span className="font-mono text-[7px] text-accent/30">{recordedNotes.current.length} notes</span>
                )}
              </div>
              <span className="font-mono text-[8px] text-accent/30 tracking-wider">C4—C5</span>
            </div>
            <div className="relative h-16">
              {WHITE_SYNTH.map((note, i) => {
                const active = activeNotes.has(note.note);
                return (
                  <button key={note.note} type="button"
                    onMouseDown={() => playSynthKey(note)} onMouseUp={() => stopSynthKey(note)} onMouseLeave={() => stopSynthKey(note)}
                    onTouchStart={(e) => { e.preventDefault(); playSynthKey(note); }} onTouchEnd={() => stopSynthKey(note)}
                    className="absolute top-0 cursor-pointer transition-colors duration-75"
                    style={{
                      left: `${i * whiteKeyWidth}%`, width: `${whiteKeyWidth}%`, height: "100%",
                      background: active ? "rgba(133,255,137,0.3)" : "linear-gradient(180deg, #111611 0%, #0a0e0a 100%)",
                      border: `1px solid ${active ? "rgba(133,255,137,0.5)" : "rgba(133,255,137,0.1)"}`,
                    }}
                  >
                    <span className={cn("absolute bottom-1 left-1/2 -translate-x-1/2 font-mono text-[7px] transition-colors duration-75",
                      active ? "text-accent" : "text-accent/25"
                    )}>{note.key}</span>
                  </button>
                );
              })}
              {BLACK_SYNTH.map((note, i) => {
                const pos = BLACK_SYNTH_POS[i];
                const leftPercent = (pos + 1) * whiteKeyWidth - whiteKeyWidth * 0.3;
                const active = activeNotes.has(note.note);
                return (
                  <button key={note.note} type="button"
                    onMouseDown={() => playSynthKey(note)} onMouseUp={() => stopSynthKey(note)} onMouseLeave={() => stopSynthKey(note)}
                    onTouchStart={(e) => { e.preventDefault(); playSynthKey(note); }} onTouchEnd={() => stopSynthKey(note)}
                    className="absolute top-0 z-10 cursor-pointer transition-colors duration-75"
                    style={{
                      left: `${leftPercent}%`, width: `${whiteKeyWidth * 0.6}%`, height: "55%",
                      background: active ? "rgba(133,255,137,0.5)" : "#050a05",
                      border: `1px solid ${active ? "rgba(133,255,137,0.4)" : "rgba(133,255,137,0.15)"}`,
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* ─── BOTTOM BAR ─── */}
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-accent/10">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[8px] text-accent/30 tracking-wider">SYNTH ENGINE</span>
              <div className="w-px h-2.5 bg-accent/10" />
              <span className="font-mono text-[8px] text-accent/30 tracking-wider">WEB AUDIO</span>
            </div>
            <span className="font-mono text-[8px] text-accent/20 tracking-wider">16 STEPS · 8 TRACKS</span>
          </div>
        </div>

        <p className="font-mono text-[10px] text-text-muted mt-3 text-center">
          click grid to program · click label to mute (shift+click solo) · Z-M synth · SPACE play/stop
        </p>
      </div>
    );
  }

  // ═══════════════════════════════════════════════
  // RENDER — Desktop
  // ═══════════════════════════════════════════════

  return (
    <div className="select-none" style={{ width: "680px" }}>
      <div className="rounded-b-lg overflow-hidden"
        style={{ background: "linear-gradient(180deg, #2a2a2e 0%, #1e1e22 100%)", boxShadow: "0 20px 60px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.06)" }}
      >
        {/* ─── CONTROL BAR ─── */}
        <div className="flex items-center gap-2 px-3 py-2"
          style={{ background: "linear-gradient(180deg, #333336 0%, #2a2a2e 100%)", borderBottom: "1px solid rgba(0,0,0,0.3)" }}
        >
          <button type="button" onClick={isPlaying ? handleStop : handlePlay}
            className="transition-all px-2.5 py-0.5 text-[9px] font-bold tracking-widest"
            style={{
              color: isPlaying ? "#85FF89" : "#888",
              background: isPlaying ? "rgba(133,255,137,0.08)" : "transparent",
              border: `1px solid ${isPlaying ? "rgba(133,255,137,0.2)" : "rgba(255,255,255,0.06)"}`, borderRadius: "3px",
            }}
          >{isPlaying ? "■ STOP" : "▶ PLAY"}</button>
          <button type="button" onClick={clearGrid}
            className="transition-all px-1.5 py-0.5 text-[9px] font-bold tracking-widest text-[#555] hover:text-[#aaa]"
            style={{ border: "1px solid rgba(255,255,255,0.06)", borderRadius: "3px" }}
          >CLR</button>

          {/* Lo-fi */}
          <button type="button" onClick={() => setLofi(!lofi)}
            className="transition-all px-1.5 py-0.5 text-[9px] font-bold tracking-widest"
            style={{
              color: lofi ? "#ff6b6b" : "#555",
              background: lofi ? "rgba(255,107,107,0.08)" : "transparent",
              border: `1px solid ${lofi ? "rgba(255,107,107,0.2)" : "rgba(255,255,255,0.06)"}`, borderRadius: "3px",
            }}
          >LO-FI</button>

          {/* Presets */}
          <div className="relative">
            <button type="button" onClick={() => setShowPresets(!showPresets)}
              className="transition-all px-1.5 py-0.5 text-[9px] font-bold tracking-widest text-[#555] hover:text-[#aaa]"
              style={{ border: "1px solid rgba(255,255,255,0.06)", borderRadius: "3px" }}
            >PRESET</button>
            {showPresets && (
              <div className="absolute top-full left-0 mt-1 z-20 rounded bg-[#1e1e22] border border-white/10 p-1 min-w-[140px] shadow-xl">
                {PRESETS.map((p, i) => (
                  <button key={i} type="button" onClick={() => loadPreset(i)}
                    className="block w-full text-left px-2 py-1 rounded font-mono text-[9px] text-[#888] hover:text-[#85FF89] hover:bg-white/5 cursor-pointer transition-colors"
                  >{p.name} · {p.bpm}</button>
                ))}
              </div>
            )}
          </div>

          <div className="w-px h-4 bg-white/[0.06]" />

          {/* BPM */}
          <div className="flex items-center gap-1.5">
            <span className="text-[8px] text-[#555] font-mono tracking-wider">BPM</span>
            <input type="range" min={60} max={180} value={bpm} onChange={(e) => setBpm(Number(e.target.value))}
              className="w-14 h-0.5 cursor-pointer" style={{ accentColor: "#85FF89", colorScheme: "dark" }}
            />
            <span className="text-[9px] text-[#85FF89]/60 font-mono tabular-nums w-6">{bpm}</span>
          </div>

          {/* Swing */}
          <div className="flex items-center gap-1">
            <span className="text-[8px] text-[#555] font-mono tracking-wider">SWG</span>
            <input type="range" min={0} max={75} value={swing} onChange={(e) => setSwing(Number(e.target.value))}
              className="w-10 h-0.5 cursor-pointer" style={{ accentColor: "#85FF89", colorScheme: "dark" }}
            />
            <span className="text-[8px] text-[#85FF89]/40 font-mono tabular-nums w-5">{swing}%</span>
          </div>

          <div className="w-px h-4 bg-white/[0.06]" />

          {/* Delay */}
          <div className="flex items-center gap-1">
            <span className="text-[8px] text-[#555] font-mono tracking-wider">DLY</span>
            <input type="range" min={0} max={80} value={delayMix * 100} onChange={(e) => setDelayMix(Number(e.target.value) / 100)}
              className="w-8 h-0.5 cursor-pointer" style={{ accentColor: "#85FF89", colorScheme: "dark" }}
            />
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[8px] text-[#555] font-mono tracking-wider">T</span>
            <input type="range" min={10} max={80} value={delayTime * 100} onChange={(e) => setDelayTime(Number(e.target.value) / 100)}
              className="w-8 h-0.5 cursor-pointer" style={{ accentColor: "#85FF89", colorScheme: "dark" }}
            />
          </div>

          <div className="w-px h-4 bg-white/[0.06]" />

          {/* Pattern slots */}
          <div className="flex items-center gap-px">
            {[0, 1, 2, 3].map((slot) => (
              <div key={slot} className="flex gap-px">
                <button type="button" onClick={() => handleSave(slot)}
                  className="w-5 h-5 flex items-center justify-center text-[7px] font-mono text-[#555] hover:text-[#85FF89] transition-colors rounded-sm"
                  style={{ border: "1px solid rgba(255,255,255,0.04)" }} title={`Save ${slot + 1}`}
                >S{slot + 1}</button>
                <button type="button" onClick={() => handleLoad(slot)} disabled={!patternSlots[slot]}
                  className={cn("w-5 h-5 flex items-center justify-center text-[7px] font-mono transition-colors rounded-sm",
                    patternSlots[slot] ? "text-[#85FF89]/50 hover:text-[#85FF89]" : "text-[#333]"
                  )} style={{ border: "1px solid rgba(255,255,255,0.04)" }} title={`Load ${slot + 1}`}
                >L{slot + 1}</button>
              </div>
            ))}
          </div>
        </div>

        {/* ─── OSCILLOSCOPE ─── */}
        <div className="px-4 pt-2">
          <div className="rounded overflow-hidden" style={{
            background: "linear-gradient(180deg, #0a0f0a 0%, #0d120d 100%)",
            border: "1px solid rgba(133,255,137,0.08)", boxShadow: "inset 0 1px 3px rgba(0,0,0,0.5)",
          }}>
            <canvas ref={canvasRef} width={640} height={40} className="w-full h-[40px]" />
          </div>
        </div>

        {/* ─── STEP SEQUENCER GRID ─── */}
        <div className="px-4 py-3">
          <div className="flex items-center mb-1">
            <div className="w-9 shrink-0" />
            <div className="flex gap-[2px] flex-1">
              {Array.from({ length: 16 }).map((_, i) => (
                <div key={i} className="flex-1 text-center font-mono text-[8px] tabular-nums leading-none"
                  style={{ color: i % 4 === 0 ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.1)" }}
                >{i + 1}</div>
              ))}
            </div>
          </div>

          <div className="space-y-[2px]">
            {SEQ_ROWS.map((row, rowIdx) => (
              <div key={row.id} className="flex items-center">
                {rowLabel(row, rowIdx, false)}
                <div className="flex gap-[2px] flex-1">
                  {Array.from({ length: 16 }).map((_, step) => {
                    const active = grid[rowIdx][step];
                    const isCurrent = step === currentStep && isPlaying;
                    const isDownbeat = step % 4 === 0;
                    return (
                      <button key={step} type="button" onClick={() => toggleCell(rowIdx, step)}
                        className="flex-1 h-[22px] cursor-pointer transition-all duration-75 rounded-[2px]"
                        style={{
                          background: active && isCurrent ? "#85FF89" : active ? "rgba(133,255,137,0.4)"
                            : isCurrent ? "rgba(133,255,137,0.12)" : isDownbeat ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.025)",
                          border: `1px solid ${active ? "rgba(133,255,137,0.3)" : "rgba(255,255,255,0.04)"}`,
                          boxShadow: active && isCurrent ? "0 0 6px rgba(133,255,137,0.3)" : "none",
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ─── SYNTH KEYBOARD ─── */}
        <div className="px-4 pb-3" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
          <div className="flex items-center justify-between px-0.5 py-1.5">
            <div className="flex items-center gap-2">
              <span className="text-[8px] text-[#555] font-mono tracking-widest uppercase">SYNTH — SAW</span>
              <button type="button"
                onClick={() => { setSynthRecording(!synthRecording); if (!synthRecording) { recordedNotes.current = []; setHasRecordedNotes(false); } }}
                className="flex items-center gap-1 px-1.5 py-0.5 text-[8px] font-mono tracking-wider transition-all"
                style={{
                  color: synthRecording ? "#ff6b6b" : "#555",
                  border: `1px solid ${synthRecording ? "rgba(255,107,107,0.3)" : "rgba(255,255,255,0.06)"}`,
                  background: synthRecording ? "rgba(255,107,107,0.08)" : "transparent", borderRadius: "3px",
                }}
              >
                <span className={cn("w-1.5 h-1.5 rounded-full", synthRecording ? "bg-[#ff6b6b] animate-pulse" : "bg-[#ff6b6b]/30")} />
                REC
              </button>
              {hasRecordedNotes && (
                <span className="text-[7px] text-[#85FF89]/40 font-mono">{recordedNotes.current.length} notes</span>
              )}
            </div>
            <span className="text-[8px] text-[#555] font-mono tracking-widest uppercase">C4—C5</span>
          </div>
          <div className="relative" style={{ height: "110px" }}>
            {WHITE_SYNTH.map((note, i) => {
              const active = activeNotes.has(note.note);
              return (
                <button key={note.note} type="button"
                  onMouseDown={() => playSynthKey(note)} onMouseUp={() => stopSynthKey(note)} onMouseLeave={() => stopSynthKey(note)}
                  onTouchStart={(e) => { e.preventDefault(); playSynthKey(note); }} onTouchEnd={() => stopSynthKey(note)}
                  className="absolute top-0 cursor-pointer transition-all duration-75"
                  style={{
                    left: `${i * whiteKeyWidth}%`, width: `${whiteKeyWidth}%`, height: "100%",
                    background: active ? "linear-gradient(180deg, #D0D0D0 0%, #B8B8B8 100%)" : "linear-gradient(180deg, #F0F0F0 0%, #E4E4E4 60%, #D8D8D8 100%)",
                    borderRight: "1px solid rgba(0,0,0,0.12)",
                    borderBottom: active ? "1px solid rgba(0,0,0,0.15)" : "3px solid rgba(0,0,0,0.1)",
                    borderRadius: "0 0 3px 3px",
                    boxShadow: active ? "inset 0 2px 3px rgba(0,0,0,0.08)" : "inset 0 -1px 0 rgba(255,255,255,0.8), 0 1px 0 rgba(0,0,0,0.05)",
                  }}
                >
                  <span className="absolute bottom-2 left-1/2 -translate-x-1/2 font-mono text-[8px] text-black/20">{note.key}</span>
                </button>
              );
            })}
            {BLACK_SYNTH.map((note, i) => {
              const pos = BLACK_SYNTH_POS[i];
              const leftPercent = (pos + 1) * whiteKeyWidth - whiteKeyWidth * 0.28;
              const active = activeNotes.has(note.note);
              return (
                <button key={note.note} type="button"
                  onMouseDown={() => playSynthKey(note)} onMouseUp={() => stopSynthKey(note)} onMouseLeave={() => stopSynthKey(note)}
                  onTouchStart={(e) => { e.preventDefault(); playSynthKey(note); }} onTouchEnd={() => stopSynthKey(note)}
                  className="absolute top-0 z-10 cursor-pointer transition-all duration-75"
                  style={{
                    left: `${leftPercent}%`, width: `${whiteKeyWidth * 0.56}%`, height: "60%",
                    background: active ? "linear-gradient(180deg, #1a1a1a 0%, #111 100%)" : "linear-gradient(180deg, #2a2a2a 0%, #1a1a1a 40%, #111 100%)",
                    borderRadius: "0 0 3px 3px",
                    boxShadow: active ? "0 1px 1px rgba(0,0,0,0.3), inset 0 -1px 0 rgba(255,255,255,0.02)" : "0 3px 5px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.3), inset 0 -1px 0 rgba(255,255,255,0.03)",
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* ─── BOTTOM STRIP ─── */}
        <div className="flex items-center justify-between px-4 py-1.5"
          style={{ background: "rgba(0,0,0,0.15)", borderTop: "1px solid rgba(255,255,255,0.03)" }}
        >
          <span className="text-[8px] text-[#444] font-mono tracking-widest uppercase">VCEEZY DAW v2.0</span>
          <span className="text-[8px] text-[#444] font-mono tracking-widest uppercase">16 Steps · 8 Tracks · Web Audio</span>
        </div>
      </div>
    </div>
  );
}
