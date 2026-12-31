"use client";

import { motion, useAnimationControls } from "motion/react";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type SyntheticEvent } from "react";
import { useKeyboardInset } from "@/lib/use-keyboard-inset";

export interface AnswerInputHandle {
  focus: () => void;
  clear: () => void;
  clearIf: (text: string) => void;
  shake: () => void;
}

interface Props {
  onSubmit: (text: string, inputRect: DOMRect) => void;
  disabled?: boolean;
  placeholder?: string;
  buttonLabel?: string;
  top?: React.ReactNode;
  leading?: React.ReactNode;
  reducedMotion?: boolean;
}

export const AnswerInput = forwardRef<AnswerInputHandle, Props>(function AnswerInput(
  { onSubmit, disabled, placeholder = "type your answer…", buttonLabel = "Dive", top, leading, reducedMotion },
  ref,
) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const controls = useAnimationControls();
  const keyboard = useKeyboardInset();

  useImperativeHandle(ref, () => ({
    focus: () => inputRef.current?.focus({ preventScroll: true }),
    clear: () => setValue(""),
    clearIf: (text: string) => setValue((v) => (v.trim() === text.trim() ? "" : v)),
    shake: () => {
      if (reducedMotion) return;
      void controls.start({
        x: [0, -8, 7, -5, 3, 0],
        transition: { duration: 0.42, ease: "easeOut" },
      });
    },
  }));

  useEffect(() => {
    if (!disabled) inputRef.current?.focus({ preventScroll: true });
  }, [disabled]);

  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    const text = value.trim();
    if (!text || disabled || !inputRef.current) return;
    onSubmit(text, inputRef.current.getBoundingClientRect());
  };

  return (
    <div
      className="fixed inset-x-0 z-30 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 sm:px-5"
      style={{
        bottom: keyboard,
        background: "linear-gradient(180deg, rgb(5 10 20 / 0), rgb(5 10 20 / 0.92) 30%)",
      }}
    >
      <div className="mx-auto max-w-xl">
        {top}
        <motion.form animate={controls} onSubmit={submit} className="flex items-center gap-2">
          {leading}
          <label htmlFor="answer" className="sr-only">
            Your answer
          </label>
          <input
            id="answer"
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            disabled={disabled}
            maxLength={120}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="send"
            placeholder={placeholder}
            className="min-w-0 flex-1 border-2 border-line bg-panel px-3 py-2.5 font-display text-[24px] tracking-wide text-foam caret-coral outline-none transition-colors placeholder:text-drift/60 focus:border-lumen/70 disabled:opacity-60 sm:text-[26px]"
          />
          <button
            type="submit"
            disabled={disabled || !value.trim()}
            className="self-stretch border-2 border-coral bg-coral/20 px-4 font-display text-[22px] uppercase tracking-[0.15em] text-coral transition-colors hover:bg-coral/30 disabled:border-line disabled:bg-transparent disabled:text-drift/60"
          >
            {buttonLabel}
          </button>
        </motion.form>
      </div>
    </div>
  );
});
