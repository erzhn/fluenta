// Список уроков приходит готовым в HTML и рассчитан на гостя. Вошедшему он показал бы чужой прогресс,
// а тому, кто открыл ссылку на урок или модуль, не тот экран: они ждут загрузки.
const SESSION_COOKIE = /(?:^|; )sb-[^=;]+-auth-token(?:\.\d+)?=[^;]/
const DEEP_LINK = /[?&](?:open|module)=/

export const guestListFits = (cookie: string, search: string) => !SESSION_COOKIE.test(cookie) && !DEEP_LINK.test(search)

/** То же правило для скрипта, который работает до загрузки React. Стили под data-wait лежат в globals.css. */
export const FIRST_PAINT_SCRIPT =
  `if(${SESSION_COOKIE}.test(document.cookie)||${DEEP_LINK}.test(location.search))document.documentElement.dataset.wait=''`
