'use client'

import { scoreTone } from '@/lib/score'
import { useState } from 'react'
import { Check, PenLine, AlertTriangle, BookOpen, ChevronUp, ChevronDown } from 'lucide-react'

interface WritingError {
  original: string
  corrected: string
  category: string
  explanation: string
  severity: 'minor' | 'major'
}

export interface FeedbackData {
  overallScore: number
  correctedText: string
  summary: string
  errors: WritingError[]
  patterns: string[]
  positives: string[]
  recommendation: string
}

function renderHighlightedText(
  text: string,
  errors: { original: string; corrected: string; explanation: string; severity: 'minor' | 'major' }[]
) {
  if (!errors.length) return <p className="text-foreground leading-relaxed">{text}</p>

  let result = text
  const parts: Array<{ text: string; error?: { corrected: string; explanation: string; severity: string } }> = []

  errors.forEach(err => {
    const idx = result.indexOf(err.original)
    if (idx === -1) return
    if (idx > 0) parts.push({ text: result.slice(0, idx) })
    parts.push({ text: err.original, error: { corrected: err.corrected, explanation: err.explanation, severity: err.severity } })
    result = result.slice(idx + err.original.length)
  })
  if (result) parts.push({ text: result })

  return (
    <p className="text-foreground leading-relaxed">
      {parts.map((part, i) => part.error ? (
        <span key={i} className="group relative inline">
          <span className={`border-b-2 cursor-help ${part.error.severity === 'major' ? 'text-destructive' : 'text-warning'}`}>
            {part.text}
          </span>
          <span className="absolute bottom-full left-0 mb-1 hidden group-hover:block z-10 w-64 bg-card rounded-xl p-3 text-sm">
            <span className="flex items-center gap-1 font-semibold text-primary mb-1"><Check className="w-3.5 h-3.5" strokeWidth={2.5} /> {part.error.corrected}</span>
            <span className="text-muted-foreground">{part.error.explanation}</span>
          </span>
        </span>
      ) : (
        <span key={i}>{part.text}</span>
      ))}
    </p>
  )
}

export function WritingFeedback({ data, originalText }: { data: FeedbackData; originalText?: string }) {
  const [showHighlight, setShowHighlight] = useState(true)

  return (
    <div className="space-y-4">
      {/* Оценка */}
      <div className="flex items-center gap-4 p-4 bg-card rounded-3xl">
        <div className={`text-4xl font-bold ${scoreTone(data.overallScore, 80, 60)}`}>
          {data.overallScore}
        </div>
        <div>
          <p className="text-foreground font-semibold">из 100</p>
          <p className="text-muted-foreground text-sm">{data.summary}</p>
        </div>
      </div>

      {/* Ошибки в тексте — inline highlighting */}
      {originalText && data.errors?.length > 0 && (
        <div className="bg-card rounded-3xl overflow-hidden">
          <button
            onClick={() => setShowHighlight(v => !v)}
            className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-foreground hover:bg-secondary/70 transition-colors"
          >
            <span className="inline-flex items-center gap-1.5"><PenLine className="w-4 h-4" strokeWidth={1.75} /> Разбор ошибок в тексте</span>
            <span className="inline-flex items-center gap-1 text-muted-foreground text-sm">{showHighlight ? <><ChevronUp className="w-3.5 h-3.5" /> Свернуть</> : <><ChevronDown className="w-3.5 h-3.5" /> Развернуть</>}</span>
          </button>
          {showHighlight && (
            <div className="px-4 pb-4 text-sm leading-loose">
              {renderHighlightedText(originalText, data.errors)}
              <p className="text-muted-foreground text-sm mt-2">
                <span className="border-b-2 border-red-400 text-destructive">красное</span> — серьёзная ошибка &nbsp;
                <span className="border-b-2 border-yellow-400 text-warning">жёлтое</span> — незначительная · наведи мышь для пояснения
              </p>
            </div>
          )}
        </div>
      )}

      {/* Паттерны ошибок */}
      {data.patterns?.length > 0 && (
        <div className="p-4 bg-tint-coral rounded-2xl">
          <p className="text-destructive font-semibold text-sm mb-2 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" strokeWidth={2} /> Частые ошибки</p>
          {data.patterns.map((p, i) => <p key={i} className="text-muted-foreground text-sm">· {p}</p>)}
        </div>
      )}

      {/* Что хорошо */}
      {data.positives?.length > 0 && (
        <div className="p-4 bg-tint-green rounded-2xl">
          <p className="text-success font-semibold text-sm mb-2 flex items-center gap-1.5"><Check className="w-4 h-4" strokeWidth={2.5} /> Что хорошо</p>
          {data.positives.map((p, i) => <p key={i} className="text-muted-foreground text-sm">· {p}</p>)}
        </div>
      )}

      {/* Детальный разбор ошибок */}
      {data.errors?.length > 0 && (
        <div>
          <p className="text-foreground font-semibold text-sm mb-2">Разбор ошибок</p>
          <div className="space-y-2">
            {data.errors.map((err, i) => (
              <div key={i} className={`p-4 rounded-xl ${err.severity === 'major' ? 'bg-tint-coral' : 'bg-tint-yellow'}`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-sm px-2 py-0.5 rounded-full ${err.severity === 'major' ? 'bg-tint-coral text-destructive' : 'bg-tint-yellow text-warning'}`}>
                    {err.category}
                  </span>
                </div>
                <p className="text-sm mb-1"><span className="text-destructive line-through">{err.original}</span> → <span className="text-success font-medium">{err.corrected}</span></p>
                <p className="text-muted-foreground text-sm">{err.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Рекомендация */}
      {data.recommendation && (
        <div className="p-4 bg-tint-blue rounded-2xl">
          <p className="text-primary font-semibold text-sm mb-1 flex items-center gap-1.5"><BookOpen className="w-4 h-4" strokeWidth={1.75} /> Рекомендация</p>
          <p className="text-muted-foreground text-sm">{data.recommendation}</p>
        </div>
      )}
    </div>
  );
}
