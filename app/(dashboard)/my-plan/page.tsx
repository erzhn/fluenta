'use client'
import { useState } from 'react'
import { Loader2, Sparkles, Check, Calendar } from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'
import { Spinner } from '@/components/ui/Spinner'
import { useProfile } from '@/components/ProfileProvider'
import { apiErrorMessage, postJSON } from '@/lib/api-client'
import { GOALS, normalizeGoal } from '@/lib/goals'
import { LEVELS, toLevel } from '@/lib/levels'

interface Week {
  week: number
  focus: string
  lessons: string[]
  vocabulary: string
  practice: string
  goal: string
}

interface SavedPlan { userId: string; weeks: Week[] }
const STORAGE_KEY = 'fluenta_plan'

function readPlan(userId: string | null): Week[] | null {
  try {
    const saved: SavedPlan | null = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    return saved && saved.userId === userId ? saved.weeks : null
  } catch {
    return null
  }
}

export default function MyPlanPage() {
  const { profileLoaded } = useProfile()
  return profileLoaded ? <Planner /> : <Spinner />
}

function Planner() {
  const { profile, userId } = useProfile()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [plan, setPlan] = useState<Week[] | null>(() => readPlan(userId))
  const [goal, setGoal] = useState(normalizeGoal(profile?.learning_goal))
  const [level, setLevel] = useState(toLevel(profile?.cefr_level))
  const [hoursPerWeek, setHoursPerWeek] = useState(3)

  async function generatePlan() {
    setLoading(true)
    setError('')
    try {
      const { plan: weeks } = await postJSON<{ plan: Week[] }>('/api/ai/generate-plan', { level, goal, hoursPerWeek })
      setPlan(weeks)
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ userId, weeks }))
    } catch (e) {
      setError(apiErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto pb-8">
      <PageHero title="Мой план обучения" icon={Calendar} accent="#0ea5e9" motif="bars"
        subtitle="AI создаст персональный план на месяц" />

      <div className="bg-card border border-border rounded-2xl p-5 mb-6 space-y-4">
        <div>
          <p className="text-muted-foreground text-sm mb-2">Текущий уровень</p>
          <div className="flex gap-2">
            {LEVELS.map(l => (
              <button key={l} onClick={() => setLevel(l)} aria-pressed={level === l}
                className={`px-3 py-2 rounded-xl text-sm font-medium transition-all border ${
                  level === l ? 'bg-primary-solid border-primary-solid text-white' : 'bg-card border-border text-muted-foreground hover:text-foreground'
                }`}>{l}</button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-muted-foreground text-sm mb-2">Цель</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {GOALS.map(g => (
              <button key={g.id} onClick={() => setGoal(g.id)} aria-pressed={goal === g.id}
                className={`py-2 px-3 rounded-xl text-sm transition-all border ${
                  goal === g.id ? 'bg-primary/20 border-primary/50 text-foreground' : 'bg-muted border-border text-muted-foreground hover:text-foreground'
                }`}>{g.label}</button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="hours" className="text-muted-foreground text-sm block mb-2">Часов в неделю: <span className="text-foreground font-bold">{hoursPerWeek}</span></label>
          <input id="hours" type="range" min={1} max={10} value={hoursPerWeek} onChange={e => setHoursPerWeek(Number(e.target.value))}
            className="w-full accent-[#6366f1]" />
        </div>
        <button onClick={generatePlan} disabled={loading}
          className="w-full py-3 bg-primary-solid hover:opacity-90 disabled:opacity-50 text-white font-semibold rounded-xl transition-colors">
          <span className="inline-flex items-center justify-center gap-2">{loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Создаю план...</> : <><Sparkles className="w-4 h-4" strokeWidth={1.75} /> Создать план с AI</>}</span>
        </button>
      </div>

      {error && <p role="alert" className="mb-6 px-4 py-3 rounded-xl bg-destructive/10 text-destructive text-sm">{error}</p>}

      {plan && (
        <div className="space-y-4">
          {plan.map((week) => (
            <div key={week.week} className="bg-card border border-border rounded-2xl p-5">
              <div className="flex items-center gap-3 mb-3">
                <span className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary font-bold text-sm">
                  {week.week}
                </span>
                <p className="text-foreground font-semibold">{week.focus}</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs mb-1">Уроки</p>
                  {week.lessons?.map((l, i) => <p key={i} className="text-muted-foreground">· {l}</p>)}
                </div>
                <div>
                  <p className="text-muted-foreground text-xs mb-1">Практика</p>
                  <p className="text-muted-foreground">{week.practice}</p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-muted-foreground text-xs mb-1">Цель недели</p>
                  <p className="text-primary flex items-start gap-1.5"><Check className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.5} /> {week.goal}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
