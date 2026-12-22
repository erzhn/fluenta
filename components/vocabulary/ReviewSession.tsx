"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Check, Hourglass, RotateCcw, Zap, type LucideIcon } from "lucide-react";
import { Progress } from "@/components/ui/Progress";
import { Zhan } from "@/components/Zhan";
import { count, WORDS } from "@/lib/plural";
import { FlashCard } from "./FlashCard";
import { toast } from "@/components/ui/Toast";
import { reviewWord } from "@/lib/user-words";
import { XP_REWARDS } from "@/lib/xp";
import type { VocabWord } from "@/types";
import type { Rating } from "@/lib/srs";

interface ReviewSessionProps {
  words: VocabWord[];
  onComplete: () => void;
  onExit: () => void;
}

const RATINGS: { rating: Rating; icon: LucideIcon; label: string }[] = [
  { rating: 1, icon: RotateCcw, label: "Забыл" },
  { rating: 2, icon: Hourglass, label: "Сложно" },
  { rating: 3, icon: Check, label: "Хорошо" },
  { rating: 4, icon: Zap, label: "Легко" },
];

// ─── Session Complete ─────────────────────────────────────────────────────────
function SessionComplete({
  total, ratingCounts, onExit,
}: {
  total: number;
  ratingCounts: Record<Rating, number>;
  onExit: () => void;
}) {
  return (
    <div className="anim-up bg-tint-green text-on-green rounded-3xl p-8 text-center">
      <Zhan className="w-14 mx-auto mb-5" />
      <h2 className="text-foreground text-[28px] leading-tight">Отличная работа!</h2>
      <p className="mt-1.5">
        Повторено: {count(total, WORDS)}, из них хорошо помнишь {ratingCounts[3] + ratingCounts[4]}
      </p>
      <p className="text-foreground font-semibold mt-1">+{XP_REWARDS.FLASHCARD_SESSION} XP</p>
      <button onClick={onExit} className="btn-violet w-full sm:w-auto mt-6">К моим словам</button>
    </div>
  );
}

// ─── Review Session ───────────────────────────────────────────────────────────
export function ReviewSession({ words, onComplete, onExit }: ReviewSessionProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratingCounts, setRatingCounts] = useState<Record<Rating, number>>({ 1: 0, 2: 0, 3: 0, 4: 0 });
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const currentWord = words[currentIndex];
  const isLast = currentIndex === words.length - 1;

  const handleRating = useCallback(async (rating: Rating) => {
    if (!flipped || saving) return;
    setSaving(true);

    try {
      await reviewWord(currentWord, rating);
    } catch (error) {
      console.error("[review]", error);
      toast("Оценка не сохранилась. Проверь интернет и нажми ещё раз.", "error");
      setSaving(false);
      return;
    }

    setRatingCounts((prev) => ({ ...prev, [rating]: prev[rating] + 1 }));
    if (isLast) {
      setDone(true);
      onComplete();
    } else {
      setCurrentIndex((i) => i + 1);
      setFlipped(false);
    }
    setSaving(false);
  }, [flipped, saving, currentWord, isLast, onComplete]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // На кнопках пробел и Enter должны нажимать саму кнопку.
      if ((e.key === " " || e.key === "Enter") && !(e.target as HTMLElement).closest("button, a, [role=button]")) {
        e.preventDefault();
        setFlipped(true);
      }
      if (flipped && ["1","2","3","4"].includes(e.key)) {
        handleRating(parseInt(e.key) as Rating);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [flipped, handleRating]);

  if (done) {
    return (
      <SessionComplete
        total={words.length}
        ratingCounts={ratingCounts}
        onExit={onExit}
      />
    );
  }

  if (!currentWord) return null;

  return (
    <div>
      <div className="flex items-center mb-4">
        <button onClick={onExit} aria-label="Закончить повторение" className="-ml-2.5 flex items-center justify-center rounded-xl hover:bg-card">
          <ArrowLeft className="w-6 h-6" />
        </button>
        <h2 className="flex-1 text-xl text-center pr-8">Повторение</h2>
      </div>
      <Progress value={currentIndex / words.length} label="Повторено слов" track="bg-card" />
      <p className="text-sm text-muted-foreground mt-2.5 mb-4">{currentIndex + 1} из {words.length}</p>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentWord.id}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          transition={{ duration: 0.2 }}
        >
          <FlashCard word={currentWord} forceFlipped={flipped} onFlip={setFlipped} />
        </motion.div>
      </AnimatePresence>

      <div className="mt-4">
        {flipped ? (
          <>
            <div className="grid grid-cols-4 gap-2">
              {RATINGS.map((r) => (
                <button key={r.rating} onClick={() => handleRating(r.rating)} disabled={saving}
                  className="flex flex-col items-center gap-1.5 py-4 rounded-2xl bg-card hover:bg-secondary text-sm font-medium transition-colors disabled:opacity-60">
                  <r.icon className="w-5 h-5" />{r.label}
                </button>
              ))}
            </div>
            <p className="hidden md:block text-center text-sm text-muted-foreground mt-3">Можно нажимать клавиши 1–4</p>
          </>
        ) : (
          <button onClick={() => setFlipped(true)} className="btn-violet w-full">Показать перевод</button>
        )}
      </div>
    </div>
  );
}
