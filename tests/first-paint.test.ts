import { describe, expect, it } from 'vitest'
import { FIRST_PAINT_SCRIPT, guestListFits } from '@/lib/first-paint'

/** Выполняет скрипт так же, как браузер, и говорит, оставил ли он список на экране. */
function scriptKeepsList(cookie: string, search: string): boolean {
  const dataset: Record<string, string> = {}
  new Function('document', 'location', FIRST_PAINT_SCRIPT)({ cookie, documentElement: { dataset } }, { search })
  return !('wait' in dataset)
}

describe('список уроков до загрузки React', () => {
  it.each([
    ['гость', '', '', true],
    ['гость с другими cookie', 'theme=dark; sb-lang=ru', '', true],
    ['гость с меткой в адресе', '', '?utm_source=x&reopen=1', true],
    ['вошёл', 'sb-abc-auth-token=base64-xyz', '', false],
    ['вошёл, cookie разбита на части', 'theme=dark; sb-abc-auth-token.0=base64-xyz; sb-abc-auth-token.1=q', '', false],
    ['вышел, cookie пустая', 'sb-abc-auth-token=; theme=dark', '', true],
    ['ссылка на урок', '', '?open=a1-1-1', false],
    ['ссылка на модуль', '', '?utm_source=x&module=business', false],
  ])('%s', (_name, cookie, search, fits) => {
    expect(guestListFits(cookie, search)).toBe(fits)
    expect(scriptKeepsList(cookie, search)).toBe(fits)
  })
})
