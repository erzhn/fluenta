import { LEVELS, type Level } from './levels'

export interface TestQuestion { q: string; o: string[]; a: string; lvl: Level }

export const QUESTIONS_PER_LEVEL = 4
/** Сколько верных ответов из QUESTIONS_PER_LEVEL подтверждают уровень. */
const PASS_COUNT = 3

function sample<T>(items: readonly T[], n: number): T[] {
  const pool = [...items]
  return Array.from({ length: n }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
}

/** Поровну вопросов каждого уровня, от простых к сложным. */
export function pickQuestions(): TestQuestion[] {
  return LEVELS.flatMap((lvl) => sample(QUESTIONS.filter((q) => q.lvl === lvl), QUESTIONS_PER_LEVEL))
}

/** Самый высокий уровень, до которого включительно подтверждены все предыдущие. */
export function resultLevel(questions: readonly TestQuestion[], answers: readonly boolean[]): Level {
  let result: Level = 'A1'
  for (const level of LEVELS) {
    const correct = questions.filter((q, i) => q.lvl === level && answers[i]).length
    if (correct < PASS_COUNT) break
    result = level
  }
  return result
}

export const QUESTIONS: TestQuestion[] = [
  // ── A1 (20) ──
  { q: 'She ___ a teacher.', o: ['is', 'are', 'am', 'be'], a: 'is', lvl: 'A1' },
  { q: 'I ___ got two sisters.', o: ['have', 'has', 'am', 'do'], a: 'have', lvl: 'A1' },
  { q: 'They ___ playing football now.', o: ['is', 'am', 'are', 'be'], a: 'are', lvl: 'A1' },
  { q: 'Did you ___ the film last night?', o: ['see', 'saw', 'seen', 'seeing'], a: 'see', lvl: 'A1' },
  { q: 'He ___ to school every day.', o: ['go', 'goes', 'going', 'gone'], a: 'goes', lvl: 'A1' },
  { q: 'I ___ born in 1998.', o: ['was', 'were', 'am', 'be'], a: 'was', lvl: 'A1' },
  { q: 'There ___ three books on the table.', o: ['is', 'are', 'am', 'has'], a: 'are', lvl: 'A1' },
  { q: '___ you like coffee?', o: ['Do', 'Does', 'Are', 'Is'], a: 'Do', lvl: 'A1' },
  { q: 'She ___ like fish.', o: ["don't", "doesn't", "isn't", "aren't"], a: "doesn't", lvl: 'A1' },
  { q: 'I have two ___.', o: ['childs', 'childrens', 'children', 'child'], a: 'children', lvl: 'A1' },
  { q: 'He ___ TV every evening.', o: ['watch', 'watches', 'watching', 'is watch'], a: 'watches', lvl: 'A1' },
  { q: 'What time ___ it now?', o: ['is', 'are', 'am', 'be'], a: 'is', lvl: 'A1' },
  { q: 'Look! She ___ a red dress.', o: ['wear', 'wears', 'is wearing', 'wore'], a: 'is wearing', lvl: 'A1' },
  { q: '___ your father a doctor?', o: ['Is', 'Are', 'Am', 'Be'], a: 'Is', lvl: 'A1' },
  { q: 'We ___ in a flat near the park.', o: ['live', 'lives', 'living', 'is living'], a: 'live', lvl: 'A1' },
  { q: 'The cat ___ on the mat.', o: ['sit', 'sits', 'sitting', 'are sitting'], a: 'sits', lvl: 'A1' },
  { q: 'I ___ twelve years old.', o: ['am', 'is', 'are', 'be'], a: 'am', lvl: 'A1' },
  { q: 'She has ___ umbrella.', o: ['a', 'an', 'any', '—'], a: 'an', lvl: 'A1' },
  { q: 'She can ___ very fast.', o: ['run', 'runs', 'running', 'ran'], a: 'run', lvl: 'A1' },
  { q: '___ is your name?', o: ['What', 'Who', 'Where', 'Which'], a: 'What', lvl: 'A1' },

  // ── A2 (20) ──
  { q: 'I ___ here since 2020.', o: ['live', 'lived', 'have lived', 'was living'], a: 'have lived', lvl: 'A2' },
  { q: 'If it rains, I ___ stay home.', o: ['will', 'am', 'did', 'have'], a: 'will', lvl: 'A2' },
  { q: 'She used to ___ in Paris.', o: ['live', 'lived', 'living', 'lives'], a: 'live', lvl: 'A2' },
  { q: 'The book was ___ by Tolstoy.', o: ['wrote', 'writing', 'written', 'write'], a: 'written', lvl: 'A2' },
  { q: "I've been waiting ___ two hours.", o: ['since', 'for', 'during', 'from'], a: 'for', lvl: 'A2' },
  { q: 'Have you ___ eaten sushi?', o: ['ever', 'ago', 'since', 'yet'], a: 'ever', lvl: 'A2' },
  { q: "She ___ be at home — her car is there.", o: ['must', "can't", 'is', 'has'], a: 'must', lvl: 'A2' },
  { q: 'I ___ to London last year.', o: ['have gone', 'went', 'go', 'am going'], a: 'went', lvl: 'A2' },
  { q: "He's taller ___ his brother.", o: ['than', 'then', 'that', 'as'], a: 'than', lvl: 'A2' },
  { q: 'Could you ___ me the salt?', o: ['pass', 'to pass', 'passing', 'passed'], a: 'pass', lvl: 'A2' },
  { q: 'She ___ working when I called.', o: ['is', 'was', 'has been', 'were'], a: 'was', lvl: 'A2' },
  { q: "I've already ___ my homework.", o: ['do', 'did', 'done', 'doing'], a: 'done', lvl: 'A2' },
  { q: "We're going ___ France next summer.", o: ['to', 'in', 'at', 'on'], a: 'to', lvl: 'A2' },
  { q: 'He ___ play tennis very well.', o: ['can', 'is', 'are', 'has'], a: 'can', lvl: 'A2' },
  { q: "I don't know ___ to do.", o: ['what', 'how', 'which', 'where'], a: 'what', lvl: 'A2' },
  { q: "She hasn't phoned me ___.", o: ['already', 'yet', 'still', 'ever'], a: 'yet', lvl: 'A2' },
  { q: '___ oldest building in town is the church.', o: ['A', 'An', 'The', '—'], a: 'The', lvl: 'A2' },
  { q: 'They ___ football when it started to rain.', o: ['are playing', 'were playing', 'have played', 'play'], a: 'were playing', lvl: 'A2' },
  { q: 'He ___ me he was tired.', o: ['said', 'told', 'spoke', 'talked'], a: 'told', lvl: 'A2' },
  { q: "There isn't ___ milk in the fridge.", o: ['a', 'many', 'some', 'any'], a: 'any', lvl: 'A2' },

  // ── B1 (20) ──
  { q: 'When I arrived, she ___ already left.', o: ['has', 'had', 'was', 'did'], a: 'had', lvl: 'B1' },
  { q: 'He promised he ___ call me the next day.', o: ['will be', 'would', 'has', 'is'], a: 'would', lvl: 'B1' },
  { q: 'If I ___ rich, I would travel the world.', o: ['am', 'would be', 'were', 'will be'], a: 'were', lvl: 'B1' },
  { q: 'The package ___ delivered tomorrow.', o: ['will', 'will be', 'has been', 'was'], a: 'will be', lvl: 'B1' },
  { q: 'I wish I ___ speak Japanese.', o: ['can', 'could', 'would', 'will'], a: 'could', lvl: 'B1' },
  { q: "I'm angry with you. You ___ have told me the truth!", o: ['should', 'will', 'must', 'can'], a: 'should', lvl: 'B1' },
  { q: 'He asked me where ___.', o: ['did I live', 'I lived', 'lived I', 'do I live'], a: 'I lived', lvl: 'B1' },
  { q: 'This bridge ___ in 1850.', o: ['built', 'was built', 'has built', 'builds'], a: 'was built', lvl: 'B1' },
  { q: 'I ___ for three hours when she finally called.', o: ['waited', 'was waiting', 'had been waiting', 'have waited'], a: 'had been waiting', lvl: 'B1' },
  { q: 'He denied ___ the money.', o: ['take', 'to take', 'taking', 'took'], a: 'taking', lvl: 'B1' },
  { q: 'The letter had been sent ___ she arrived.', o: ['during', 'before', 'until', 'while'], a: 'before', lvl: 'B1' },
  { q: 'No sooner ___ I sat down than the phone rang.', o: ['had', 'did', 'was', 'have'], a: 'had', lvl: 'B1' },
  { q: 'She suggested ___ to the cinema.', o: ['go', 'to go', 'going', 'went'], a: 'going', lvl: 'B1' },
  { q: "It's time we ___ home.", o: ['go', 'went', 'have gone', 'going'], a: 'went', lvl: 'B1' },
  { q: 'Despite ___ tired, she finished the project.', o: ['be', 'being', 'been', 'was'], a: 'being', lvl: 'B1' },
  { q: 'He ___ rather not discuss it.', o: ['would', 'will', 'could', 'should'], a: 'would', lvl: 'B1' },
  { q: 'They made him ___ the report again.', o: ['rewrite', 'to rewrite', 'rewriting', 'rewrote'], a: 'rewrite', lvl: 'B1' },
  { q: "I'm used to ___ early.", o: ['wake', 'waking', 'woken', 'woke'], a: 'waking', lvl: 'B1' },
  { q: 'By next year, I ___ here for a decade.', o: ['will live', 'will have lived', 'live', 'have lived'], a: 'will have lived', lvl: 'B1' },
  { q: 'The more you practice, ___ better you get.', o: ['a', 'the', '—', 'an'], a: 'the', lvl: 'B1' },

  // ── B2 (20) ──
  { q: 'Not only ___ she arrive late, but she forgot her bag.', o: ['did', 'was', 'has', 'had'], a: 'did', lvl: 'B2' },
  { q: 'She should ___ told me earlier.', o: ['have', 'has', 'had', 'be'], a: 'have', lvl: 'B2' },
  { q: 'It was John ___ called me, not Peter.', o: ['who', 'which', 'whose', 'whom'], a: 'who', lvl: 'B2' },
  { q: 'Having ___ the report, she sent it immediately.', o: ['finish', 'finishing', 'finished', 'finishes'], a: 'finished', lvl: 'B2' },
  { q: 'Never ___ I seen such a beautiful sunset.', o: ['have', 'has', 'did', 'was'], a: 'have', lvl: 'B2' },
  { q: 'He must ___ left already — his coat is gone.', o: ['have', 'has', 'had', 'be'], a: 'have', lvl: 'B2' },
  { q: 'My sister, ___ lives in Paris, is a doctor.', o: ['who', 'which', 'that', 'whose'], a: 'who', lvl: 'B2' },
  { q: "I couldn't ___ done it without your help.", o: ['have', 'has', 'had', 'be'], a: 'have', lvl: 'B2' },
  { q: 'Were I in your position, I ___ think carefully.', o: ['will', 'would', 'did', 'am'], a: 'would', lvl: 'B2' },
  { q: 'The report needs to be ___ by Friday.', o: ['submit', 'submitting', 'submitted', 'submission'], a: 'submitted', lvl: 'B2' },
  { q: 'It is high time we ___ a decision.', o: ['make', 'made', 'have made', 'making'], a: 'made', lvl: 'B2' },
  { q: 'She ___ that she had never met him before.', o: ['told', 'said', 'spoke', 'talked'], a: 'said', lvl: 'B2' },
  { q: 'Seldom ___ I meet someone so talented.', o: ['do', 'have', 'does', 'had'], a: 'do', lvl: 'B2' },
  { q: 'The results, ___ were unexpected, changed everything.', o: ['that', 'who', 'which', 'whose'], a: 'which', lvl: 'B2' },
  { q: '___ to popular belief, most sharks are harmless.', o: ['Contrary', 'According', 'Due', 'Owing'], a: 'Contrary', lvl: 'B2' },
  { q: 'No sooner had he left ___ it started raining.', o: ['than', 'when', 'that', 'as'], a: 'than', lvl: 'B2' },
  { q: 'He is said ___ in three languages.', o: ['to speak', 'that he speaks', 'speaking', 'speak'], a: 'to speak', lvl: 'B2' },
  { q: 'The project was ___ due to lack of funds.', o: ['called off', 'called on', 'called out', 'called up'], a: 'called off', lvl: 'B2' },
  { q: '___ have been better to phone first.', o: ['It would', 'There would', 'It should have', 'It would have'], a: 'It would', lvl: 'B2' },
  { q: "I'd rather you ___ smoke in here.", o: ["don't", "didn't", "won't", 'not'], a: "didn't", lvl: 'B2' },

  // ── C1 (20) ──
  { q: 'Had I ___ about the problem, I would have helped.', o: ['know', 'knew', 'known', 'knowing'], a: 'known', lvl: 'C1' },
  { q: 'It is essential that he ___ present at the meeting.', o: ['is', 'be', 'was', 'will be'], a: 'be', lvl: 'C1' },
  { q: 'The rapid ___ of technology has changed communication.', o: ['develop', 'developed', 'developer', 'development'], a: 'development', lvl: 'C1' },
  { q: 'Not until he arrived ___ we start.', o: ['did', 'had', 'was', 'were'], a: 'did', lvl: 'C1' },
  { q: 'She suggested ___ the meeting to next week.', o: ['postpone', 'to postpone', 'postponing', 'postponed'], a: 'postponing', lvl: 'C1' },
  { q: 'But ___ your help, I couldn\'t have finished.', o: ['for', 'with', 'by', 'from'], a: 'for', lvl: 'C1' },
  { q: '___ it not for modern medicine, many lives would be lost.', o: ['Were', 'Was', 'Had', 'Should'], a: 'Were', lvl: 'C1' },
  { q: 'The findings lend ___ to the theory.', o: ['credence', 'trust', 'proof', 'belief'], a: 'credence', lvl: 'C1' },
  { q: 'This phenomenon ___ to broader questions of inequality.', o: ['speaks', 'says', 'discusses', 'tells'], a: 'speaks', lvl: 'C1' },
  { q: 'He is known to ___ a difficult childhood.', o: ['have had', 'had had', 'have', 'has'], a: 'have had', lvl: 'C1' },
  { q: 'The legislation was enacted ___ considerable opposition.', o: ['despite', 'although', 'however', 'nevertheless'], a: 'despite', lvl: 'C1' },
  { q: 'Should you ___ any assistance, do not hesitate to call.', o: ['require', 'required', 'requiring', 'have required'], a: 'require', lvl: 'C1' },
  { q: 'The paper ___ to have been peer-reviewed before publication.', o: ['is said', 'says', 'was saying', 'said'], a: 'is said', lvl: 'C1' },
  { q: '___ to the data, inequality has widened significantly.', o: ['According', 'Contrary', 'Owing', 'Referring'], a: 'According', lvl: 'C1' },
  { q: 'He spoke with such ___ that everyone was convinced.', o: ['conviction', 'convince', 'convincing', 'convinced'], a: 'conviction', lvl: 'C1' },
  { q: 'The policy was designed to ___ social mobility.', o: ['foster', 'found', 'force', 'forward'], a: 'foster', lvl: 'C1' },
  { q: 'There is little doubt ___ climate change is accelerating.', o: ['what', 'that', 'which', 'of'], a: 'that', lvl: 'C1' },
  { q: 'She is ___ with having pioneered the technique.', o: ['credited', 'crediting', 'credit', 'creditable'], a: 'credited', lvl: 'C1' },
  { q: 'The results ran ___ to all our predictions.', o: ['counter', 'versus', 'opposite', 'against'], a: 'counter', lvl: 'C1' },
  { q: '___ the complexity of the issue, a quick solution seems unlikely.', o: ['Given', 'Despite', 'Although', 'However'], a: 'Given', lvl: 'C1' },
]
