"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Home, Frown, Meh, Smile, Zap, PartyPopper, type LucideIcon } from "lucide-react";
import Link from "next/link";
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

const RATINGS: { rating: Rating; icon: LucideIcon; label: string; color: string; bg: string; key: string }[] = [
  { rating: 1, icon: Frown, label: "Забыл",  color: "#EF4444", bg: "#EF444415", key: "1" },
  { rating: 2, icon: Meh,   label: "Сложно", color: "#F97316", bg: "#F9731615", key: "2" },
  { rating: 3, icon: Smile, label: "Хорошо", color: "#6366F1", bg: "#6366F115", key: "3" },
  { rating: 4, icon: Zap,   label: "Легко",  color: "#10B981", bg: "#10B98115", key: "4" },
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
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center text-center py-6"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
        className="mb-4 w-20 h-20 rounded-3xl flex items-center justify-center bg-gradient-to-br from-[#6366F1]/20 to-[#8B5CF6]/20 border border-primary/30"
      >
        <PartyPopper className="w-10 h-10 text-primary" strokeWidth={1.5} />
      </motion.div>

      <h2 className="text-2xl font-extrabold text-foreground mb-1">Отличная работа!</h2>
      <p className="text-muted-foreground text-sm mb-6">Сессия повторения завершена</p>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 w-full max-w-xs mb-6">
        {[
          { label: "Всего", value: total, color: "#6366F1" },
          { label: "Хорошо знал", value: ratingCounts[3] + ratingCounts[4], color: "#10B981" },
          { label: "XP", value: `+${XP_REWARDS.FLASHCARD_SESSION}`, color: "#F59E0B" },
        ].map((s) => (
          <div key={s.label} className="bg-card border border-border rounded-xl p-3">
            <div className="text-xl font-extrabold" style={{ color: s.color }}>{s.value}</div>
            <div className="text-muted-foreground text-xs mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Rating breakdown */}
      <div className="flex gap-2 justify-center mb-6 w-full max-w-xs">
        {RATINGS.map((r) => (
          <div key={r.rating} className="flex-1 flex flex-col items-center gap-1">
            <div
              className="w-full py-1.5 rounded-lg text-xs font-bold text-center"
              style={{ backgroundColor: r.bg, color: r.color }}
            >
              {ratingCounts[r.rating] || 0}
            </div>
            <r.icon className="w-3 h-3 text-muted-foreground" strokeWidth={2} />
          </div>
        ))}
      </div>

      {/* Buttons */}
      <div className="flex flex-col gap-3 w-full max-w-xs">
        <button
          onClick={onExit}
          className="py-3 rounded-xl bg-primary-solid text-white text-sm font-bold"
        >
          К моим словам
        </button>
        <Link
          href="/dashboard"
          className="flex items-center justify-center gap-2 py-2 text-muted-foreground text-sm hover:text-foreground transition-colors"
        >
          <Home className="w-4 h-4" />
          На главную
        </Link>
      </div>
    </motion.div>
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
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <button
          onClick={onExit}
          className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Выйти
        </button>
        <div className="flex-1 h-1.5 bg-card rounded-full overflow-hidden">
          <motion.div
            animate={{ width: `${(currentIndex / words.length) * 100}%` }}
            transition={{ duration: 0.3 }}
            className="h-full bg-primary rounded-full"
          />
        </div>
        <span className="text-muted-foreground text-sm tabular-nums shrink-0">
          {currentIndex + 1} / {words.length}
        </span>
      </div>

      {/* Card */}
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

      {/* Rating buttons — appear after flip */}
      <div className="mt-5">
        <AnimatePresence>
          {flipped ? (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
            >
              <p className="text-center text-muted-foreground text-xs mb-3">
                Как хорошо ты знал это слово? <span className="text-muted-foreground">(клавиши 1–4)</span>
              </p>
              <div className="grid grid-cols-4 gap-2">
                {RATINGS.map((r) => (
                  <motion.button
                    key={r.rating}
                    whileHover={{ scale: 1.04, y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleRating(r.rating)}
                    disabled={saving}
                    className="flex flex-col items-center gap-1.5 py-3 rounded-xl border font-semibold text-sm transition-all disabled:opacity-50"
                    style={{
                      backgroundColor: r.bg,
                      borderColor: `${r.color}30`,
                      color: r.color,
                    }}
                  >
                    <r.icon className="w-5 h-5" strokeWidth={1.75} />
                    <span className="text-xs">{r.label}</span>
                    <span className="text-[10px] opacity-50">[{r.key}]</span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center"
            >
              <button
                onClick={() => setFlipped(true)}
                className="px-8 py-3 rounded-xl bg-card border border-border hover:border-primary/50 text-foreground text-sm font-semibold transition-all hover:scale-[1.02]"
              >
                Показать перевод ↓
              </button>
              <p className="text-muted-foreground text-xs mt-2">или нажми Пробел</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
