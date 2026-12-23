"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Volume2 } from "lucide-react";
import { speak } from "@/lib/speech";
import type { VocabWord } from "@/types";

interface FlashCardProps {
  word: VocabWord;
  onFlip?: (flipped: boolean) => void;
  forceFlipped?: boolean;
}

const FACE = 'absolute inset-0 bg-tint-blue text-on-blue rounded-3xl flex flex-col items-center justify-center p-6 text-center'
const HIDE_BACK = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' } as const

function ListenButton({ word }: { word: string }) {
  return (
    <button onClick={(e) => { e.stopPropagation(); void speak(word, { rate: 0.85 }); }} aria-label={`Послушать слово ${word}`}
      className="absolute top-3 right-3 flex items-center justify-center rounded-xl">
      <Volume2 className="w-6 h-6" />
    </button>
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
        className="w-full h-80"
      >
        <div inert={flipped} className={FACE} style={HIDE_BACK}>
          <ListenButton word={word.word} />
          <h3 className="text-4xl text-foreground break-words max-w-full"><span className="marked">{word.word}</span></h3>
          {word.phonetic && <p className="font-ipa mt-2">{word.phonetic}</p>}
          {(isNew || isMastered) && <p className="text-sm mt-2">{isNew ? 'Новое слово' : 'Выучено'}</p>}
        </div>

        <div inert={!flipped} className={FACE} style={{ ...HIDE_BACK, transform: 'rotateY(180deg)' }}>
          <ListenButton word={word.word} />
          <p className="font-medium mb-1 break-words max-w-full">{word.word}</p>
          <p className="text-3xl font-bold text-foreground break-words max-w-full">{word.translation}</p>
          {word.context && <p className="mt-4 max-w-sm break-words">{word.context}</p>}
        </div>
      </motion.div>
    </div>
  );
}
