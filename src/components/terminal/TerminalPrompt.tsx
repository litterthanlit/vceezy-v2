"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { cn } from "@/lib/cn";

export const COMMANDS = [
  { script: "vercury", label: "Emergency transmission", loading: "Decrypting emergency broadcast...", hidden: false },
  { script: "transmissions", label: "View the transmission log", loading: "Loading transmission log...", hidden: false },
  { script: "crew", label: "Load crew manifest", loading: "Loading crew manifest...", hidden: false },
  { script: "operator", label: "Access operator file", loading: "Loading operator file...", hidden: false },
  { script: "lost-tapes", label: "Enter Lost Tapes", loading: "Loading lost tapes...", hidden: false },
  { script: "collaborators", label: "Signal partners", loading: "Loading signal partners...", hidden: false },
  { script: "midi", label: "Play MIDI keyboard", loading: "Initializing synthesizer...", hidden: false },
  { script: "drums", label: "Play drum machine", loading: "Loading drum machine...", hidden: false },
  { script: "daw", label: "Open DAW beat maker", loading: "Initializing DAW...", hidden: false },
  { script: "merch", label: "Restricted area", loading: "", hidden: false },
  { script: "matrix", label: "???", loading: "", hidden: true },
] as const;

export type CommandScript = typeof COMMANDS[number]["script"];

interface TerminalPromptProps {
  activeSection: CommandScript | null;
  onExecute: (script: CommandScript | null) => void;
  showDirectory: boolean;
}

export default function TerminalPrompt({
  activeSection,
  onExecute,
  showDirectory,
}: TerminalPromptProps) {
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (showDirectory) {
      inputRef.current?.focus();
    }
  }, [showDirectory]);

  const autocompleteMatch = input.startsWith("npm run ")
    ? COMMANDS.find((c) => c.script.startsWith(input.slice(8)) && input.slice(8).length > 0)
    : null;

  const typeAndExecute = useCallback(
    (script: CommandScript) => {
      if (isTyping) return;
      setIsTyping(true);
      setError(null);

      const fullCommand = `npm run ${script}`;
      let charIndex = 0;
      setInput("");

      const interval = setInterval(() => {
        charIndex++;
        setInput(fullCommand.slice(0, charIndex));

        if (charIndex >= fullCommand.length) {
          clearInterval(interval);
          setTimeout(() => {
            onExecute(script);
            setIsTyping(false);
          }, 300);
        }
      }, 40);
    },
    [isTyping, onExecute]
  );

  const handleSubmit = useCallback(() => {
    if (isTyping) return;
    const trimmed = input.trim();
    setError(null);

    if (trimmed === "npm run" || trimmed === "") {
      onExecute(null);
      setInput("");
      return;
    }

    if (trimmed.startsWith("npm run ")) {
      const script = trimmed.slice(8).trim();
      const match = COMMANDS.find((c) => c.script === script);
      if (match) {
        onExecute(match.script);
        return;
      }
    }

    const scriptAttempt = trimmed.startsWith("npm run ") ? trimmed.slice(8).trim() : trimmed;
    setError(`error: script "${scriptAttempt}" not found. run "npm run" for available scripts.`);
  }, [input, isTyping, onExecute]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === "Tab") {
        e.preventDefault();
        if (autocompleteMatch) {
          setInput(`npm run ${autocompleteMatch.script}`);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        onExecute(null);
        setInput("");
      }
    },
    [handleSubmit, autocompleteMatch, onExecute]
  );

  return (
    <div className="mb-6">
      <div
        className="flex items-center gap-2 font-mono text-sm cursor-text"
        onClick={() => inputRef.current?.focus()}
      >
        <span className="text-accent shrink-0 text-xs sm:text-sm">vceezy@vercury:~$</span>
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setError(null);
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-accent outline-none font-mono text-base sm:text-sm caret-accent"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            disabled={isTyping}
            aria-label="Terminal input"
          />
          {autocompleteMatch && !isTyping && (
            <span className="absolute left-0 top-0 font-mono text-sm text-accent/20 pointer-events-none">
              {input}
              <span>{autocompleteMatch.script.slice(input.slice(8).length)}</span>
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="font-mono text-sm text-error mt-1">{error}</div>
      )}

      {showDirectory && !isTyping && (
        <div className="mt-4">
          <div className="font-mono text-sm text-text-muted mb-3">
            Scripts available:
          </div>
          <div className="flex flex-wrap gap-2">
            {COMMANDS.filter((cmd) => !cmd.hidden).map((cmd) => (
              <button
                key={cmd.script}
                type="button"
                onClick={() => typeAndExecute(cmd.script)}
                className={cn(
                  "font-mono text-xs sm:text-sm px-3 py-2 sm:py-1.5 border transition-colors cursor-pointer",
                  "border-border text-text-secondary hover:border-accent hover:text-accent",
                  "active:bg-accent/10 active:border-accent active:text-accent",
                  "touch-manipulation select-none",
                  activeSection === cmd.script && "border-accent text-accent"
                )}
              >
                npm run {cmd.script}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
