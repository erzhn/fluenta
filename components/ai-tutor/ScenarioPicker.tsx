import { SCENARIOS, type Scenario } from '@/lib/roleplay-scenarios'

export function ScenarioPicker({ onPick }: { onPick: (scenario: Scenario) => void }) {
  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 min-h-0">
      <h2 className="text-foreground font-semibold mb-4">Выбери сценарий</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {SCENARIOS.map((s) => (
          <button key={s.id} onClick={() => onPick(s)}
            className="p-4 bg-card border border-border rounded-2xl text-left hover:border-primary/40 transition-colors">
            <span className="mb-2.5 w-11 h-11 rounded-xl flex items-center justify-center bg-primary/10 border border-primary/20">
              <s.icon className="w-5 h-5 text-primary" strokeWidth={1.75} />
            </span>
            <span className="block text-foreground text-sm font-medium">{s.title}</span>
            <span className="block text-muted-foreground text-xs mt-1">{s.description}</span>
            <span className="inline-block mt-2 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{s.level}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
