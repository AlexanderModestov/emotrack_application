# Per-User Progress Tracking Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Привязать прогресс (завершение уроков), контент пользователя и записи настроения к конкретному пользователю, чтобы каждый видел только свой прогресс.

**Architecture:** Создаём таблицу `user_progress` (user_id + module_id + is_completed). Добавляем `user_id` в `user_content` и `mood_entries`. Все API-эндпоинты, связанные с прогрессом/контентом/настроением, требуют авторизации и фильтруют по user_id. Убираем `is_completed`/`completed_at` из таблицы `modules`. На фронтенде передаём auth headers во все затронутые запросы.

**Tech Stack:** PostgreSQL, Express, React (TypeScript), existing Bearer token auth

---

## Task 1: Создать таблицу `user_progress` и добавить `user_id` в существующие таблицы

**Files:**
- Modify: `server.ts:35-95` (функция `initDb`)

**Step 1: Добавить создание таблицы `user_progress` в `initDb`**

После создания таблицы `users` (строка ~94), добавить:

```sql
CREATE TABLE IF NOT EXISTS user_progress (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  module_id INTEGER REFERENCES modules(id),
  is_completed INTEGER DEFAULT 0,
  completed_at TIMESTAMP,
  UNIQUE(user_id, module_id)
)
```

**Step 2: Добавить миграцию `user_id` в `user_content`**

После создания `user_content`, добавить миграцию (аналогично существующему паттерну с `DO $$ BEGIN ... EXCEPTION`):

```sql
DO $$ BEGIN
  ALTER TABLE user_content ADD COLUMN user_id INTEGER REFERENCES users(id);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$
```

**Step 3: Добавить миграцию `user_id` в `mood_entries`**

```sql
DO $$ BEGIN
  ALTER TABLE mood_entries ADD COLUMN user_id INTEGER REFERENCES users(id);
EXCEPTION WHEN duplicate_column THEN NULL;
END $$
```

**Step 4: Запустить сервер и убедиться, что миграции прошли без ошибок**

Run: `npm run dev` (или текущую команду запуска)
Expected: сервер стартует без SQL ошибок

**Step 5: Commit**

```bash
git add server.ts
git commit -m "feat: add user_progress table and user_id to user_content, mood_entries"
```

---

## Task 2: Создать хелпер для извлечения user из токена

**Files:**
- Modify: `server.ts` — добавить функцию-хелпер перед роутами (~строка 1410)

**Step 1: Написать функцию `getUserByToken`**

Добавить перед блоком `// API Routes`:

```typescript
async function getUserByToken(req: any): Promise<{ id: number; email: string; has_paid: boolean } | null> {
  const authHeader = req.headers.authorization;
  const token = authHeader?.replace("Bearer ", "");
  if (!token) return null;
  const { rows } = await pool.query("SELECT id, email, has_paid FROM users WHERE access_token = $1", [token]);
  return rows[0] || null;
}
```

**Step 2: Commit**

```bash
git add server.ts
git commit -m "feat: add getUserByToken helper"
```

---

## Task 3: Обновить `GET /api/modules` — прогресс per-user

**Files:**
- Modify: `server.ts:1412-1420`

**Step 1: Обновить эндпоинт**

Заменить текущий `GET /api/modules`:

```typescript
app.get("/api/modules", async (req, res) => {
  const user = await getUserByToken(req);

  if (user) {
    const { rows } = await pool.query(`
      SELECT m.*,
        (SELECT COUNT(*) FROM user_content WHERE module_id = m.id AND user_id = $1) as content_count,
        COALESCE(up.is_completed, 0) as is_completed,
        up.completed_at
      FROM modules m
      LEFT JOIN user_progress up ON up.module_id = m.id AND up.user_id = $1
      ORDER BY m.day_number ASC
    `, [user.id]);
    res.json(rows);
  } else {
    // Неавторизованный — модули без прогресса
    const { rows } = await pool.query(`
      SELECT m.*, 0 as content_count, 0 as is_completed, NULL as completed_at
      FROM modules m
      ORDER BY m.day_number ASC
    `);
    res.json(rows);
  }
});
```

**Step 2: Проверить вручную**

- Без токена: все модули с `is_completed = 0`
- С токеном: модули с персональным прогрессом

**Step 3: Commit**

```bash
git add server.ts
git commit -m "feat: GET /api/modules returns per-user progress"
```

---

## Task 4: Обновить `GET /api/modules/:id` — прогресс и контент per-user

**Files:**
- Modify: `server.ts:1422-1441`

**Step 1: Обновить эндпоинт**

```typescript
app.get("/api/modules/:id", async (req, res) => {
  const { rows: [module] } = await pool.query("SELECT * FROM modules WHERE id = $1", [req.params.id]);
  if (!module) return res.status(404).json({ error: "Module not found" });

  const user = await getUserByToken(req);

  if (module.day_number > 1) {
    if (!user || !user.has_paid) {
      return res.status(403).json({ error: "payment_required" });
    }
  }

  // Получить per-user прогресс
  if (user) {
    const { rows: progressRows } = await pool.query(
      "SELECT is_completed, completed_at FROM user_progress WHERE user_id = $1 AND module_id = $2",
      [user.id, module.id]
    );
    if (progressRows.length > 0) {
      module.is_completed = progressRows[0].is_completed;
      module.completed_at = progressRows[0].completed_at;
    } else {
      module.is_completed = 0;
      module.completed_at = null;
    }

    const { rows: userContent } = await pool.query(
      "SELECT * FROM user_content WHERE module_id = $1 AND user_id = $2 ORDER BY created_at DESC",
      [req.params.id, user.id]
    );
    res.json({ ...module, userContent });
  } else {
    module.is_completed = 0;
    module.completed_at = null;
    res.json({ ...module, userContent: [] });
  }
});
```

**Step 2: Commit**

```bash
git add server.ts
git commit -m "feat: GET /api/modules/:id returns per-user progress and content"
```

---

## Task 5: Обновить `POST /api/modules/:id/toggle-complete` — per-user

**Files:**
- Modify: `server.ts:1449-1454`

**Step 1: Обновить эндпоинт**

```typescript
app.post("/api/modules/:id/toggle-complete", async (req, res) => {
  const user = await getUserByToken(req);
  if (!user) return res.status(401).json({ error: "unauthorized" });

  const { completed } = req.body;
  const completedAt = completed ? new Date().toISOString() : null;

  await pool.query(`
    INSERT INTO user_progress (user_id, module_id, is_completed, completed_at)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (user_id, module_id)
    DO UPDATE SET is_completed = $3, completed_at = $4
  `, [user.id, req.params.id, completed ? 1 : 0, completedAt]);

  res.json({ success: true });
});
```

**Step 2: Commit**

```bash
git add server.ts
git commit -m "feat: toggle-complete writes to user_progress table"
```

---

## Task 6: Обновить `POST /api/modules/:id/content` — привязать к user

**Files:**
- Modify: `server.ts:1503-1520`

**Step 1: Обновить эндпоинт**

```typescript
app.post("/api/modules/:id/content", upload.single("file"), async (req, res) => {
  const user = await getUserByToken(req);
  const userId = user?.id || null;
  const { content, type } = req.body;
  const moduleId = req.params.id;

  if (req.file) {
    await pool.query(
      "INSERT INTO user_content (module_id, type, file_path, file_name, user_id) VALUES ($1, $2, $3, $4, $5)",
      [moduleId, "file", `/uploads/${req.file.filename}`, req.file.originalname, userId]
    );
  } else if (content) {
    await pool.query(
      "INSERT INTO user_content (module_id, type, content, user_id) VALUES ($1, $2, $3, $4)",
      [moduleId, "text", content, userId]
    );
  }

  res.json({ success: true });
});
```

**Step 2: Commit**

```bash
git add server.ts
git commit -m "feat: user_content saves user_id"
```

---

## Task 7: Обновить `GET /api/moods` и `POST /api/moods` — per-user

**Files:**
- Modify: `server.ts:1456-1465`

**Step 1: Обновить GET /api/moods**

```typescript
app.get("/api/moods", async (req, res) => {
  const user = await getUserByToken(req);
  if (user) {
    const { rows } = await pool.query(
      "SELECT * FROM mood_entries WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30",
      [user.id]
    );
    res.json(rows);
  } else {
    const { rows } = await pool.query("SELECT * FROM mood_entries WHERE user_id IS NULL ORDER BY created_at DESC LIMIT 30");
    res.json(rows);
  }
});
```

**Step 2: Обновить POST /api/moods**

```typescript
app.post("/api/moods", async (req, res) => {
  const user = await getUserByToken(req);
  const userId = user?.id || null;
  const { mood, note } = req.body;
  await pool.query("INSERT INTO mood_entries (mood, note, user_id) VALUES ($1, $2, $3)", [mood, note, userId]);
  res.json({ success: true });
});
```

**Step 3: Commit**

```bash
git add server.ts
git commit -m "feat: moods API is per-user"
```

---

## Task 8: Обновить `GET /api/streak` — per-user

**Files:**
- Modify: `server.ts:1467-1501`

**Step 1: Обновить эндпоинт**

```typescript
app.get("/api/streak", async (req, res) => {
  const user = await getUserByToken(req);

  let query;
  let params: any[] = [];

  if (user) {
    query = `
      SELECT DISTINCT DATE(created_at)::text as date FROM user_content WHERE user_id = $1
      UNION
      SELECT DISTINCT DATE(created_at)::text as date FROM mood_entries WHERE user_id = $1
      ORDER BY date DESC
    `;
    params = [user.id];
  } else {
    query = `
      SELECT DISTINCT DATE(created_at)::text as date FROM user_content WHERE user_id IS NULL
      UNION
      SELECT DISTINCT DATE(created_at)::text as date FROM mood_entries WHERE user_id IS NULL
      ORDER BY date DESC
    `;
  }

  const { rows: activityDates } = await pool.query(query, params);

  if (activityDates.length === 0) {
    return res.json({ currentStreak: 0, lastActivity: null });
  }

  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  let streak = 0;
  let expectedDate = activityDates[0].date === today ? today : (activityDates[0].date === yesterday ? yesterday : null);

  if (!expectedDate) {
    return res.json({ currentStreak: 0, lastActivity: activityDates[0].date });
  }

  for (const entry of activityDates) {
    if (entry.date === expectedDate) {
      streak++;
      const d = new Date(expectedDate);
      d.setDate(d.getDate() - 1);
      expectedDate = d.toISOString().split('T')[0];
    } else {
      break;
    }
  }

  res.json({ currentStreak: streak, lastActivity: activityDates[0].date });
});
```

**Step 2: Commit**

```bash
git add server.ts
git commit -m "feat: streak calculation is per-user"
```

---

## Task 9: Фронтенд — передавать auth headers во все запросы

**Files:**
- Modify: `src/App.tsx`

**Проблема:** Сейчас `getAuthHeaders()` определён внутри компонента `App`, но `MoodTracker` — отдельный компонент без доступа к токену. Нужно либо пробросить токен через props, либо передавать headers.

**Step 1: Пробросить `getAuthHeaders` в MoodTracker**

В `App` (`src/App.tsx:1133`), обновить вызов MoodTracker:

```tsx
<MoodTracker onMoodSubmit={fetchStreak} getAuthHeaders={getAuthHeaders} />
```

Обновить props MoodTracker (`src/App.tsx:312`):

```tsx
const MoodTracker = ({ onMoodSubmit, getAuthHeaders }: { onMoodSubmit?: () => void, getAuthHeaders?: () => Record<string, string> }) => {
```

**Step 2: Добавить auth headers в fetchMoods и handleSubmit внутри MoodTracker**

В `fetchMoods` (`src/App.tsx:327-335`):

```typescript
const fetchMoods = async () => {
  try {
    const res = await fetch('/api/moods', {
      headers: getAuthHeaders ? getAuthHeaders() : {},
    });
    const data = await res.json();
    setMoods(data);
  } catch (err) {
    console.error(err);
  }
};
```

В `handleSubmit` (`src/App.tsx:341-358`):

```typescript
const handleSubmit = async () => {
  if (!selectedMood) return;
  setIsSubmitting(true);
  try {
    await fetch('/api/moods', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(getAuthHeaders ? getAuthHeaders() : {}) },
      body: JSON.stringify({ mood: selectedMood, note }),
    });
    setSelectedMood(null);
    setNote('');
    fetchMoods();
    if (onMoodSubmit) onMoodSubmit();
  } catch (err) {
    console.error(err);
  } finally {
    setIsSubmitting(false);
  }
};
```

**Step 3: Добавить auth headers в fetchModules и fetchStreak**

В `fetchModules` (`src/App.tsx:1017-1027`):

```typescript
const fetchModules = async () => {
  try {
    const res = await fetch('/api/modules', {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    setModules(data);
  } catch (err) {
    console.error(err);
  } finally {
    setLoading(false);
  }
};
```

В `fetchStreak` (`src/App.tsx:1007-1015`):

```typescript
const fetchStreak = async () => {
  try {
    const res = await fetch('/api/streak', {
      headers: getAuthHeaders(),
    });
    const data = await res.json();
    setStreak(data.currentStreak);
  } catch (err) {
    console.error(err);
  }
};
```

**Step 4: Добавить auth headers в toggle-complete и content submit**

В `toggleComplete` (`src/App.tsx:1306-1325`):

Нужно пробросить `getAuthHeaders` из App в ModuleDetail. Обновить вызов:

```tsx
<ModuleDetail
  module={selectedModule}
  onBack={() => { setSelectedModule(null); fetchModules(); fetchStreak(); }}
  onRefresh={() => { fetchModuleDetail(selectedModule.id); fetchStreak(); }}
  getAuthHeaders={getAuthHeaders}
/>
```

Обновить props ModuleDetail (`src/App.tsx:1254`):

```tsx
const ModuleDetail = ({ module, onBack, onRefresh, getAuthHeaders }: { module: Module, onBack: () => void, onRefresh: () => void, getAuthHeaders: () => Record<string, string> }) => {
```

В `toggleComplete`:

```typescript
await fetch(`/api/modules/${module.id}/toggle-complete`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
  body: JSON.stringify({ completed: isMarkingComplete }),
});
```

В `handleTextSubmit`:

```typescript
await fetch(`/api/modules/${module.id}/content`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
  body: JSON.stringify({ content: textInput, type: 'text' }),
});
```

В `handleFileUpload` — для FormData нельзя задавать Content-Type вручную, поэтому добавить только auth:

```typescript
await fetch(`/api/modules/${module.id}/content`, {
  method: 'POST',
  headers: getAuthHeaders(),
  body: formData,
});
```

**Step 5: Commit**

```bash
git add src/App.tsx
git commit -m "feat: pass auth headers in all frontend API calls for per-user tracking"
```

---

## Task 10: Убрать `is_completed` и `completed_at` из таблицы modules

**Files:**
- Modify: `server.ts:36-55`

**Step 1: Убрать колонки из CREATE TABLE**

В определении таблицы `modules` убрать строки:
- `is_completed INTEGER DEFAULT 0,`
- `completed_at TIMESTAMP`

И убрать миграцию `ALTER TABLE modules ADD COLUMN completed_at`.

**ВАЖНО:** Для продакшн-базы нужна миграция удаления колонок. Добавить:

```sql
DO $$ BEGIN
  ALTER TABLE modules DROP COLUMN IF EXISTS is_completed;
  ALTER TABLE modules DROP COLUMN IF EXISTS completed_at;
EXCEPTION WHEN undefined_column THEN NULL;
END $$
```

**Step 2: Обновить `PUT /api/modules/:id`**

Убедиться, что `/api/modules/:id` PUT (строка 1443-1447) не трогает `is_completed` — сейчас не трогает, всё ок.

**Step 3: Commit**

```bash
git add server.ts
git commit -m "feat: remove is_completed/completed_at from modules table (now in user_progress)"
```

---

## Task 11: Перезагрузить данные после логина

**Files:**
- Modify: `src/App.tsx:996-1005` (handlePaymentSuccess)

**Step 1: Обновить handlePaymentSuccess — перезагрузить модули и streak**

```typescript
const handlePaymentSuccess = (token: string) => {
  localStorage.setItem('accessToken', token);
  setAccessToken(token);
  setHasPaid(true);
  setShowPaymentModal(false);
  // Перезагрузить данные с учётом нового пользователя
  fetchModules();
  fetchStreak();
  if (pendingModuleId) {
    fetchModuleDetail(pendingModuleId);
    setPendingModuleId(null);
  }
};
```

**Step 2: Commit**

```bash
git add src/App.tsx
git commit -m "feat: reload modules and streak after payment/login"
```

---

## Порядок выполнения

1. Tasks 1-2: БД + хелпер (основа)
2. Tasks 3-8: Бэкенд эндпоинты (могут параллельно)
3. Tasks 9, 11: Фронтенд
4. Task 10: Очистка (последним, после проверки)

## Проверка

После всех задач:
1. Открыть приложение без токена — прогресс = 0, контента нет
2. Оплатить / залогиниться — прогресс = 0 (свежий пользователь)
3. Пройти урок, отметить выполненным — прогресс обновляется
4. Открыть в другом браузере с другим пользователем — прогресс независимый
5. Streak считается только по активности текущего пользователя
