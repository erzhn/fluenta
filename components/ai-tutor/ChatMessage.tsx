"use client";

import { motion } from "framer-motion";
import { BookmarkPlus, Check, GraduationCap, Lightbulb, Mic } from "lucide-react";
import type { Message } from "@/types";

interface ChatMessageProps {
  message: Message;
  isSaved: (word: string) => boolean;
  onToggleWord: (word: string, translation: string) => void;
}

// Parse vocab patterns: VOCAB: 'word' = 'translation' — description
function extractVocab(text: string): Array<{ word: string; translation: string }> {
  const regex = /VOCAB:\s*['"]([^'"]+)['"]\s*=\s*['"]([^'"]+)['"]/gi;
  const items: Array<{ word: string; translation: string }> = [];
  let match;
  while ((match = regex.exec(text)) !== null) {
    items.push({ word: match[1], translation: match[2] });
  }
  return items;
}

// Render text with lightweight highlighting
function MessageText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        // Russian explanation line
        if (line.startsWith("RU:")) {
          return (
            <div
              key={i}
              className="flex items-start gap-1.5 bg-secondary rounded-lg px-2.5 py-1.5 text-muted-foreground text-xs italic"
            >
              <span className="font-semibold not-italic text-primary">RU</span>
              <span>{line.slice(3).trim()}</span>
            </div>
          );
        }
        // Vocabulary highlight line
        if (/^VOCAB:/i.test(line.trim())) {
          return (
            <div
              key={i}
              className="flex items-start gap-1.5 bg-[#F59E0B]/10 border border-[#F59E0B]/25 rounded-lg px-2.5 py-1.5 text-sm"
            >
              <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" strokeWidth={1.75} />
              <span>{line.replace(/^\s*VOCAB:\s*/i, "")}</span>
            </div>
          );
        }
        // Pronunciation tip
        if (/^PRON:/i.test(line.trim())) {
          return (
            <div
              key={i}
              className="flex items-start gap-1.5 bg-primary/10 border border-primary/25 rounded-lg px-2.5 py-1.5 text-sm"
            >
              <Mic className="w-4 h-4 shrink-0 mt-0.5 text-primary" strokeWidth={1.75} />
              <span>{line.replace(/^\s*PRON:\s*/i, "")}</span>
            </div>
          );
        }
        // Empty line
        if (line.trim() === "") {
          return <div key={i} className="h-1" />;
        }
        return (
          <p key={i} className="text-sm leading-relaxed">
            {line}
          </p>
        );
      })}
    </div>
  );
}

export function ChatMessage({ message, isSaved, onToggleWord }: ChatMessageProps) {
  const isUser = message.role === "user";
  const vocabItems = !isUser ? extractVocab(message.content) : [];

  const time = new Date(message.timestamp).toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      {/* Avatar */}
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-sm font-bold select-none ${
          isUser
            ? "bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] text-white"
            : "bg-gradient-to-br from-[#6366F1]/20 to-[#8B5CF6]/20 border border-primary/30 text-primary"
        }`}
      >
        {isUser ? "Ты" : <GraduationCap className="w-4 h-4" strokeWidth={1.75} />}
      </div>

      <div className={`max-w-[78%] flex flex-col gap-1 ${isUser ? "items-end" : "items-start"}`}>
        {/* Sender label */}
        <div className={`text-[11px] font-medium ${isUser ? "text-muted-foreground" : "text-primary"}`}>
          {isUser ? "Ты" : "Zhan"}
        </div>

        {/* Bubble */}
        <div
          className={`rounded-2xl px-4 py-3 text-sm ${
            isUser
              ? "bg-primary-solid text-white rounded-tr-sm"
              : "bg-card border border-border text-foreground rounded-tl-sm"
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
          ) : (
            <MessageText text={message.content} />
          )}
        </div>

        {/* Vocabulary save buttons */}
        {vocabItems.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-1">
            {vocabItems.map(({ word, translation }) => (
              <motion.button
                key={word}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={() => onToggleWord(word, translation)}
                aria-pressed={isSaved(word)}
                className={`flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-full border transition-all ${
                  isSaved(word)
                    ? "border-[#10B981]/40 bg-[#10B981]/10 text-emerald-600 dark:text-emerald-400"
                    : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-primary"
                }`}
              >
                {isSaved(word) ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <BookmarkPlus className="w-3 h-3" />
                )}
                {isSaved(word) ? "Сохранено" : `Сохранить «${word}»`}
              </motion.button>
            ))}
          </div>
        )}

        {/* Timestamp */}
        <div className="text-[10px] text-muted-foreground px-1">{time}</div>
      </div>
    </motion.div>
  );
}
