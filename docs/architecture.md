# Memora — архітектура (поточний стан коду)

Оновлено: 2026-12-03, пачка 12 (квота письма/говоріння в лічильниках, атомарна оцінка, глибокий частотний список,
тест узгодженості SQL↔TS); до того — пачки 9 (хардненінг) і 10 (анімації). Цільовий продукт описано в
`product.md`, план робіт — у `roadmap.md`.

## Стек
Next.js 16 (App Router, server components, server actions) · React 19 · TypeScript ·
Tailwind v4 · Supabase (Auth + Postgres + RLS) · `ts-fsrs` 6 · Vitest · Playwright
(smoke). Хостинг: Vercel Hobby (`main` = прод, гілки = preview). Supabase Free,
project `whqfpktgwwctqhqvsoqm`. Preview і прод ділять одну БД.

## Маршрути
| URL | Що | Файл |
|---|---|---|
| `/` | Лендінг (статичний); залогіненим замість «Хочу доступ» показує «Відкрити Memora» | `src/app/page.tsx`, `components/memora/landing/*` |
| `/app` | Практика (черга на сьогодні) | `src/app/app/page.tsx`, `components/memora/practice/*` |
| `/app/onboarding` | Онбординг і повторний тест: тест рівня → перевірка значень → результат → цілі → хвилини | `src/app/app/onboarding/page.tsx`, `components/memora/onboarding-flow.tsx` |
| `/app/words`, `/app/words/[id]` | Бібліотека слів, деталі слова | `src/app/app/words/*`, `components/memora/words/*` |
| `/app/progress` | Прогрес | `components/memora/progress-view.tsx` |
| `/app/settings` | Профіль і налаштування, бекап, небезпечна зона | `components/memora/settings-workspace.tsx` |
| `/app/help` | Довідка | `components/memora/help-view.tsx` |
| `/app/share` | Прийом «Поділитися → Memora» (Web Share Target, GET і POST): слово/фраза (≤ 4 слова, ≤ 60 символів, без знаків речення) → `/app/words?add=…`, довший текст → `/app/words?text=…` (до 3000 символів), лише посилання → `?shared=link`. Правила — `lib/memora/share.ts` | `src/app/app/share/route.ts` |
| `/manifest.webmanifest` | Маніфест PWA: `start_url /app`, standalone, іконки PNG 192/512 (any + maskable), `share_target`, ярлик «Додати слово» | `src/app/manifest.ts` |
| `/pwa/*.png` | Іконки маніфесту, рендеряться під час білду (`lib/memora/app-icon.tsx`, той самий малюнок — `apple-icon`) | `src/app/pwa/[icon]/route.tsx` |
| `/sw.js` | Мінімальний service worker без кешу (офлайн — «пізніше») + `push` (показує нагадування, `tag` не дає їм накопичуватись) і `notificationclick` (відкриває/фокусує `/app`) | `public/sw.js` |
| `POST /api/cron/reminders` | Щогодинний тік нагадувань: `Authorization: Bearer $CRON_SECRET` (інакше 401), service role, web-push. Ідемпотентний | `src/app/api/cron/reminders/route.ts` |
| `/beta` | «Закрита бета» для акаунтів поза allowlist | `components/memora/beta-screen.tsx` |

`src/app/app/layout.tsx` + `components/memora/app-shell.tsx` — спільна оболонка
(сайдбар на десктопі ≥ 1024 px; на телефоні й планшеті — верхня панель з назвою розділу + нижні 4 вкладки, тости).
На телефоні назва розділу лише у верхній панелі: `PageHeader` ховає h1 візуально (`max-lg:sr-only`), опис лишається.
Серія у верхній панелі й сайдбарі показується лише з 1 дня; «вогник» світиться, коли ціль дня виконано (`goalMet`). `components/memora/pwa.ts` — реєстрація service worker
(лише production) і `useInstallPrompt` (подія `beforeinstallprompt`): кнопка «Встановити» у верхній панелі
(зникає на 30 днів після «Ні») і блок «Memora на телефоні» в Профілі.
Запуск PWA: `components/memora/launch-splash.tsx` стоїть в оболонці одразу після сторінки — копія сплешу Android
(іконка маніфесту 128 px по центру), нерухома. CSS (`globals.css`) показує її, лише поки сусід — `app/app/loading.tsx`
(`data-page-loading`), і ховає миттєво, коли сторінка дострімилась; після цього компонент знімається. Власної анімації запуску немає. Анімації — класи в
`globals.css` (лише transform/opacity): `animate-card|rise|fade|sheet|pop|reveal`, показ відповіді — `reveal-panel`,
`reveal-line`, `reveal-flip`, `reveal-item` (затримка через `--d`), `reveal-pop`; `prefers-reduced-motion` — без руху.
`fill-mobile` (до 1024 px) — колонка заввишки з екран між верхньою панеллю й нижніми вкладками: головна картка екрана
(онбординг, практика, кінець сесії) росте, а її кнопки стоять унизу, під великим пальцем.
Часовий пояс: оболонка зберігає пояс браузера, лише поки `profiles.timezone_auto` = true (і сервер оновлює лише за цієї умови);
у Профілі «Часовий пояс» — «Автоматично» або конкретний пояс (`lib/memora/timezone.ts` — список і підписи «Kyiv, UTC+2»).

## Айдентика (одна система для лендінгу й кабінету)
- Токени — лише в `src/app/globals.css` (`:root` + `@theme`): поверхні `ink`/`surface-1..4`, текст, м'ятний `accent` (бренд і головна
  дія), `amber`/`violet`/`coral`/`danger(-strong)`; тони вправ `tone-recognize|recall|listen|speak` (бурштин, м'ята, фіалка, корал) —
  однакові на колоді лендінгу й на картках практики (крапка біля назви вправи й лінія згори картки). Радіуси: `rounded-card` (24 px —
  картки й панелі), `rounded-field` (16 px — поля, плитки), кнопки й чипи — круглі (`button-class.ts`). Тіні лише в того, що «літає»
  (колода, діалоги, тости); декоративних сяйв і градієнтів немає.
- Шрифти (`app/layout.tsx`, `next/font`): Unbounded 600 (`font-display`: заголовки, слово на картці, великі числа, назва Memora),
  Geist — решта.
- Логотип — м'ятна плитка з чорнильною «M» під крапкою: `components/memora/brand.tsx` (`LogoMark`, `LogoGlyph`, `Wordmark`).
- Там, де CSS-змінних нема (іконки PWA `lib/memora/app-icon.tsx`, `apple-icon`, OG-картинка, маніфест, колір теми), значення
  беруться з `lib/memora/brand.ts`; `brand.test.ts` звіряє їх із `globals.css` і статичним `icon.svg`.

## Лендінг
Статична сторінка (`force-static`, рендер під час збірки), компоненти в `components/memora/landing/`:
- `landing.tsx` — усі секції (закріплена шапка, перший екран з колодою, шлях слова, чотири тези, заклик, футер); тексти описують
  лише те, що працює (звірено з `docs/product.md`). Інтервали в тезі «Вчасно» — справжній планувальник (`scheduler.ts`, FSRS-6) на
  слові з оцінками «Добре», рахуються під час збірки. Шлях слова — вертикальна доріжка: одне слово (figure out) через шість вправ.
  Шапка й доріжка рухаються CSS-анімацією, прив'язаною до скролу (`landing.css`: шапка з прозорої стає суцільною, лінія
  доріжки «проростає», етапи світлішають); без підтримки або з `prefers-reduced-motion` — статичні (шапка суцільна, доріжка намальована).
- `deck.tsx` (острівець) — колода карток-вправ, що грає сама: друкує відповідь, «перевіряє», гортає; один таймер, пауза поза
  екраном (IntersectionObserver) і у фоновій вкладці; з `prefers-reduced-motion` стоїть на готовій картці; крапки — кнопки.
  Сценарій і вердикти — `deck-script.ts`, вердикти закріплені тестом на справжніх `checkAnswer`/`autoGrade`. Рух — `landing.css`.
- `auth-island.tsx` — кнопки входу/реєстрації й діалог. Supabase-клієнт і `AuthModal` вантажаться на вимогу (клік або посилання
  з листа з `?code=`); «чи залогінений» — за наявністю сесійної cookie `sb-…-auth-token`, без запиту.
- Головна дія — «Хочу доступ» = створити акаунт (закрита бета: акаунт поза allowlist бачить `/beta`, після додавання email в
  allowlist входить тим самим паролем); «Увійти» — для запрошених.
- `src/app/opengraph-image.tsx` — картинка для прев'ю посилань (1200×630, під час збірки) зі шрифтами з `assets/fonts`
  (Unbounded, Geist; OFL) — без мережі. `metadataBase` — `VERCEL_PROJECT_PRODUCTION_URL`.
- `components/memora/button-class.ts` — стилі кнопок без `"use client"`, щоб серверні компоненти могли ними користуватись; варіант і розмір `bare` — кольори й розміри задає виклик (лендінг).

## Доступ і безпека (три рівні)
1. `src/proxy.ts` — оновлює сесійну cookie; гостей з `/app/*` веде на `/?next=<шлях>` (лендінг одразу
   відкриває вхід і після нього повертає на `next`, лише шляхи `/app…` — `safeNextPath`; залогіненого з `/?next=` одразу
   веде на `next` — лендінг статичний і сам цього не робить); акаунти
   поза allowlist (`is_current_user_allowed()`) — на `/beta`.
2. `lib/memora/data/context.ts` — `getAppContext()` для сторінок,
   `requireActionContext()` для server actions (перевіряє користувача й allowlist).
3. RLS у БД: доступ лише до своїх рядків + restrictive-політика allowlist на кожній таблиці.

Allowlist — таблиця `allowed_emails` (без політик, читає лише security-definer функція).
Додати людину: `insert into public.allowed_emails (email) values ('...')`.
Публічний запуск = змусити `is_current_user_allowed()` повертати `true` + свій SMTP.

Також: парольна політика `lib/memora/password-policy.ts` (8+ символів, літера й цифра).

**Заголовки й CSP.** Статичні заголовки (HSTS, nosniff, Referrer-Policy, Permissions-Policy, X-Frame-Options і базовий CSP) —
`next.config.ts`. Повна політика ставиться в `src/proxy.ts` (`lib/memora/csp.ts`): для `/app/*` і `/beta` — `script-src`
з nonce на кожен запит + `'strict-dynamic'` (Next сам кладе nonce на свої скрипти, беручи його із заголовка запиту), `style-src`
з nonce, `style-src-attr 'unsafe-inline'` (атрибути `style={{…}}`); для статичного лендінгу й 404 (пререндерені на білді, nonce
неможливий) — `'unsafe-inline'` для скриптів і стилів, решта директив та сама. `connect-src`/`media-src` — лише `self` + origin
Supabase (з `NEXT_PUBLIC_SUPABASE_URL`); `media-src` ще `data:`/`blob:` (розблокування аудіо). У dev додається `'unsafe-eval'`.
Порушення CSP видно в smoke: він падає на будь-якій помилці консолі.

**Моніторинг помилок** (власна таблиця, без сторонніх сервісів): `error_reports` (RLS без політик — лише service role) +
`record_error()` (дедуплікація за відбитком = хеш джерела, маршруту, повідомлення й перших кадрів стека; лічильник
`occurrences`; не більше 100 нових відбитків на годину; рядки старші 30 днів видаляються). Без user id, IP і cookie;
`scrub()` вирізає email, токени, UUID і query-рядки. Джерела: сервер — `src/instrumentation.ts` (`onRequestError`: помилки
рендеру, route handlers, server actions); браузер — `error.tsx` (кабінет і корінь), `global-error.tsx`, `ErrorListener`
(`window.onerror`/`unhandledrejection`, у `/app`) → `POST /api/report-error` (лише same-origin, тіло ≤ 8 КБ, до 5 звітів
на завантаження сторінки). Переглянути: `pnpm errors [днів]` (service role з `.env.local`) або `select * from error_reports order by last_seen desc`.
Помилки, які server actions повертають як `{ok:false}` (валідація, ліміти), не пишуться — це не збої.

**Права в БД.** Окрім RLS: `anon` не має прав на жодну таблицю `public`; `authenticated` не має TRUNCATE/REFERENCES/TRIGGER
і є лише читачем `lexicon`, `lexicon_lists`, `ai_usage`; `allowed_emails` недоступна напряму (міграція `privilege_hardening`).

## Дані: схема v2
Міграція `supabase/migrations/20261119180000_memora_v2_baseline.sql` (baseline,
замінює всю історію v1).

| Таблиця | Призначення |
|---|---|
| `profiles` | `daily_minutes`, `speaking_enabled` (перемикач «Говоріння»), `goals` (general/work/travel/talk), `level_estimate` (результат тесту рівня, jsonb), `onboarded_at` (онбординг пройдено — лише тоді працює автоподача), `known_rank`/`program_rank` (позиція програми), `calibrated_at`, `timezone`, `timezone_auto` (true — пояс з браузера; false — обраний у Профілі) |
| `lexicon` | Спільний словник: частотні списки (`frequency_rank` — ранг у загальній частотності NGSL 31K, `source_list` — перший список слова, `part_of_speech` = '' — ключ кешу) + AI-контент. Читають усі з allowlist, пише лише service role |
| `lexicon_lists` | Належність слова до списку програми з рангом у ньому: `ngsl`, `ngsl_spoken`, `bsl`, `theme_work`, `theme_travel`, `theme_talk` (одне слово може бути в кількох) |
| `user_words` | Слово в бібліотеці: `lemma`, `source` (program/manual/text/import), `status`, `content` jsonb, `lexicon_id`, `assumed_known` (тест зарахував як знайоме → стартує з recall) |
| `cards` | Картка = слово × `kind` (recognition, recall, cloze, listening, sentence, speaking) + FSRS-поля. Створюються ліниво: нове слово — лише recognition, решта відкривається (`exercise-unlock.ts`). Текст картки не зберігається |
| `review_logs` | Кожна оцінка: rating, час, відповідь, `schedule_before/after` (для undo) |
| `goal_days` | Дні, коли виконано денну ціль (локальна дата на момент запису; `reason`: minutes / queue / history). Звідси рахується серія. |
| `push_subscriptions` | Пристрої з підпискою на push (унікальний `endpoint`, кілька на користувача); протухлі (404/410) видаляє маршрут |
| `ai_usage` | Облік кожного платного AI-виклику: feature, provider, model, токени, символи/секунди аудіо, `cost_usd`, `status` (pending → ok/failed). Користувач читає свої рядки, пише лише service role. `user_id` при видаленні акаунта → null (витрати лишаються в місяці) |
| `allowed_emails` | Allowlist закритої бети |

SQL-функції (security invoker, RLS діє): `get_practice_overview(p_tz, p_sentence_left, p_speaking_left)` (лічильники
для шапки, темпу, цілі), `count_due_words` (скільки слів сесія реально покаже на повторення: письмо/говоріння — лише в
межах залишку квоти, найпростроченіші; дзеркало `limitProductionCards` + `buildPracticeQueue`; ним же рахує
`get_reminder_candidates`), `get_practice_cards` (повторення на сьогодні з урахуванням «одне слово — одна картка на
день» + кандидати в нові слова; порядок і темп рахує TS), `record_review` / `undo_review` (оцінка і її скасування —
одна транзакція; оцінка ідемпотентна за `review_logs.client_key`), `get_progress_stats` (усе для екрана прогресу
одним запитом), `restore_words_backup` (атомарне відновлення).

Міграція `20261123100000_ai_layer`: `ai_usage`, функції `ai_month_spend()` і `ai_reserve(...)`
(лише service role; advisory lock — паралельні виклики не перевищать бюджет), колонки
`lexicon.enriched_at`/`enrich_model`, публічний бакет Storage `tts` (читання за URL, запис лише service role).

Міграція `20261124100000_program_onboarding` (додавальна): колонки профілю й `assumed_known`, `lexicon_lists`,
нове слово = слово без жодного повторення (а не «recognition з reps 0»; для старих даних те саме, а слова з recall
першою карткою теж рахуються новими), свої слова в черзі нових — перед програмними; `get_program_candidates`
(наступні слова списку, яких нема в бібліотеці), `get_program_calibration` (перші повторення програмних слів),
фічі `ai_usage`: `program`, `program_build`.

Міграція `20261125100000_writing_speaking` (додавальна): `profiles.speaking_enabled` (за замовчуванням true),
фічі `ai_usage`: `sentence`, `speak`, `transcribe`. Види карток `sentence`/`speaking` були в enum з baseline;
код `main` до пачки 6 показує їх як «згадати», тож нові картки його не ламають.

Міграція `20261126100000_habit` (додавальна): `goal_days`, `push_subscriptions` (RLS + allowlist), `review_logs.counted_ms`,
`profiles.reminders_enabled/reminder_start/reminder_end/last_reminder_day`, функції `get_day_activity(p_tz)`, `save_push_subscription`
(security definer: переносить пристрій на поточний акаунт), `get_reminder_candidates` (лише service role), розширення `pg_cron` і
`pg_net`, завдання `memora-reminders` (щогодини, `net.http_post` на `/api/cron/reminders`, секрет — у Vault `cron_secret`).
(`get_streak` видалено міграцією `habit_cleanup`; серія рахується в TS з `goal_days`.)

Міграція `20261203100000_due_quota_atomic_review` (пачка 12, додавальна): `count_due_words`, перевантаження
`get_practice_overview(text, int, int)` і `get_reminder_candidates(timestamptz, bool, bool)` (квота в нагадуваннях
рахується в SQL — дзеркало `dailyProductionQuota`), `review_logs.client_key` (унікальний на користувача),
`record_review`, `undo_review`, `drop column lexicon.audio_url`. `20261203110000_batch12_cleanup` (після merge)
видаляє старі однопараметрові перевантаження. `20261203120000_deep_frequency_list` — список `frequency` у `lexicon_lists`.

Типи БД генеруються: `supabase gen types typescript --linked > src/lib/supabase/database.types.ts`.

## Шар коду
- `lib/memora/data/*` — читання/запис по фічах (words, practice, progress, profile, backup).
- `lib/memora/actions/*` — server actions (`"use server"`): words, practice
  (`gradeCardAction` з `clientKey`, `undoReviewAction`, `loadPracticeAction(extraNew, extraProduction)`, …), account
  (увімкнення «Говоріння» відкриває `speaking` для слів, де `sentence` у Review). Повертають лише змінене.
- `lib/memora/card-render.ts` — текст картки (питання/відповідь) з `content` + `kind`;
  `cloze.ts` — речення з пропуском із прикладу слова.
- `lib/memora/exercise-unlock.ts` — поступове відкриття вправ (recognition → recall →
  cloze/listening → sentence, коли recall у Review з інтервалом ≥ 7 днів → speaking після sentence у Review,
  лише коли «Говоріння» ввімкнене).
- `lib/memora/production.ts` — «Своє речення» / «Скажи вголос» (чиста логіка): денна квота з хвилин на день,
  `productionLeft` (квота + extra «Ще N речень», не більше `MAX_PRODUCTION_PER_DAY` = 14, мінус використане за добу),
  відбір карток у межах квоти (найпростроченіші, далі id — як у SQL), `moreProductionCount` (скільки додасть «Ще»), оцінка з фідбеку (wrong → Again, помилки → Hard, інакше Good; Easy — ніколи),
  «слово розпізнано» в транскрипті (словоформи), ідеї для речення (без AI).
- `lib/memora/data/production.ts` — `getProductionState`: квота, використане за 24 год (`ai_usage`) і які види
  взагалі можливі (жоден, якщо AI вимкнений чи бюджет вичерпано; без говоріння, якщо вимкнене). Викликається з
  `getPracticeSummary` (залишок квоти йде в `get_practice_overview`) і `getPracticeSession`.
- `lib/memora/actions/production.ts` — `checkSentenceAction`, `checkSpeechAction` (FormData з аудіо, ≤ 900 КБ):
  слово береться з БД за карткою, ліміт/бюджет повертається як `status: "blocked"` з повідомленням.
- `lib/memora/pace.ts` — хвилини на день → кількість нових слів (формула в коментарі).
- `lib/memora/auto-grade.ts` — автооцінка введеної відповіді (Again/Hard/Good/Easy).
- `lib/memora/word-forms.ts` — словоформи (s/ed/ing, неправильні дієслова) для перевірки.
- `lib/memora/word-content.ts` — форма `content` слова, нормалізація.
- `lib/memora/scheduler.ts` — адаптер `ts-fsrs` 6 (FSRS-6, fuzz із сідом на картку;
  оцінка рахується на сервері, клієнт — оптимістично тим самим кодом).
- `lib/memora/goal.ts` — денна ціль (чиста логіка): `evaluateGoal` (виконано, коли був хоч один повтор і набрано хвилини АБО черга порожня),
  `localDay`/`localHour` (локальна доба в поясі користувача через Intl).
- `lib/memora/streak.ts` — серія: `computeStreak` (прямий прохід по днях із ціллю; 1 заморозка на календарний тиждень пн–нд, день
  заморозки не зараховується, сьогодні ще нічого не ламає), `buildStreakSummary`, `addGoalTime` (оптимістичне оновлення в сесії).
- `lib/memora/reminders.ts` — хто отримує пуш на цьому тіку: вікно в локальних годинах (початок включно, кінець ні), ще не слали
  сьогодні, ціль не виконано, є що практикувати; текст пуша.
- `lib/memora/data/goal.ts` — `getStreak` (goal_days + `get_day_activity`), `syncGoalDay` (після кожної оцінки/undo: хвилини з
  `review_logs` + порожня черга → upsert/delete у `goal_days`; повну серію повертає, лише коли стан відрізняється від того, що знає клієнт).
  `actions/practice.ts` викликає її в `gradeCardAction`/`undoReviewAction` (збій не втрачає оцінку).
- `lib/memora/actions/reminders.ts`, `data/push.ts`, `components/memora/push.ts` — перемикач і вікно в налаштуваннях, підписка пристрою.
- `lib/memora/queue.ts` (порядок за retrievability FSRS-6, sibling burying), `progress.ts`, `streak.ts`, `word-progress.ts` — чиста логіка.
- `lib/memora/answer-check.ts` — перевірка введеної відповіді: варіанти, синоніми,
  словоформи, артиклі/to, підсвітка різниці.
- `lib/memora/csv-import.ts`, `export.ts`, `backup.ts` — імпорт/експорт/бекап (лише v2-формат).
- `lib/memora/vocab-test.ts` — тест рівня (чиста логіка): адаптивні блоки по тисячах, псевдослова, перевірка
  значень, формула оцінки (коментар у файлі), повторне оцінювання на сервері з відповідей (`rebuildTest`).
  `vocab-test-pool.ts` — пул слів (10 діапазонів, згенеровано `scripts/build-program.ts`, вичитано вручну).
- `lib/memora/program.ts` — правила програми: стартова позиція, скільки слів доливати (`feedNeed`), відбір
  (`planFeed`: ⅓ з цілей, решта — ядро: NGSL, а для словника ≥ 3 000 — через одне слово з глибокого списку
  `frequency` від knownRank + 1), «знайоме» слово, калібрування за першими повтореннями.
- `lib/memora/data/program.ts` — `runDailyFeed`: калібрування → кандидати (RPC) → AI-заповнення лише відсутніх
  у `lexicon` (фіча `program`) → вставка слів; після відповіді (`after()`) готує слова на завтра.
  Викликається на `/app` (лише після онбордингу) і в кінці онбордингу (`actions/program.ts`).
- `components/memora/practice/use-practice-session.ts` — стан сесії: оптимістична
  оцінка, черга записів на сервер (оцінки й undo йдуть строго по черзі), undo, таймер сесії.
- `components/memora/practice/study-card.tsx` — картка вправи, автооцінка, панель leech.
- `components/memora/practice/production-card.tsx` — картка «Своє речення» / «Скажи вголос»: поле або запис
  (MediaRecorder, Opus 32 кбіт/с, ≤ 15 с), фідбек, оцінка з можливістю змінити; без мікрофона/AI — пояснення й
  «Далі без цієї вправи» (ховає такі картки до кінця сесії). Без MediaRecorder «вголос» не подається.
- `components/memora/use-fresh-snapshot.ts` — після Back/Forward форсує свіжі дані.

## AI-шар (`lib/memora/ai/*`, лише сервер)
- `pricing.ts` — ціни моделей з датою звірки; невідома модель = помилка, а не вгадана ціна.
- `providers.ts` — OpenAI і Gemini через `fetch` (без SDK): `generateJson` (structured output
  за JSON-схемою) і `synthesize` (TTS: OpenAI MP3 зі stream-usage, Gemini PCM → WAV).
- `config.ts` — вибір провайдера/моделі/голосу з env; за замовчуванням `gpt-6-luna` і
  `gpt-4o-mini-tts`/`alloy` (переможці `docs/ai-compare.md`).
- `enrichment.ts` — схема картки слова (переклади, пояснення, 2–3 приклади з перекладом,
  accepted/synonyms/forms, CEFR, частотність), промпт, валідація відповіді. Приклад зі словом
  ставиться першим — з нього будується cloze.
- `budget.ts` — rate-limit на користувача (константи в одному місці), резерв оцінки перед
  викликом і запис фактичної вартості після; повідомлення «вимкнено до 1-го числа».
- `service.ts` — оркестрація: спільний кеш у `lexicon` (слово оплачується раз на всіх) →
  бюджет → провайдер → облік → кеш. TTS: кліп за sha256(провайдер|модель|голос|текст) у бакеті
  `tts`, генерується раз; перший раз віддається одразу (data URL), облік і завантаження в Storage —
  після відповіді (`after()`). Клієнт заздалегідь готує кліп слова (картка практики, кнопка вимови),
  тож натискання грає миттєво. Без ключа/бюджету — голос пристрою (Web Speech).
- `feedback.ts` — схема й промпт фідбеку на речення (носій-американець, без чіпляння до стилю, пояснення
  живою українською без родових форм; для транскрипту — ігнорувати пунктуацію й слова-паразити), валідація;
  промпт транскрипції («записуй дослівно з помилками», цільове слово навмисно не передається).
- `production-service.ts` — фідбек (`sentence`/`speak`) і транскрипція (`transcribe`, OpenAI `gpt-transcribe`,
  оплата похвилинно або токенами, якщо модель їх повертає) через бюджет/облік; аудіо не зберігається.
- `lib/supabase/admin.ts` — service-role клієнт (потрібен `SUPABASE_SERVICE_ROLE_KEY` і на Vercel).
- `actions/ai.ts` — `enrichWordAction`, `enrichPickedWordsAction` (до 20 слів одним запитом),
  `speechUrlAction`. `lib/memora/text-pick.ts` — токенізація тексту, сусідні тапи → фраза,
  речення-контекст, приглушення слів бібліотеки (з формами).
- UI: `words/add-word-form.tsx` (кнопка «Заповнити» / Enter), `words/ai-extras.tsx`,
  `words/from-text-panel.tsx`; `speech.tsx` → `playEnglish` (хмарний кліп або Web Speech).
- Скрипти порівняння: `scripts/ai-compare.ts`, `scripts/tts-compare.ts` (`npx tsx --env-file=.env.local …`).
- Програма: `data/lexicon/` (списки NGSL з атрибуцією, тематичні добірки), `scripts/build-program.ts`
  (разова генерація добірок і пулу тесту, фіча `program_build`), `scripts/import-lexicon.ts` (ідемпотентний
  імпорт у `lexicon` + `lexicon_lists`; після зміни файлів у `data/lexicon` — запустити ще раз).

## Тести й перевірки
- `pnpm test` — Vitest, чиста логіка й AI-провайдери на моках (222 тести).
- `pnpm queue-check` — узгодженість SQL-лічильників із TS-чергою на тестовому акаунті (`scripts/queue-consistency.mts`):
  стирає слова тестового акаунта, засіває сценарії (говоріння вимкнене + 100 дозрілих слів, змішаний, говоріння
  ввімкнене), звіряє `due_words` з тим, що видасть черга, і кількість у пуші; перевіряє ідемпотентну оцінку й undo.
  Після нього — `pnpm test-user` перед smoke.
- `pnpm db-check` — перевірка залежностей у спільній БД після кожної міграції (див. нижче). `pnpm errors` — останні помилки з `error_reports`.
- `pnpm lighthouse` — Lighthouse mobile для лендінгу (гість) і екранів кабінету (cookie з тестового акаунта); потрібен Chrome і мережа (`npx lighthouse@12`).
- `node --env-file=.env.local scripts/push-check.mjs` — справжній пуш: Chrome із постійним профілем (у «одноразових» контекстах Playwright
  Chrome відмовляє в підписці), тестовий акаунт підписується в Профілі, маршрут із `CRON_SECRET` шле пуш, перевіряється сповіщення й
  ідемпотентність. Після `pnpm test-user`, на production-збірці (SW реєструється лише там).
- `pnpm smoke` — Playwright (headless), повний сценарій від імені тестового користувача; сервер — prod-збірка через
  `node node_modules/next/dist/bin/next start` (`pnpm start` на Windows під Node 24 падав посеред прогону)
  (`pnpm test-user` створює/скидає `memora.e2e@example.com`, скидає онбординг і засіває 6 слів так, що в
  черзі є по картці кожного типу вправи — smoke проходить усі 6 на телефонному екрані (своє речення й «вголос» —
  з реальним AI, ≈ $0.0007 за прогін; мікрофон — фейковий пристрій Chromium, на Windows він «говорить» речення
  системним голосом SAPI; відмова мікрофона — підміною `getUserMedia`; `MEMORA_SMOKE_AI=0` — сервер без AI) і
  перевіряє, що кнопка оцінки не ховається під нижнім меню; ціль дня «0 з N хв» на початку і «виконано» + серія 1 після всієї черги;
  Профіль → «Нагадування» (перемикач; у headless-Chrome підписка неможлива — це лише логується); `/api/cron/reminders`: 401 без секрету
  й з чужим, 405 на GET, 200 із секретом). Також: маніфест, іконки, `/sw.js`, share target
  (GET і POST, гість → вхід → повернення на «Додати слово»), installability через DevTools
  (`Page.getInstallabilityErrors`; `in-incognito` ігнорується — контексти Playwright анонімні).
  Лендінг: заголовок, og:image (PNG), демо-картка (описка → «Є описка», «Оцінка: Важко»), «Хочу доступ» → «Створи акаунт» → «Вхід».
  Знімки (`MEMORA_SMOKE_SHOTS`) — 375, 768 і 1440. Перед практикою smoke проходить онбординг
  (пропозиція тесту → тест як учень із 4 000 слів → перевірка значень → цілі → хвилини) і перевіряє, що
  автоподача поставила в практику 6 нових слів. Якщо на сервері налаштовано AI —
  ще «Заповнити з AI» і «З тексту» (слова беруться з кешу, повторні прогони безкоштовні). Env: `MEMORA_SMOKE_URL`,
  `MEMORA_SMOKE_MUTATE=0`, `MEMORA_SMOKE_BROWSER_PATH`, `MEMORA_SMOKE_SHOTS=<dir>`.
- CI (`.github/workflows/ci.yml`): на кожен push і PR (повторні запуски скасовуються) — `pnpm audit --audit-level=high`,
  lint, typecheck, test, build (без секретів: плейсхолдери Supabase). Authenticated smoke — крок, що виконується лише на push і лише
  якщо в GitHub secrets є `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `MEMORA_SMOKE_EMAIL`, `MEMORA_SMOKE_PASSWORD`
  (без AI: `MEMORA_SMOKE_AI=0`); без них крок пропускається.

## Міграції БД — як застосовувати
MCP `apply_migration` у цьому клієнті зависає на невидимому підтвердженні. Робочий шлях —
Supabase CLI (залогінений, проєкт прив'язаний):
`supabase db query --linked -f <file.sql>` + запис у
`supabase_migrations.schema_migrations (version, name)`; файл зберегти як
`supabase/migrations/<version>_<name>.sql`.

**Після кожної міграції:** `pnpm db-check` (`scripts/db-check.sql`, в одній транзакції з rollback): SQL-функції
перестворюються зі свого визначення (Postgres заново перевіряє виклики таблиць/функцій/колонок), plpgsql — через `plpgsql_check`
(розширення ставиться лише всередині транзакції й відкочується), cron-завдання — що `public.<функція>(` існує. Будь-яка знахідка =
провал (код виходу 1). Далі — advisors і `supabase gen types`. Вʼю, політики, тригери й дефолти Postgres захищає сам (drop без CASCADE відмовить).

## Env
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Vercel + `.env.local`);
`SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY` — сервер (Vercel + `.env.local`);
необов'язкові: `MEMORA_AI_MONTHLY_LIMIT_USD` (10), `MEMORA_AI_PROVIDER`, `MEMORA_AI_TEXT_MODEL`,
`MEMORA_TTS_PROVIDER`, `MEMORA_TTS_MODEL`, `MEMORA_TTS_VOICE`, `MEMORA_TRANSCRIBE_MODEL` (`gpt-transcribe`). Нагадування (Vercel Production + Preview, і `.env.local`): `NEXT_PUBLIC_VAPID_PUBLIC_KEY`,
`VAPID_PRIVATE_KEY`, `CRON_SECRET` (той самий, що в Supabase Vault `cron_secret`), необов'язково `VAPID_SUBJECT` (за замовчуванням адреса прод-сайту). Лише локально: `MEMORA_SMOKE_EMAIL/PASSWORD`.

## Відомі обмеження
- Lighthouse mobile (локальний prod-білд, 2026-11-25, пачка 9): лендінг — швидкість 76–77, доступність 100, кращі практики 100
  (LCP 5,6 с — симуляція Lantern на повільному 4G/CPU ×4; відповідь сервера ~20 мс; ~166 КБ невикористаного JS — чанки фреймворку).
  Екрани кабінету (`/app`, `/app/words`…) у цій пачці не заміряно: передача сесії в Lighthouse не спрацювала (скрипт
  `pnpm lighthouse` відкривав лендінг після редіректу; прогін 2026-11-24 для `/app`: доступність 100, швидкість 73, LCP 7,1 с).
  Очевидних виправлень швидкості без переписування немає.
- Лендінг статичний і тому з CSP `'unsafe-inline'` для скриптів (див. «Доступ і безпека»).
- Share target приймає лише текст і посилання (без файлів); сторінку за посиланням Memora не завантажує.
- Бекапи старої версії (v1) не відновлюються; історії CSV-імпортів більше немає.
- Відновлення бекапу — до 4 МБ (ліміт тіла запиту Vercel 4.5 МБ).
- Константи темпу (`pace.ts`: 12 с на повторення, 45 с на нове слово) — евристика,
  відкалібрувати на реальних `review_logs`.
- Кеш збагачення — за словником (lemma): перший контекст визначає порядок значень для всіх.
  Форма слова («running») не кешується окремо від словникової («run»).
- Глибокий частотний список — до 12 000-го слова; для словника понад ~12 тис. нових слів програма вже не дасть
  (лишаються свої слова й «З тексту»). Пропорція NGSL / `frequency` 50/50 — експеримент.
- Константи калібрування й частка ⅓ тематичних слів — експеримент (`program.ts`).
- Квота письма/говоріння (`dailyProductionQuota`), крок «Ще N речень» (3) і поріг відкриття (7 днів) — евристика;
  частина квоти може «згоріти» на картці слова, яке сьогодні покаже іншу вправу (так само в SQL і TS); «слово розпізнано» —
  лише проксі вимови (експеримент), не оцінка вимови.
- `pnpm test-user` відв'язує (`user_id → null`) записи `ai_usage` тестового акаунта для письма/говоріння,
  щоб звільнити денну квоту; гроші лишаються в місяці.
- Нагадування: надходять на початку вікна (перша година вікна, коли ціль не виконано), не в «найкращу» годину; Vercel Hobby cron раз на
  добу замало для вікон — тому `pg_cron` у Supabase. Cron викликає лише прод-URL; preview нагадувань не шле.
- «Черга порожня» для цілі не враховує письмо/говоріння понад квоту чи без AI. Без мікрофона картки «вголос» (у межах
  квоти) сервер усе ж рахує — тоді ціль виконується хвилинами. Сесії понад 300 повторень SQL віддає лише 300 найстаріших.
- Серія: дні до пачки 7 зараховано за старим правилом (будь-яке повторення) — міграцією (`reason = 'history'`).
- Gemini 3.x подорожчає вдвічі з 2027-01-01 (нас не стосується, поки за замовчуванням OpenAI).
