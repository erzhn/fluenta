-- Одно слово в словаре ученика хранится один раз, без учёта регистра и пробелов по краям.
-- Запусти в Supabase: SQL Editor -> New query -> вставь файл целиком -> Run.
-- Повторный запуск безопасен.

BEGIN;

-- Из повторов остаётся запись с наибольшим прогрессом, при равном прогрессе самая старая.
DELETE FROM vocabulary
WHERE id IN (
  SELECT id FROM (
    SELECT id, row_number() OVER (
      PARTITION BY user_id, lower(btrim(word))
      ORDER BY repetitions DESC, last_reviewed DESC NULLS LAST, created_at
    ) AS copy
    FROM vocabulary
  ) ranked
  WHERE copy > 1
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_vocabulary_user_word
  ON vocabulary (user_id, lower(btrim(word)));

COMMIT;
