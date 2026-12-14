# Portal implementation roadmap

[Workspace release and deployment checklist](portal/WORKSPACE_RELEASE.md) · Checked items indicate implementation, pending deployment.
Base branch: `redesignLinda`

This file is the working execution plan for the **client portal only**.
Marketing-site planning now lives separately in `docs/MARKETING_SITE_ROADMAP.md`.

This file is the working execution plan for the portal. Completed items are struck through. Open items stay active until they are shipped.

---

## 1. Done in the portal foundation

- ~~Analyze the repository and map the full portal architecture~~
- ~~Stabilize the baseline portal flows and canonical client routes~~
- ~~Harden auth callback redirects so portal auth stops falling back to localhost~~
- ~~Add clearer auth error recovery on the login screen~~
- ~~Add client dashboard progress + next-step context~~
- ~~Introduce `portal_events` as the canonical activity stream foundation~~
- ~~Create Admin Inbox v1 on top of `portal_events`~~
- ~~Add read / unread controls to Admin Inbox~~
- ~~Add inbox triage filters: all / needs attention / unread / approvals~~
- ~~Fix public-origin resolution for test links and emailed auth redirects~~
- ~~Fix new-client invite flow so invite errors stop being silently swallowed~~
- ~~Expose real invite / resend error messages in the admin UI~~

---

## 2. Built and in active rollout / review

- [x] Project activity feed on admin project pages — loadProjectActivity present in d38894d. Live data still needs migration and production verification.
- [ ] End-to-end verification of the new public-origin auth flow on production
- [ ] Manual Supabase application of `supabase/migrations/0008_portal_events.sql`

---

## 3. Current priority line

### P0 — inbox + operational awareness
- ~~Create `portal_events` foundation~~
- ~~Create Admin Inbox~~
- ~~Add read / unread state~~
- ~~Add inbox filters~~
- [x] Add project-level activity feed everywhere it helps the admin move faster
- [x] Add unread / attention counters in more admin entry points

### P0 — auth reliability
- ~~Fix localhost origin leakage~~
- ~~Fix invite flow visibility and real error surfacing~~
- [x] Finish robust email-auth completion flow for invite + magic-link emails
- [ ] Verify production auth behavior on fresh users, repeated users, and resend flows

---

## 4. Next planned portal work

### Admin UX
- [x] Admin overview dashboard: waiting on studio / waiting on client / overdue
- [x] Client-level health summary on `/portal/admin`
- [x] Better project creation defaults / templates
- [x] Faster admin actions for stage transitions
- [x] Billable-round and payment visibility

### Client UX
- [x] Better approval UX beyond binary approve / request changes
- [x] Clearer “what happens next” on project detail pages
- [x] Stage celebrations / softer delight moments
- [x] Final delivery and retention flow

### Notifications
- [x] Email notifications for comments, approvals, file uploads
- [x] Notification preferences
- [x] In-app notification surfaces

---

## 5. Later roadmap items

- [x] Project templates by service type
- [x] Billing / invoice support around billable rounds
- [ ] NDA and legal workflow polish
- [x] Referral / loyalty mechanics
- [ ] Reward / wheel experiments only after core portal UX is stable
- [ ] Portal-as-product thinking only after the studio workflow is fast and reliable

---

## 6. Important operational notes

### Manual Supabase step still required
The inbox / activity line depends on this migration being applied manually in Supabase:

- `supabase/migrations/0008_portal_events.sql`

### Public auth origin must stay configured
Production must keep this env var set on the app server:

```bash
PORTAL_PUBLIC_URL=https://portal.aepovcg.pro
```

### Review order for stacked portal PRs
1. `#22` — portal events foundation
2. `#23` — admin inbox v1
3. `#25` — admin inbox read / unread
4. `#26` — admin inbox filters
5. `#29` — project activity feed

---

## 7. Definition of success for the current phase

The current portal phase is successful when:

- auth links work reliably on the live domain
- the admin no longer has to click through every project to know what needs attention
- project pages show enough recent activity to act immediately
- comments, uploads, approvals, and stage changes all land in one coherent activity system
- the portal feels like a service workflow, not a brittle demo

---

## 8. Задачи для верстальщика — адаптация идей референс-скрина «Входящие без шума» к текущему дизайну (обновлено дизайн-ревьюером, 2026-07-17)

Важно: референс-скрин — это **концепт желаемого UX, а не макет для пиксельного повторения**. Задача — перенести его идеи в уже существующий дизайн портала. Тёмная тема, акцент `--accent #d4ff00`, hairline-рамки, mono-подписи и ◆-маркеры уже есть в `src/app/globals.css` и на `src/app/portal/admin/inbox/page.tsx` — токены, типографику и готовые компоненты НЕ меняем и не перекрашиваем. Существующая структура страницы (hero, 4 стат-карточки, фильтры, лента) остаётся основой; ниже — только дельта между текущим состоянием и референсом. Логику inbox (`portal_events`, read/unread, фильтры) не трогаем.

- [x] Hero-блок inbox (`src/app/portal/admin/inbox/page.tsx`): заменить заголовок «Входящие по порталу» на более характерную формулировку в духе референса («Входящие без шума.», одно слово акцентным цветом), сохранив текущие font-display, размеры и сетку; рядом с «Отметить всё как прочитанное» добавить CTA «Добавить клиента» (ведёт на существующий флоу создания клиента) в текущем стиле кнопок (hairline + mono, акцент на hover).
- [x] Сделать 4 стат-карточки кликабельными фильтрами, как на референсе: каждая карточка ведёт на свой `?filter=`, а акцентная рамка подсвечивает карточку активного фильтра (сейчас `tone: 'accent'` жёстко задан у «Требует внимания» в `summaryCard(...)`).
- [x] Карточки событий в ленте: добавить автора события (готовый `actorLabel(...)`) mono-подписью в правом верхнем углу карточки, как на референсе; остальную разметку карточки (бейджи, заголовок, подсказка, кнопки) не менять.
- [x] Строка статуса над лентой: добавить mono-индикатор вида «◆ Обновлено только что» в существующем стиле подписей; контрол «Настроить вид» со скрина пока не верстать — под него нет функциональности.
- [x] Постоянная навигация админки: идею сайдбара со скрина адаптировать к текущему каркасу: добавить в `src/app/portal/_shared/PortalHeader.tsx` (или рядом с `Breadcrumb`) ссылки «Обзор / Клиенты / Входящие» с акцентным счётчиком «требует внимания» у «Входящих». Отдельную левую колонку не вводить, если она ломает текущую сетку портала.
- [x] Блок «В работе»: компактный список активных проектов (название, этап, процент + тонкий акцентный прогресс-бар) со ссылкой «Открыть проекты →»; на широких экранах — правой колонкой рядом с лентой, на узких — под лентой. Стиль — существующие hairline-карточки и mono-подписи.
- [ ] Мини-календарь «Навигатор» со скрина — опционально: верстать только если у него появляется реальная функция (например, подсветка дней с событиями ленты); чисто декоративный календарь не добавлять.
- [x] Общие ограничения: не вводить новые цвета, шрифты и токены — палитра и типографика текущего дизайна уже соответствуют референсу; все новые элементы собирать из уже существующих паттернов (hairline-рамки, mono-лейблы, акцент на hover, ◆-маркеры).

## 9. Website briefs · stage 2.4

- [x] /portal/admin/briefs lists new, read and archived contact_messages with pagination. Both the page and the status action verify the admin profile before using the server-only service client.
- [ ] Verify migration 0004, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY on the target deployment. Conversion to a client requires 0009. Confirm that an admin can read, archive and restore a test brief and that client accounts cannot access the page.
