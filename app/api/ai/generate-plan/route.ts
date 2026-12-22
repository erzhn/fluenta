import { aiRoute, askJSON, HttpError, level } from '@/lib/server/ai'
import { GOAL_PROMPTS, isGoal } from '@/lib/goals'

export const POST = aiRoute(async (body) => {
  const lvl = level(body)
  if (!isGoal(body.goal)) throw new HttpError(400, 'Invalid goal')
  const goal = GOAL_PROMPTS[body.goal]
  const hours = Number(body.hoursPerWeek)
  if (!Number.isInteger(hours) || hours < 1 || hours > 10) throw new HttpError(400, 'Invalid hoursPerWeek')

  return askJSON([
    { role: 'system', content: 'You are an English teacher. Return valid JSON only. No markdown.' },
    { role: 'user', content: `Create a 4-week English study plan for a ${lvl} level student.
Goal: ${goal}
Available time: ${hours} hours per week.

Return a JSON object with exactly 4 weeks:
{"plan":[{"week":1,"focus":"Название темы недели","lessons":["Урок 1","Урок 2","Урок 3"],"vocabulary":"5-8 конкретных слов через запятую","practice":"Конкретное задание для практики","goal":"Что должен уметь к концу недели"}]}

Make it specific to ${lvl} level and the goal. All text in Russian except English words to learn.` },
  ], ['plan'], { maxTokens: 1600, temperature: 0.7 })
})
