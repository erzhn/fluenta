"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Volume2, RotateCcw } from "lucide-react";
import { speak } from "@/lib/speech";
import type { VocabWord } from "@/types";

interface FlashCardProps {
  word: VocabWord;
  onFlip?: (flipped: boolean) => void;
  forceFlipped?: boolean;
}

function HighlightedContext({ context, word }: { context: string; word: string }) {
  const lower = context.toLowerCase();
  const wordLower = word.toLowerCase();
  const idx = lower.indexOf(wordLower);
  if (idx === -1) return <span className="italic text-muted-foreground">«{context}»</span>;
  return (
    <span className="italic text-muted-foreground">
      «{context.slice(0, idx)}
      <mark className="bg-primary/30 text-primary rounded-sm not-italic px-0.5 mx-0.5">
        {context.slice(idx, idx + word.length)}
      </mark>
      {context.slice(idx + word.length)}»
    </span>
  );
}

export function FlashCard({ word, onFlip, forceFlipped }: FlashCardProps) {
  const [flipped, setFlipped] = useState(forceFlipped ?? false);
  // Sync to a controlled `forceFlipped` during render (React-recommended pattern —
  // avoids a setState-in-effect pass while keeping local flips between prop changes).
  const [prevForce, setPrevForce] = useState(forceFlipped);
  if (forceFlipped !== undefined && forceFlipped !== prevForce) {
    setPrevForce(forceFlipped);
    setFlipped(forceFlipped);
  }

  const handleFlip = () => {
    const next = !flipped;
    setFlipped(next);
    onFlip?.(next);
  };

  const listen = (e: React.MouseEvent) => {
    e.stopPropagation();
    void speak(word.word, { rate: 0.85 });
  };

  const isNew = word.repetitions === 0;
  const isMastered = word.interval >= 21;

  return (
    <div
      onClick={handleFlip}
      className="cursor-pointer w-full select-none"
      style={{ perspective: "1200px" }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === " " || e.key === "Enter")) { e.preventDefault(); handleFlip(); } }}
    >
      <motion.div
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.55, ease: [0.4, 0, 0.2, 1] }}
        style={{ transformStyle: "preserve-3d", position: "relative" }}
        className="w-full h-64 sm:h-72"
      >
        {/* ── Front ── */}
        <div
          className="absolute inset-0 bg-card border border-border rounded-2xl flex flex-col items-center justify-center p-8 text-center"
          style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
        >
          <div className="flex items-center gap-2 mb-1">
            {isNew && <span className="text-[10px] font-bold bg-primary/20 text-primary px-2 py-0.5 rounded-full">Новое</span>}
            {isMastered && <span className="text-[10px] font-bold bg-[#10B981]/20 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full">Выучено</span>}
            {word.part_of_speech && (
              <span className="text-[10px] text-muted-foreground bg-background px-2 py-0.5 rounded-full">{word.part_of_speech}</span>
            )}
          </div>

          <h3 className="text-4xl font-extrabold text-foreground mt-3 mb-2 tracking-tight">{word.word}</h3>

          {word.phonetic && (
            <p className="text-muted-foreground font-mono text-base mb-4">{word.phonetic}</p>
          )}

          <button
            onClick={listen}
            aria-label={`Послушать слово ${word.word}`}
            className="p-2.5 rounded-xl bg-background hover:bg-secondary border border-border hover:border-primary/40 text-muted-foreground hover:text-foreground transition-all"
          >
            <Volume2 className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-1.5 mt-5 text-muted-foreground text-xs">
            <RotateCcw className="w-3 h-3" />
            Пробел или нажми для перевода
          </div>
        </div>

        {/* ── Back ── */}
        <div
          className="absolute inset-0 rounded-2xl flex flex-col items-center justify-center p-8 text-center"
          style={{
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
            background: "linear-gradient(135deg, rgba(99,102,241,0.15) 0%, rgba(139,92,246,0.15) 100%)",
            border: "1px solid rgba(99,102,241,0.3)",
          }}
        >
          <p className="text-3xl font-extrabold text-foreground mb-3">{word.translation}</p>

          {word.context && (
            <div className="text-sm mb-4 max-w-xs leading-relaxed">
              <HighlightedContext context={word.context} word={word.word} />
            </div>
          )}

          {word.part_of_speech && (
            <span className="text-[10px] font-bold bg-secondary text-muted-foreground px-2.5 py-1 rounded-full uppercase tracking-wider">
              {word.part_of_speech}
            </span>
          )}

          <button
            onClick={listen}
            aria-label={`Послушать слово ${word.word}`}
            className="mt-4 p-2 rounded-xl bg-secondary hover:bg-secondary/70 text-muted-foreground hover:text-foreground transition-all"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
