# 10000h — Task List

> App theo dõi thời gian luyện tập theo concept "10,000 giờ để đạt mastery".
> Stack: React + Vite + TypeScript (client, port 5173) / Node + Express + PostgreSQL (server, port 3001)

---

## 🔴 BUG — Fix ngay

### TASK 1: Fix Heatmap API URL mismatch
**Status:** Open  
**Priority:** Critical

**Vấn đề:**  
Client gọi `/api/heatmap` nhưng server serve tại `/api/sessions/heatmap` → Heatmap page 404 hoàn toàn.

**File liên quan:**
- `client/src/lib/api.ts` line 106: `api.get<HeatmapDay[]>('/heatmap')`
- `server/src/routes/sessions.ts` line 71: `router.get('/heatmap', ...)`
- `server/src/index.ts` line 37: `app.use('/api/sessions', sessionsRouter)`

**Cách fix (chọn 1 trong 2):**
- Option A (đơn giản): Sửa client — đổi `api.get('/heatmap')` → `api.get('/sessions/heatmap')`
- Option B (cleaner): Tách heatmap route ra router riêng, mount tại `/api/heatmap` trong `server/src/index.ts`

---

### TASK 2: Fix Milestones query param mismatch
**Status:** Open  
**Priority:** Critical

**Vấn đề:**  
Client gửi `?category_id=X` (snake_case) nhưng server đọc `req.query.categoryId` (camelCase) → milestones luôn trả 400, CategoryDetail page không hiển thị milestones.

**File liên quan:**
- `client/src/lib/api.ts` line 118: `api.get<Milestone[]>(\`/milestones?category_id=${categoryId}\`)`
- `server/src/routes/milestones.ts` line 9: `const { categoryId } = req.query as { categoryId?: string }`

**Cách fix:**  
Sửa server — đổi `const { categoryId }` → `const { category_id: categoryId }` (destructure với alias), và update validation check tương ứng.

---

## 🟡 MISSING FEATURES

### TASK 3: Manual session logging
**Status:** Open  
**Priority:** High

**Vấn đề:**  
Hiện tại chỉ có thể log time qua Pomodoro timer. Không có cách nào log time thủ công (ví dụ: đã học 2 tiếng nhưng quên bật timer).

**Yêu cầu:**
- Thêm button "Log Time" trong `client/src/pages/CategoryDetail.tsx`
- Mở modal với form: duration (giờ + phút), date (default hôm nay), notes (optional)
- Gọi `POST /api/sessions` (endpoint đã có sẵn ở server)
- Sau khi save: invalidate queries `['categories']`, `['dashboard']`, `['milestones', id]`

**File liên quan:**
- `client/src/pages/CategoryDetail.tsx` — thêm button + modal
- `client/src/lib/api.ts` — `saveSession()` đã có, dùng lại
- `client/src/components/ui/Modal.tsx` — dùng Modal có sẵn

**Lưu ý:** Server `POST /api/sessions` nhận: `{ category_id, task_id?, duration_seconds, notes? }` — tự động update `categories.total_seconds` và `daily_totals` trong cùng transaction.

---

### TASK 4: Session history list
**Status:** Open  
**Priority:** Medium

**Vấn đề:**  
Không có chỗ nào để xem lịch sử các session đã log trong một category.

**Yêu cầu:**

*Server:*
- Thêm `GET /api/sessions?category_id=X` trong `server/src/routes/sessions.ts`
- Query: `SELECT * FROM sessions WHERE category_id = $1 ORDER BY created_at DESC LIMIT 50`
- Mount đã có: `app.use('/api/sessions', sessionsRouter)` trong `server/src/index.ts`

*Client:*
- Thêm `getSessions(categoryId: string)` vào `client/src/lib/api.ts`
- Thêm section "Recent Sessions" trong `client/src/pages/CategoryDetail.tsx` (dưới Tasks section)
- Hiển thị: date, duration, task name (nếu có), notes

---

### TASK 5: Pomodoro auto-start option
**Status:** Open  
**Priority:** Low

**Vấn đề:**  
Khi focus session kết thúc, timer dừng lại và user phải bấm nút để start break (và ngược lại).

**Yêu cầu:**
- Thêm toggle "Auto-start next session" trong `SettingsPanel` (`client/src/components/Pomodoro/PomodoroTimer.tsx` line 29)
- Lưu state `autoStart: boolean` vào `client/src/store/pomodoroStore.ts`
- Khi `autoStart = true`: trong `tick()` khi `timeLeft <= 1`, set `isRunning: true` thay vì `false`

---

## 🟢 IMPROVEMENTS

### TASK 6: Pomodoro store persistence
**Status:** Open  
**Priority:** Medium

**Vấn đề:**  
Zustand store không có `persist` middleware → refresh trang mất toàn bộ trạng thái timer.

**Yêu cầu:**
- Thêm `zustand/middleware` persist vào `client/src/store/pomodoroStore.ts`
- Persist các field: `focusDuration`, `breakDuration`, `completedPomodoros`, `selectedCategoryId`
- KHÔNG persist: `isRunning`, `isPaused`, `timeLeft`, `sessionStart` (timer nên reset khi refresh)

**Cách implement:**
```ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const usePomodoroStore = create<PomodoroStore>()(
  persist(
    (set, get) => ({ ... }),
    {
      name: 'pomodoro-store',
      partialize: (state) => ({
        focusDuration: state.focusDuration,
        breakDuration: state.breakDuration,
        completedPomodoros: state.completedPomodoros,
        selectedCategoryId: state.selectedCategoryId,
      }),
    }
  )
);
```

---

### TASK 7: Keyboard shortcuts cho Pomodoro
**Status:** Open  
**Priority:** Low

**Yêu cầu:**
- `Space` → Start / Pause / Resume timer
- `R` → Reset timer
- Implement trong `client/src/components/Pomodoro/PomodoroTimer.tsx` dùng `useEffect` + `keydown` event listener
- Chỉ active khi không focus vào input field (`e.target.tagName !== 'INPUT'`)

---

## Thứ tự ưu tiên

| # | Task | Effort | Impact |
|---|------|--------|--------|
| 1 | Fix Heatmap URL | ~5 phút | Critical |
| 2 | Fix Milestones param | ~5 phút | Critical |
| 3 | Manual session logging | ~1-2 giờ | High |
| 6 | Pomodoro persistence | ~30 phút | Medium |
| 4 | Session history | ~1 giờ | Medium |
| 5 | Pomodoro auto-start | ~30 phút | Low |
| 7 | Keyboard shortcuts | ~20 phút | Low |
