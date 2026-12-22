import { SCENARIOS, type Scenario } from '@/lib/roleplay-scenarios'

export function ScenarioPicker({ onPick }: { onPick: (scenario: Scenario) => void }) {
  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 min-h-0">
      <div className="max-w-3xl mx-auto">
        <h2 className="text-2xl mb-3">Выбери сценарий</h2>
        <ul>
          {SCENARIOS.map((s) => (
            <li key={s.id} className="border-t border-border first:border-t-0">
              <button onClick={() => onPick(s)} className="w-full flex items-center gap-4 py-3.5 text-left hover:text-primary">
                <span className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center bg-tint-blue text-on-blue"><s.icon className="w-5 h-5" /></span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold">{s.title}</span>
                  <span className="block text-sm text-muted-foreground mt-0.5">{s.description}</span>
                </span>
                <span className="text-sm text-muted-foreground">{s.level}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
