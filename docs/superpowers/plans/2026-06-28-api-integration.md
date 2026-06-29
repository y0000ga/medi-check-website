# Medi Check API Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace all mock data across all pages with real backend API calls, wiring auth, tokens, refresh, and all CRUD operations.

**Architecture:** A single `composables/useApi.ts` wraps `$fetch` with base URL, Bearer token injection, and automatic token refresh on 401. All pages call this composable instead of mock utils. A `middleware/auth.ts` guards all non-auth routes by checking `localStorage`.

**Tech Stack:** Nuxt 3, Vue 3, TypeScript, Nuxt UI (useToast for notifications), $fetch (Nuxt built-in)

## Global Constraints

- All responses follow `{ success: boolean, error: {...}|null, data: T|null }` — always access `.data` for payload
- Error messages extracted from `err.data?.error?.message ?? err.message ?? 'Unknown error'`
- All API calls use Bearer token from `localStorage.getItem('access_token')`
- Token refresh: `POST /auth/refresh` with `{ refresh_token: ... }` in body
- On refresh failure: clear tokens, navigate to `/login`
- All success operations: `useToast().add({ title: '成功', description: '...', color: 'green' })`
- All errors: `useToast().add({ title: '錯誤', description: msg, color: 'red' })`
- Base URL: `config.public.apiBaseUrl` from env var `NUXT_PUBLIC_API_BASE_URL=http://localhost:8000`
- API pagination uses `page` + `page_size` (not `limit`)
- `import.meta.client` — use this guard for any `localStorage` access (SSR safe)
- Routes from `~/constants/route.ts` — never hardcode route strings

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `.env` | Create | API base URL env var |
| `nuxt.config.ts` | Modify | Add `runtimeConfig.public.apiBaseUrl` |
| `composables/useApi.ts` | Create | Token auth, refresh, base URL wrapper |
| `middleware/auth.ts` | Create | Client-side route guard for non-auth pages |
| `pages/login.vue` | Modify | Call POST /auth/sign-in, save tokens, navigate to `/` |
| `pages/register.vue` | Modify | Call POST /auth/sign-up, navigate to `/login` |
| `layouts/default.vue` | Modify | GET /users/me for user display; POST /auth/logout |
| `pages/index.vue` | Modify | GET /schedule-matches + POST /histories/quick-check |
| `pages/medications/index.vue` | Modify | GET /medications with search/form filter/pagination |
| `pages/medications/new.vue` | Modify | GET /patients/options, POST /patients/{id}/medications |
| `pages/medications/[id].vue` | Modify | GET /medications/{id} |
| `pages/medications/[id]/edit.vue` | Modify | GET /medications/{id} prefill, PATCH /medications/{id} |
| `pages/schedules/index.vue` | Modify | GET /schedules with patient filter/pagination |
| `pages/schedules/new.vue` | Modify | GET /patients/options, GET /patients/{id}/medications, POST /medications/{id}/schedules |
| `pages/schedules/[id].vue` | Modify | GET /schedules/{id} |
| `pages/schedules/[id]/edit.vue` | Modify | GET /schedules/{id} prefill, PATCH /schedules/{id} |
| `pages/histories/index.vue` | Modify | GET /histories with date/patient/medication/status filters/pagination |
| `pages/histories/[id].vue` | Modify | GET /histories/{id} |
| `pages/histories/[id]/edit.vue` | Modify | GET /histories/{id} prefill, PATCH /histories/{id} |
| `pages/care-relationships/index.vue` | Modify | GET /care-relationships, GET /care-invitations, POST /patients, POST /care-invitations/me/*, POST /care-invitations/{id}/revoke|accept|decline |
| `pages/settings/profile/edit.vue` | Modify | GET /users/me prefill, PATCH /users/me |

---

## Task 1: Foundation — env, nuxt.config, useApi composable, auth middleware

**Files:**
- Create: `.env`
- Modify: `nuxt.config.ts`
- Create: `composables/useApi.ts`
- Create: `middleware/auth.ts`

**Interfaces:**
- Produces: `useApi()` returning `{ request<T>(path, options): Promise<ApiResponse<T>>, saveTokens(access, refresh), clearTokens(), getToken(), getRefreshToken() }`
- Produces: global `auth` middleware registered via `definePageMeta({ middleware: 'auth' })` on each page that needs protection

- [ ] **Step 1: Create .env**

```
NUXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

- [ ] **Step 2: Update nuxt.config.ts**

```typescript
export default defineNuxtConfig({
  ssr: true,
  devtools: { enabled: true },
  modules: ['@nuxt/ui', '@nuxtjs/tailwindcss', '@vueuse/nuxt'],
  css: ['~/assets/css/tailwind.css'],
  compatibilityDate: '2026-06-28',
  runtimeConfig: {
    public: {
      apiBaseUrl: '',
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'zh-TW' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#0f172a' },
      ],
      link: [
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap'
        }
      ],
      title: 'Medi Check Frontend',
    },
  },
  typescript: {
    strict: true,
  },
})
```

- [ ] **Step 3: Create composables/useApi.ts**

```typescript
// composables/useApi.ts

export interface ApiResponse<T> {
  success: boolean
  error: { statusCode: number; message: string; details?: { field: string; message: string; type: string }[] } | null
  data: T | null
}

let refreshPromise: Promise<string> | null = null

export const useApi = () => {
  const config = useRuntimeConfig()
  const router = useRouter()
  const baseURL = config.public.apiBaseUrl as string

  const getToken = (): string | null =>
    import.meta.client ? localStorage.getItem('access_token') : null

  const getRefreshToken = (): string | null =>
    import.meta.client ? localStorage.getItem('refresh_token') : null

  const clearTokens = () => {
    if (!import.meta.client) return
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
  }

  const saveTokens = (access: string, refresh: string) => {
    if (!import.meta.client) return
    localStorage.setItem('access_token', access)
    localStorage.setItem('refresh_token', refresh)
  }

  const doRefresh = async (): Promise<string> => {
    const refreshToken = getRefreshToken()
    if (!refreshToken) throw new Error('No refresh token')

    const res = await $fetch<ApiResponse<{ access_token: string; refresh_token: string; user_id: string }>>(
      `${baseURL}/auth/refresh`,
      { method: 'POST', body: { refresh_token: refreshToken } }
    )

    if (!res.success || !res.data) throw new Error('Refresh failed')
    saveTokens(res.data.access_token, res.data.refresh_token)
    return res.data.access_token
  }

  const refreshTokens = (): Promise<string> => {
    if (!refreshPromise) {
      refreshPromise = doRefresh().finally(() => { refreshPromise = null })
    }
    return refreshPromise
  }

  const request = async <T>(
    path: string,
    options: Parameters<typeof $fetch>[1] = {}
  ): Promise<ApiResponse<T>> => {
    const token = getToken()
    const headers: Record<string, string> = {
      ...(options.headers as Record<string, string> || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }

    try {
      return await $fetch<ApiResponse<T>>(path, { ...options, baseURL, headers })
    } catch (err: unknown) {
      const fetchErr = err as { status?: number; response?: { status?: number } }
      const status = fetchErr.status ?? fetchErr.response?.status

      if (status === 401) {
        try {
          const newToken = await refreshTokens()
          return await $fetch<ApiResponse<T>>(path, {
            ...options,
            baseURL,
            headers: { ...headers, Authorization: `Bearer ${newToken}` },
          })
        } catch {
          clearTokens()
          await router.push('/login')
          throw err
        }
      }
      throw err
    }
  }

  return { request, saveTokens, clearTokens, getToken, getRefreshToken }
}

export const extractApiError = (err: unknown): string => {
  const e = err as { data?: { error?: { message?: string } }; message?: string }
  return e?.data?.error?.message ?? e?.message ?? '操作失敗，請稍後再試'
}
```

- [ ] **Step 4: Create middleware/auth.ts**

```typescript
// middleware/auth.ts
export default defineNuxtRouteMiddleware((to) => {
  if (import.meta.server) return

  const publicPaths = ['/login', '/register', '/forgot-password', '/reset-password', '/health']
  if (publicPaths.some(p => to.path === p || to.path.startsWith(p + '/'))) return

  const token = localStorage.getItem('access_token')
  if (!token) return navigateTo('/login')
})
```

- [ ] **Step 5: Register middleware globally in nuxt.config.ts**

Add to `nuxt.config.ts` inside `defineNuxtConfig`:
```typescript
  routeRules: {
    '/login': { appMiddleware: false },
    '/register': { appMiddleware: false },
  },
```

Actually, instead of route rules, apply the middleware per-page using `definePageMeta({ middleware: 'auth' })` in each protected page. The middleware file at `middleware/auth.ts` is automatically available as `'auth'`.

- [ ] **Step 6: Verify TypeScript compiles**

Run: `npx nuxt typecheck`
Expected: No errors in the new files

- [ ] **Step 7: Commit**

```bash
git add .env nuxt.config.ts composables/useApi.ts middleware/auth.ts
git commit -m "feat: add API foundation — useApi composable, auth middleware, env config"
```

---

## Task 2: Auth — login, register, layout logout + user display

**Files:**
- Modify: `pages/login.vue`
- Modify: `pages/register.vue`
- Modify: `layouts/default.vue`

**Interfaces:**
- Consumes: `useApi()` → `saveTokens`, `clearTokens`, `getRefreshToken`, `extractApiError`
- Produces: tokens stored in localStorage after successful auth; default layout shows real user name/email

- [ ] **Step 1: Update pages/login.vue — fix handleLogin to use real API + save tokens**

Replace the `<script setup>` section (keep the template identical):

```typescript
<script setup lang="ts">
import AuthShell from '~/components/auth/AuthShell.vue'
import { ROUTE } from '~/constants/route'
import { validateLoginForm } from '~/utils/validation'
import { useApi, extractApiError } from '~/composables/useApi'

definePageMeta({ layout: 'auth' })

useHead({
  title: '登入 — Medi Check',
  meta: [{ name: 'description', content: '登入以繼續管理您的服藥與健康紀錄。' }],
})

const features = ['精準定時提醒', '多位家人管理', '醫療級資安保護']

const email        = ref('')
const password     = ref('')
const showPassword = ref(false)
const isSubmitting = ref(false)
const formError    = ref('')
const errors       = reactive<{ email?: string; password?: string }>({})
const router       = useRouter()
const { request, saveTokens } = useApi()

const clearFieldError = (field: keyof typeof errors) => {
  if (errors[field]) delete errors[field]
}

const handleLogin = async () => {
  formError.value = ''

  const result = validateLoginForm(email.value, password.value)
  errors.email    = result.errors.email
  errors.password = result.errors.password
  if (!result.valid) return

  isSubmitting.value = true
  try {
    const res = await request<{ user_id: string; access_token: string; refresh_token: string }>(
      '/auth/sign-in',
      { method: 'POST', body: { email: result.values.email, password: result.values.password } }
    )
    if (res.success && res.data) {
      saveTokens(res.data.access_token, res.data.refresh_token)
      await router.push('/')
    } else {
      formError.value = res.error?.message ?? '登入失敗，請檢查您的帳號與密碼。'
    }
  } catch (err: unknown) {
    formError.value = extractApiError(err) || '登入失敗，請檢查您的帳號與密碼。'
  } finally {
    isSubmitting.value = false
  }
}

const handleSocialLogin = (provider: 'google' | 'apple') => {
  console.warn(`[Medi Check] Social login via ${provider} is not yet implemented.`)
}
</script>
```

- [ ] **Step 2: Update pages/register.vue — fix handleRegister to use real API**

Replace the `<script setup>` section:

```typescript
<script setup lang="ts">
import AuthShell from '~/components/auth/AuthShell.vue'
import { ROUTE } from '~/constants/route'
import { validateRegisterForm } from '~/utils/registerValidation'
import { useApi, extractApiError } from '~/composables/useApi'

definePageMeta({ layout: 'auth' })

useHead({
  title: '註冊 — Medi Check',
  meta: [{ name: 'description', content: '建立您的帳號，開始管理您的服藥與健康紀錄。' }],
})

const features = [
  { icon: 'i-heroicons-bell-alert', text: '精準定時提醒，不再漏掉任何劑量' },
  { icon: 'i-heroicons-user-group', text: '多位家人管理，遠端掌握健康狀態' },
  { icon: 'i-heroicons-shield-check', text: '醫療級資安保護，您的數據隱私至上' },
]

const name            = ref('')
const email           = ref('')
const birthday        = ref('')
const password        = ref('')
const confirmPassword = ref('')
const agreedToTerms   = ref(false)
const showPassword    = ref(false)
const showConfirmPassword = ref(false)
const isSubmitting    = ref(false)
const formError       = ref('')
const errors = reactive<{
  name?: string; email?: string; birthday?: string
  password?: string; confirmPassword?: string; terms?: string
}>({})
const router = useRouter()
const { request } = useApi()

const today = new Date().toISOString().slice(0, 10)

const clearFieldError = (field: keyof typeof errors) => {
  if (errors[field]) delete errors[field]
}

const handleRegister = async () => {
  formError.value = ''

  const result = validateRegisterForm({
    name: name.value, email: email.value, birthday: birthday.value,
    password: password.value, confirmPassword: confirmPassword.value,
    agreedToTerms: agreedToTerms.value,
  })

  errors.name = result.errors.name; errors.email = result.errors.email
  errors.birthday = result.errors.birthday; errors.password = result.errors.password
  errors.confirmPassword = result.errors.confirmPassword; errors.terms = result.errors.terms
  if (!result.valid) return

  isSubmitting.value = true
  try {
    const res = await request<{ user_id: string; access_token: string; refresh_token: string }>(
      '/auth/sign-up',
      {
        method: 'POST',
        body: {
          name: result.values.name,
          email: result.values.email,
          birth_date: result.values.birthday ? new Date(result.values.birthday).toISOString() : null,
          password: result.values.password,
        },
      }
    )
    if (res.success) {
      await router.push(ROUTE.login())
    } else {
      formError.value = res.error?.message ?? '註冊失敗，請確認資料後重試。'
    }
  } catch (err: unknown) {
    formError.value = extractApiError(err) || '註冊失敗，請確認資料後重試。'
  } finally {
    isSubmitting.value = false
  }
}

const handleSocialLogin = (provider: 'google' | 'apple') => {
  console.warn(`[Medi Check] Social login via ${provider} is not yet implemented.`)
}
</script>
```

- [ ] **Step 3: Update layouts/default.vue — real user data + real logout**

Replace the `<script setup>` section (keep template identical):

```typescript
<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { useApi, extractApiError } from '~/composables/useApi'

const route = useRoute()
const router = useRouter()
const { request, clearTokens, getRefreshToken } = useApi()
const toast = useToast()

const drawerOpen = ref(false)

interface UserInfo { id: string; name: string; email: string; avatar_url: string | null }
const currentUser = ref<UserInfo>({ id: '', name: '…', email: '', avatar_url: null })
const userInitial = computed(() => currentUser.value.name.charAt(0) || '?')

onMounted(async () => {
  try {
    const res = await request<UserInfo>('/users/me')
    if (res.success && res.data) currentUser.value = res.data
  } catch {
    // silent — token expired handled by useApi
  }
})

const navItems = [
  { label: '首頁',     icon: 'i-heroicons-home',          to: '/' },
  { label: '藥品',     icon: 'i-heroicons-link',           to: ROUTE.medication.list() },
  { label: '排程',     icon: 'i-heroicons-clock',          to: ROUTE.schedule.list() },
  { label: '照護關係', icon: 'i-heroicons-user-group',     to: ROUTE.careRelationships.list() },
  { label: '歷史紀錄', icon: 'i-heroicons-calendar-days',  to: ROUTE.history.list() },
  { label: '設定',     icon: 'i-heroicons-cog-6-tooth',    to: ROUTE.setting.main() },
]

const isActive = (to: string): boolean => {
  if (to === '/') return route.path === '/'
  return route.path === to || route.path.startsWith(to + '/')
}

const handleLogout = async () => {
  drawerOpen.value = false
  const refreshToken = getRefreshToken()
  try {
    if (refreshToken) {
      await request('/auth/logout', { method: 'POST', body: { refresh_token: refreshToken } })
    }
  } catch { /* ignore logout errors */ } finally {
    clearTokens()
    await router.push(ROUTE.login())
  }
}

watch(() => route.path, () => { drawerOpen.value = false })
</script>
```

- [ ] **Step 4: Add auth middleware to default layout**

In `layouts/default.vue`, inside the `<script setup>` at the top add:
```typescript
definePageMeta({ middleware: 'auth' })
```

Wait — `definePageMeta` is for pages, not layouts. For middleware in layouts, the pattern is to apply it in each page that uses the layout, or use a global middleware. 

Instead, register the middleware as **global** by naming it with a `.global.ts` suffix:

Rename `middleware/auth.ts` to `middleware/auth.global.ts`. Global middleware runs on every route automatically. The middleware already skips `/login`, `/register`, etc.

Update Step 4 of Task 1: the middleware file should be `middleware/auth.global.ts`.

- [ ] **Step 5: Verify login works manually**

Start dev server: `npm run dev`
1. Navigate to `http://localhost:3000/login`
2. Enter credentials → should redirect to `/` after success
3. Check localStorage for `access_token` and `refresh_token`
4. Navigate to `http://localhost:3000/` (no token) → should redirect to `/login`

- [ ] **Step 6: Commit**

```bash
git add pages/login.vue pages/register.vue layouts/default.vue middleware/auth.global.ts
git commit -m "feat: wire auth API — login/register save tokens, logout clears tokens, layout shows real user"
```

---

## Task 3: Home Page — schedule-matches + quick-check

**Files:**
- Modify: `pages/index.vue`

**Interfaces:**
- Consumes: `useApi()` → `request`
- Consumes: `GET /schedule-matches?from_date=YYYY-MM-DD&to_date=YYYY-MM-DD&patient_ids[]=...`
- Consumes: `POST /histories/quick-check` with `{ schedule_id, medication_id, scheduled_at }`
- API `ScheduleEventResponse`: `{ schedule_id, patient_id, patient_name, medication_id, medication_name, medication_dosage_form, scheduled_at (ISO), amount, dose_unit, history: { id, status, intake_at } | null }`

- [ ] **Step 1: Update pages/index.vue script section — replace mock data with API**

Keep the entire template unchanged. Replace the entire `<script setup>` section:

```typescript
<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { useApi, extractApiError } from '~/composables/useApi'

definePageMeta({ middleware: 'auth' })

// ── Types ──────────────────────────────────────────────────────────────

interface HistoryEvent {
  id: string
  status: 'pending' | 'taken' | 'overdue' | 'missed'
  intake_at: string | null
}

interface ScheduleEvent {
  schedule_id: string
  patient_id: string
  patient_name: string
  medication_id: string
  medication_name: string
  medication_dosage_form: string
  scheduled_at: string
  amount: number
  dose_unit: string | null
  history: HistoryEvent | null
}

interface MedicationEvent {
  id: string            // schedule_id (used as key)
  historyId?: string    // history.id if exists
  date: string
  time: string
  medicationName: string
  patientName: string
  patientId: string
  medicationId: string
  form: string
  dosage: string
  unit: string
  status: 'pending' | 'taken' | 'overdue'
  takenAt?: string
  scheduleId: string
  scheduledAt: string
}

// ── Date utilities ──────────────────────────────────────────────────────

const localDateStr = (d: Date): string => {
  const y  = d.getFullYear()
  const mo = String(d.getMonth() + 1).padStart(2, '0')
  const da = String(d.getDate()).padStart(2, '0')
  return `${y}-${mo}-${da}`
}

const ZH_DAY  = ['日', '一', '二', '三', '四', '五', '六']
const dayAbbr = (d: Date) => ZH_DAY[d.getDay()]
const isToday = (d: Date) => localDateStr(d) === localDateStr(new Date())
const isSameDay = (a: Date, b: Date) => localDateStr(a) === localDateStr(b)

const getWeekStart = (date: Date): Date => {
  const d   = new Date(date)
  const dow = d.getDay()
  d.setDate(d.getDate() + (dow === 0 ? -6 : 1 - dow))
  d.setHours(0, 0, 0, 0)
  return d
}

const STATUS_LABEL: Record<string, string> = {
  pending: '待服用', taken: '已服用', overdue: '已逾時', missed: '已逾時',
}

// ── Reactive state ──────────────────────────────────────────────────────

const selectedDate  = ref(new Date())
const isLoading     = ref(false)
const filterOpen    = ref(false)
const filterPatient = ref('')
const filterMed     = ref('')
const filterStatus  = ref('')
const events        = ref<MedicationEvent[]>([])
const { request } = useApi()
const toast = useToast()
const router = useRouter()

useHead({ title: '服藥紀錄 — Medi Check' })

// ── Week navigation ─────────────────────────────────────────────────────

const weekDays = computed(() =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date(getWeekStart(selectedDate.value))
    d.setDate(d.getDate() + i)
    return d
  })
)

const prevWeek = () => {
  const d = new Date(selectedDate.value)
  d.setDate(d.getDate() - 7)
  selectedDate.value = d
}

const nextWeek = () => {
  const d = new Date(selectedDate.value)
  d.setDate(d.getDate() + 7)
  selectedDate.value = d
}

const headerDate = computed(() => {
  const d = selectedDate.value
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`
})

// ── API fetch ───────────────────────────────────────────────────────────

const mapStatus = (e: ScheduleEvent): 'pending' | 'taken' | 'overdue' => {
  if (!e.history) {
    const scheduledTime = new Date(e.scheduled_at)
    return scheduledTime < new Date() ? 'overdue' : 'pending'
  }
  if (e.history.status === 'taken') return 'taken'
  if (e.history.status === 'missed') return 'overdue'
  return 'pending'
}

const fetchEvents = async () => {
  isLoading.value = true
  try {
    const start = getWeekStart(selectedDate.value)
    const end   = new Date(start)
    end.setDate(end.getDate() + 6)
    const from = localDateStr(start)
    const to   = localDateStr(end)

    const res = await request<{ from_date: string; to_date: string; list: ScheduleEvent[] }>(
      `/schedule-matches?from_date=${from}&to_date=${to}`
    )

    if (res.success && res.data) {
      events.value = res.data.list.map(e => {
        const scheduledDate = new Date(e.scheduled_at)
        const time = `${String(scheduledDate.getHours()).padStart(2, '0')}:${String(scheduledDate.getMinutes()).padStart(2, '0')}`
        const takenAt = e.history?.intake_at
          ? (() => { const d = new Date(e.history!.intake_at!); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` })()
          : undefined

        return {
          id:           e.schedule_id,
          historyId:    e.history?.id,
          date:         localDateStr(scheduledDate),
          time,
          medicationName:  e.medication_name,
          patientName:     e.patient_name,
          patientId:       e.patient_id,
          medicationId:    e.medication_id,
          form:            e.medication_dosage_form,
          dosage:          String(e.amount),
          unit:            e.dose_unit ?? '',
          status:          mapStatus(e),
          takenAt,
          scheduleId:      e.schedule_id,
          scheduledAt:     e.scheduled_at,
        }
      })
    }
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
}

watch(
  () => [localDateStr(getWeekStart(selectedDate.value))],
  fetchEvents,
  { immediate: true }
)

// ── Filter options (derived from API data) ───────────────────────────────

const patientOptions = computed(() => {
  const seen = new Set<string>()
  const opts = [{ label: '所有對象', value: '' }]
  for (const e of events.value) {
    if (!seen.has(e.patientId)) {
      seen.add(e.patientId)
      opts.push({ label: e.patientName, value: e.patientId })
    }
  }
  return opts
})

const medOptions = computed(() => {
  const seen = new Set<string>()
  const opts = [{ label: '所有藥物', value: '' }]
  for (const e of events.value) {
    if (!seen.has(e.medicationId)) {
      seen.add(e.medicationId)
      opts.push({ label: e.medicationName, value: e.medicationId })
    }
  }
  return opts
})

const statusOptions = [
  { label: '所有狀態', value: '' },
  { label: '待服用',   value: 'pending' },
  { label: '已服用',   value: 'taken' },
  { label: '已逾時',   value: 'overdue' },
]

const hasFilters = computed(() => !!(filterPatient.value || filterMed.value || filterStatus.value))

const resetFilters = () => {
  filterPatient.value = ''
  filterMed.value     = ''
  filterStatus.value  = ''
}

// ── Filtered events ─────────────────────────────────────────────────────

const filteredEvents = computed(() => {
  const ds = localDateStr(selectedDate.value)
  return events.value
    .filter(e => e.date === ds)
    .filter(e => !filterPatient.value || e.patientId    === filterPatient.value)
    .filter(e => !filterMed.value     || e.medicationId === filterMed.value)
    .filter(e => !filterStatus.value  || e.status        === filterStatus.value)
    .sort((a, b) => a.time.localeCompare(b.time))
})

// ── Helpers ─────────────────────────────────────────────────────────────

const getPeriod = (time: string) =>
  parseInt(time.split(':')[0], 10) < 12 ? '上午' : '下午'

// ── Actions ─────────────────────────────────────────────────────────────

const handleConfirm = async (id: string) => {
  const ev = events.value.find(e => e.id === id)
  if (!ev) return
  try {
    const res = await request('/histories/quick-check', {
      method: 'POST',
      body: { schedule_id: ev.scheduleId, medication_id: ev.medicationId, scheduled_at: ev.scheduledAt },
    })
    if (res.success) {
      const now = new Date()
      const t = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      ev.status  = 'taken'
      ev.takenAt = t
      toast.add({ title: '已確認服用', color: 'green' })
    }
  } catch (err: unknown) {
    toast.add({ title: '確認失敗', description: extractApiError(err), color: 'red' })
  }
}

const handleLateConfirm = (id: string) => {
  const ev = events.value.find(e => e.id === id)
  if (ev) router.push(ROUTE.history.edit(ev.historyId ?? id))
}
</script>
```

- [ ] **Step 2: Verify home page loads schedule data**

Run `npm run dev`, navigate to `/`, verify events appear for current week. Check network tab to confirm API call to `/schedule-matches`.

- [ ] **Step 3: Commit**

```bash
git add pages/index.vue
git commit -m "feat: home page — fetch schedule-matches from API, quick-check wired"
```

---

## Task 4: Medications — index, new, detail, edit

**Files:**
- Modify: `pages/medications/index.vue`
- Modify: `pages/medications/new.vue`
- Modify: `pages/medications/[id].vue`
- Modify: `pages/medications/[id]/edit.vue`

**Interfaces:**
- Consumes: `GET /medications?search=&dosage_form=&page=&page_size=20`
- Consumes: `GET /patients/options` → `{ list: [{ id, name }] }`
- Consumes: `POST /patients/{patient_id}/medications` with `{ dosage_form, name, note? }`
- Consumes: `GET /medications/{medication_id}` → `MedicationDetailResponse`
- Consumes: `PATCH /medications/{medication_id}` with `{ dosage_form?, name?, note? }`
- `MedicationResponse`: `{ id, dosage_form, patient_id, patient_name, name }`
- `MedicationDetailResponse`: `{ id, dosage_form, patient_id, patient_name, name, note, permission_level }`

- [ ] **Step 1: Update pages/medications/index.vue**

Replace entire `<script setup>` section (keep template):

```typescript
<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { useApi, extractApiError } from '~/composables/useApi'

definePageMeta({ middleware: 'auth' })
useHead({ title: '藥品 — Medi Check' })

const HINTS = [
  { icon: 'i-heroicons-bell-alert',   label: '精準提醒', desc: '設定個人化鬧鐘，不再漏掉任何一劑藥物。' },
  { icon: 'i-heroicons-clock',         label: '用藥履歷', desc: '完整記錄服藥時間，提供醫師精確參考。' },
  { icon: 'i-heroicons-user-group',    label: '家人共享', desc: '隨時查看家中長輩或小孩的服藥進度。' },
]

interface Medication { id: string; dosage_form: string; patient_id: string; patient_name: string; name: string }

const PAGE_SIZE = 20
const searchQuery = ref('')
const filterForm  = ref('')
const currentPage = ref(1)
const isLoading   = ref(false)
const medications = ref<Medication[]>([])
const totalSize   = ref(0)
const { request } = useApi()
const toast = useToast()

const DOSAGE_FORM_LABELS: Record<string, string> = {
  tablet: '錠劑', capsule: '膠囊', softgel: '軟膠囊', pill: '丸劑',
  liquid: '液劑', syrup: '糖漿', suspension: '懸浮液', drops: '滴劑',
  powder: '散劑', granule: '顆粒', sachet: '沖劑', injection: '注射劑',
  vial: '瓶裝注射', ampoule: '安瓿', inhaler: '吸入劑', spray: '噴霧劑',
  nebulizer_solution: '霧化液', cream: '乳霜', ointment: '藥膏', gel: '凝膠',
  lotion: '乳液', patch: '貼片', suppository: '栓劑', eye_drops: '眼藥水',
  ear_drops: '耳滴劑', nasal_spray: '鼻噴劑', other: '其他',
}

const formFilterOptions = computed(() => [
  { label: '所有劑型', value: '' },
  ...Object.entries(DOSAGE_FORM_LABELS).map(([k, v]) => ({ label: v, value: k })),
])

const getFormMeta = (form: string) => {
  const map: Record<string, { icon: string; bgClass: string; textClass: string }> = {
    tablet:  { icon: 'i-heroicons-square-2-stack', bgClass: 'bg-blue-100', textClass: 'text-blue-600' },
    capsule: { icon: 'i-heroicons-beaker',          bgClass: 'bg-purple-100', textClass: 'text-purple-600' },
    liquid:  { icon: 'i-heroicons-beaker',          bgClass: 'bg-teal-100', textClass: 'text-teal-600' },
    patch:   { icon: 'i-heroicons-square-2-stack',  bgClass: 'bg-orange-100', textClass: 'text-orange-600' },
  }
  return map[form] ?? { icon: 'i-heroicons-archive-box', bgClass: 'bg-surface-variant', textClass: 'text-on-surface-variant' }
}

const totalPages = computed(() => Math.max(1, Math.ceil(totalSize.value / PAGE_SIZE)))

let searchTimer: ReturnType<typeof setTimeout> | null = null

const fetchMedications = async () => {
  isLoading.value = true
  try {
    const params = new URLSearchParams()
    params.set('page', String(currentPage.value))
    params.set('page_size', String(PAGE_SIZE))
    if (searchQuery.value.trim()) params.set('search', searchQuery.value.trim())
    if (filterForm.value) params.set('dosage_form', filterForm.value)

    const res = await request<{ page: number; total_size: number; list: Medication[] }>(
      `/medications?${params}`
    )
    if (res.success && res.data) {
      medications.value = res.data.list
      totalSize.value   = res.data.total_size
    }
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
}

watch([filterForm, currentPage], fetchMedications)
watch(searchQuery, () => {
  currentPage.value = 1
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(fetchMedications, 400)
})

onMounted(fetchMedications)

const pageRange = computed((): (number | string)[] => {
  const n = totalPages.value
  if (n <= 7) return Array.from({ length: n }, (_, i) => i + 1)
  const cur = currentPage.value
  const range: (number | string)[] = [1]
  if (cur > 3) range.push('...')
  for (let i = Math.max(2, cur - 1); i <= Math.min(n - 1, cur + 1); i++) range.push(i)
  if (cur < n - 2) range.push('...')
  range.push(n)
  return range
})

const prevPage = () => { if (currentPage.value > 1) currentPage.value-- }
const nextPage = () => { if (currentPage.value < totalPages.value) currentPage.value++ }

const resetSearch = () => {
  searchQuery.value = ''
  filterForm.value  = ''
  currentPage.value = 1
}
</script>
```

Also update the template's medication list to use `med.dosage_form` instead of `med.form`, `med.name` (no subname), `med.patient_name` instead of `med.patientName`. In the template, change:
- `getFormMeta(med.form)` → `getFormMeta(med.dosage_form)`
- `med.patientName` → `med.patient_name`
- Remove `med.subname` reference
- `pagedMeds` → `medications` (API already handles pagination)

- [ ] **Step 2: Update pages/medications/new.vue — replace mock patients with API**

In the `<script setup>` of `pages/medications/new.vue`, find where `MOCK_PATIENTS` is used and replace with:

```typescript
// Add to imports:
import { useApi, extractApiError } from '~/composables/useApi'

// Add after existing state declarations:
const { request } = useApi()
const toast = useToast()

interface PatientOption { id: string; name: string; avatar_url: string | null }
const patients = ref<PatientOption[]>([])
const patientsLoading = ref(false)

const fetchPatients = async () => {
  patientsLoading.value = true
  try {
    const res = await request<{ list: PatientOption[] }>('/patients/options')
    if (res.success && res.data) patients.value = res.data.list
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    patientsLoading.value = false
  }
}

onMounted(fetchPatients)
```

Also update the submit handler (Step 3 confirm) to call the real API:
```typescript
const handleSubmit = async () => {
  if (!selectedPatient.value) return
  isSubmitting.value = true
  try {
    const res = await request(
      `/patients/${selectedPatient.value.id}/medications`,
      {
        method: 'POST',
        body: {
          name: form.name.trim(),
          dosage_form: form.dosageForm,
          note: form.note.trim() || null,
        },
      }
    )
    if (res.success) {
      toast.add({ title: '新增成功', description: '藥品已建立', color: 'green' })
      await router.push(ROUTE.medication.list())
    } else {
      toast.add({ title: '新增失敗', description: res.error?.message ?? '請確認資料後重試', color: 'red' })
    }
  } catch (err: unknown) {
    toast.add({ title: '新增失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSubmitting.value = false
  }
}
```

Replace `MOCK_PATIENTS` reference with `patients` computed with patientSearch filter:
```typescript
const pagedPatients = computed(() => {
  const q = patientSearch.value.trim().toLowerCase()
  return patients.value.filter(p => !q || p.name.toLowerCase().includes(q))
})
```

- [ ] **Step 3: Update pages/medications/[id].vue — fetch real medication detail**

Replace the mock data fetching in `<script setup>` with:

```typescript
<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { useApi, extractApiError } from '~/composables/useApi'

definePageMeta({ middleware: 'auth' })

const route = useRoute()
const { request } = useApi()
const toast = useToast()

interface MedDetail {
  id: string; dosage_form: string; patient_id: string; patient_name: string
  name: string; note: string | null; permission_level: string
}

const med       = ref<MedDetail | null>(null)
const isLoading = ref(true)

const getFormMeta = (form: string) => {
  const map: Record<string, { icon: string; bgClass: string; textClass: string }> = {
    tablet:  { icon: 'i-heroicons-square-2-stack', bgClass: 'bg-blue-100', textClass: 'text-blue-600' },
    capsule: { icon: 'i-heroicons-beaker',          bgClass: 'bg-purple-100', textClass: 'text-purple-600' },
    liquid:  { icon: 'i-heroicons-beaker',          bgClass: 'bg-teal-100', textClass: 'text-teal-600' },
  }
  return map[form] ?? { icon: 'i-heroicons-archive-box', bgClass: 'bg-surface-variant', textClass: 'text-on-surface-variant' }
}

const DOSAGE_FORM_LABELS: Record<string, string> = {
  tablet: '錠劑', capsule: '膠囊', liquid: '液劑', patch: '貼片',
  softgel: '軟膠囊', pill: '丸劑', syrup: '糖漿', suspension: '懸浮液',
  drops: '滴劑', powder: '散劑', granule: '顆粒', sachet: '沖劑',
  injection: '注射劑', vial: '瓶裝注射', ampoule: '安瓿', inhaler: '吸入劑',
  spray: '噴霧劑', nebulizer_solution: '霧化液', cream: '乳霜', ointment: '藥膏',
  gel: '凝膠', lotion: '乳液', suppository: '栓劑', eye_drops: '眼藥水',
  ear_drops: '耳滴劑', nasal_spray: '鼻噴劑', other: '其他',
}

onMounted(async () => {
  try {
    const res = await request<MedDetail>(`/medications/${route.params.id}`)
    if (res.success && res.data) med.value = res.data
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
})
</script>
```

Update the template to use `med.dosage_form`, `DOSAGE_FORM_LABELS[med.dosage_form]`, `med.patient_name`, `med.note`.

- [ ] **Step 4: Update pages/medications/[id]/edit.vue — prefill + PATCH**

```typescript
<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { useApi, extractApiError } from '~/composables/useApi'

definePageMeta({ middleware: 'auth' })

const route  = useRoute()
const router = useRouter()
const { request } = useApi()
const toast = useToast()

const DOSAGE_FORMS = ['tablet','capsule','softgel','pill','liquid','syrup','suspension','drops',
  'powder','granule','sachet','injection','vial','ampoule','inhaler','spray',
  'nebulizer_solution','cream','ointment','gel','lotion','patch','suppository',
  'eye_drops','ear_drops','nasal_spray','other']

const DOSAGE_FORM_LABELS: Record<string, string> = {
  tablet: '錠劑', capsule: '膠囊', softgel: '軟膠囊', pill: '丸劑',
  liquid: '液劑', syrup: '糖漿', suspension: '懸浮液', drops: '滴劑',
  powder: '散劑', granule: '顆粒', sachet: '沖劑', injection: '注射劑',
  vial: '瓶裝注射', ampoule: '安瓿', inhaler: '吸入劑', spray: '噴霧劑',
  nebulizer_solution: '霧化液', cream: '乳霜', ointment: '藥膏', gel: '凝膠',
  lotion: '乳液', patch: '貼片', suppository: '栓劑', eye_drops: '眼藥水',
  ear_drops: '耳滴劑', nasal_spray: '鼻噴劑', other: '其他',
}

const dosageFormOptions = DOSAGE_FORMS.map(f => ({ label: DOSAGE_FORM_LABELS[f] ?? f, value: f }))

const form = reactive({ name: '', dosageForm: '', note: '' })
const errors = reactive<{ name?: string; dosageForm?: string }>({})
const isLoading   = ref(true)
const isSaving    = ref(false)
const patientName = ref('')

onMounted(async () => {
  try {
    const res = await request<{
      id: string; dosage_form: string; patient_id: string; patient_name: string; name: string; note: string | null
    }>(`/medications/${route.params.id}`)
    if (res.success && res.data) {
      form.name       = res.data.name
      form.dosageForm = res.data.dosage_form
      form.note       = res.data.note ?? ''
      patientName.value = res.data.patient_name
    }
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
})

const handleSave = async () => {
  errors.name = form.name.trim() ? undefined : '請輸入藥品名稱'
  errors.dosageForm = form.dosageForm ? undefined : '請選擇劑型'
  if (errors.name || errors.dosageForm) return

  isSaving.value = true
  try {
    const res = await request(`/medications/${route.params.id}`, {
      method: 'PATCH',
      body: { name: form.name.trim(), dosage_form: form.dosageForm, note: form.note.trim() || null },
    })
    if (res.success) {
      toast.add({ title: '更新成功', color: 'green' })
      await router.push(ROUTE.medication.detail(String(route.params.id)))
    } else {
      toast.add({ title: '更新失敗', description: res.error?.message, color: 'red' })
    }
  } catch (err: unknown) {
    toast.add({ title: '更新失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSaving.value = false
  }
}
</script>
```

- [ ] **Step 5: Verify medication pages work**

1. Navigate to `/medications` — real list appears
2. Click a medication → detail page shows real data
3. Click Edit → form prefilled, save updates medication

- [ ] **Step 6: Commit**

```bash
git add pages/medications/
git commit -m "feat: medications pages — wired to real API (list, detail, new, edit)"
```

---

## Task 5: Schedules — index, new, detail, edit

**Files:**
- Modify: `pages/schedules/index.vue`
- Modify: `pages/schedules/new.vue`
- Modify: `pages/schedules/[id].vue`
- Modify: `pages/schedules/[id]/edit.vue`

**Interfaces:**
- Consumes: `GET /schedules?patient_ids[]=&page=&page_size=20`
- Consumes: `GET /patients/options` → `{ list: [{ id, name }] }`
- Consumes: `GET /patients/{patient_id}/medications` → `{ list: [{ id, name, dosage_form }] }`
- Consumes: `POST /medications/{medication_id}/schedules` with CreateScheduleBody
- Consumes: `GET /schedules/{schedule_id}` → ScheduleDetailResponse
- Consumes: `PATCH /schedules/{schedule_id}` with EditScheduleBody
- `ScheduleDetailResponse`: `{ id, patient_id, patient_name, medication_id, medication_name, medication_dosage_form, timezone, start_date, time_slots, amount, dose_unit, frequency_unit, interval, weekdays, end_type, until_date, occurrence_count }`

- [ ] **Step 1: Update pages/schedules/index.vue**

```typescript
<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { useApi, extractApiError } from '~/composables/useApi'

definePageMeta({ middleware: 'auth' })
useHead({ title: '排程 — Medi Check' })

interface ScheduleItem {
  id: string; patient_id: string; patient_name: string
  medication_id: string; medication_name: string; medication_dosage_form: string
  timezone: string; start_date: string; time_slots: string[]
  amount: number; dose_unit: string | null; frequency_unit: string | null
  interval: number | null; end_type: string | null
}

const PAGE_SIZE      = 20
const currentPage    = ref(1)
const filterPatient  = ref('')
const isLoading      = ref(false)
const schedules      = ref<ScheduleItem[]>([])
const totalSize      = ref(0)
const patients       = ref<{ id: string; name: string }[]>([])
const { request }    = useApi()
const toast          = useToast()

const patientOptions = computed(() => [
  { label: '所有照護對象', value: '' },
  ...patients.value.map(p => ({ label: p.name, value: p.id })),
])

const totalPages = computed(() => Math.max(1, Math.ceil(totalSize.value / PAGE_SIZE)))

const fetchPatients = async () => {
  try {
    const res = await request<{ list: { id: string; name: string }[] }>('/patients/options')
    if (res.success && res.data) patients.value = res.data.list
  } catch { /* silent */ }
}

const fetchSchedules = async () => {
  isLoading.value = true
  try {
    const params = new URLSearchParams()
    params.set('page', String(currentPage.value))
    params.set('page_size', String(PAGE_SIZE))
    if (filterPatient.value) params.append('patient_ids', filterPatient.value)

    const res = await request<{ page: number; total_size: number; list: ScheduleItem[] }>(
      `/schedules?${params}`
    )
    if (res.success && res.data) {
      schedules.value = res.data.list
      totalSize.value = res.data.total_size
    }
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
}

watch([filterPatient, currentPage], fetchSchedules)

onMounted(() => { fetchPatients(); fetchSchedules() })

const formatFrequency = (s: ScheduleItem): string => {
  if (!s.frequency_unit) return '單次'
  const unit = { day: '天', week: '週', month: '月', year: '年' }[s.frequency_unit] ?? s.frequency_unit
  return `每 ${s.interval ?? 1} ${unit}`
}
</script>
```

- [ ] **Step 2: Update pages/schedules/new.vue — real patients + medications + submit**

In the existing schedule new page, replace mock data sections:

```typescript
// Add to script setup:
import { useApi, extractApiError } from '~/composables/useApi'

const { request } = useApi()
const toast = useToast()

interface PatientOption { id: string; name: string }
interface MedOption { id: string; name: string; dosage_form: string }

const patients    = ref<PatientOption[]>([])
const medications = ref<MedOption[]>([])
const medsLoading = ref(false)

const fetchPatients = async () => {
  const res = await request<{ list: PatientOption[] }>('/patients/options')
  if (res.success && res.data) patients.value = res.data.list
}

const fetchMedications = async (patientId: string) => {
  if (!patientId) { medications.value = []; return }
  medsLoading.value = true
  try {
    const res = await request<{ page: number; total_size: number; list: MedOption[] }>(
      `/patients/${patientId}/medications`
    )
    if (res.success && res.data) medications.value = res.data.list
  } catch { medications.value = [] } finally { medsLoading.value = false }
}

onMounted(fetchPatients)

// When patient selected (Step 1 → Step 2), trigger fetchMedications:
watch(selectedPatientId, (id) => { if (id) fetchMedications(id) })

// Replace pagedPatients:
const pagedPatients = computed(() => {
  const q = patientSearch.value.trim().toLowerCase()
  return patients.value.filter(p => !q || p.name.toLowerCase().includes(q))
})

// Replace handleSubmit (Step 3):
const handleSubmit = async () => {
  if (!selectedMedication.value) return
  isSubmitting.value = true
  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Taipei'
    const body: Record<string, unknown> = {
      timezone,
      start_date: form.startDate,
      time_slots: form.timeSlots,
      amount: Number(form.amount),
      dose_unit: form.doseUnit || null,
      frequency_unit: form.endType === null ? null : form.frequencyUnit || null,
      interval: form.interval ? Number(form.interval) : null,
      weekdays: form.weekdays?.length ? form.weekdays : null,
      end_type: form.endType || null,
      until_date: form.untilDate || null,
      occurrence_count: form.occurrenceCount ? Number(form.occurrenceCount) : null,
    }

    const res = await request(
      `/medications/${selectedMedication.value.id}/schedules`,
      { method: 'POST', body }
    )
    if (res.success) {
      toast.add({ title: '新增成功', description: '排程已建立', color: 'green' })
      await router.push(ROUTE.schedule.list())
    } else {
      toast.add({ title: '新增失敗', description: res.error?.message, color: 'red' })
    }
  } catch (err: unknown) {
    toast.add({ title: '新增失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSubmitting.value = false
  }
}
```

- [ ] **Step 3: Update pages/schedules/[id].vue — fetch real schedule detail**

```typescript
<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { useApi, extractApiError } from '~/composables/useApi'

definePageMeta({ middleware: 'auth' })

const route   = useRoute()
const { request } = useApi()
const toast   = useToast()

interface Schedule {
  id: string; patient_name: string; medication_name: string; medication_dosage_form: string
  timezone: string; start_date: string; time_slots: string[]; amount: number
  dose_unit: string | null; frequency_unit: string | null; interval: number | null
  weekdays: number[] | null; end_type: string | null; until_date: string | null
  occurrence_count: number | null
}

const schedule  = ref<Schedule | null>(null)
const isLoading = ref(true)

const FREQUENCY_LABELS: Record<string, string> = {
  day: '天', week: '週', month: '月', year: '年',
}

const formatFrequency = (s: Schedule): string => {
  if (!s.frequency_unit) return '單次'
  return `每 ${s.interval ?? 1} ${FREQUENCY_LABELS[s.frequency_unit] ?? s.frequency_unit}`
}

onMounted(async () => {
  try {
    const res = await request<Schedule>(`/schedules/${route.params.id}`)
    if (res.success && res.data) schedule.value = res.data
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
})
</script>
```

- [ ] **Step 4: Update pages/schedules/[id]/edit.vue — prefill + PATCH**

```typescript
<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { useApi, extractApiError } from '~/composables/useApi'

definePageMeta({ middleware: 'auth' })

const route  = useRoute()
const router = useRouter()
const { request } = useApi()
const toast  = useToast()

const form = reactive({
  timezone: 'Asia/Taipei', startDate: '', timeSlots: ['08:00'], amount: 1,
  doseUnit: '', frequencyUnit: '', interval: 1, weekdays: [] as number[],
  endType: '', untilDate: '', occurrenceCount: 2,
})
const isLoading = ref(true)
const isSaving  = ref(false)

onMounted(async () => {
  try {
    const res = await request<{
      timezone: string; start_date: string; time_slots: string[]
      amount: number; dose_unit: string | null; frequency_unit: string | null
      interval: number | null; weekdays: number[] | null; end_type: string | null
      until_date: string | null; occurrence_count: number | null
    }>(`/schedules/${route.params.id}`)
    if (res.success && res.data) {
      const d = res.data
      form.timezone       = d.timezone
      form.startDate      = d.start_date
      form.timeSlots      = d.time_slots
      form.amount         = d.amount
      form.doseUnit       = d.dose_unit ?? ''
      form.frequencyUnit  = d.frequency_unit ?? ''
      form.interval       = d.interval ?? 1
      form.weekdays       = d.weekdays ?? []
      form.endType        = d.end_type ?? ''
      form.untilDate      = d.until_date ?? ''
      form.occurrenceCount = d.occurrence_count ?? 2
    }
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
})

const handleSave = async () => {
  isSaving.value = true
  try {
    const body: Record<string, unknown> = {
      timezone: form.timezone, start_date: form.startDate,
      time_slots: form.timeSlots, amount: Number(form.amount),
      dose_unit: form.doseUnit || null,
      frequency_unit: form.endType ? (form.frequencyUnit || null) : null,
      interval: form.interval ? Number(form.interval) : null,
      weekdays: form.weekdays.length ? form.weekdays : null,
      end_type: form.endType || null,
      until_date: form.untilDate || null,
      occurrence_count: form.occurrenceCount ? Number(form.occurrenceCount) : null,
    }
    const res = await request(`/schedules/${route.params.id}`, { method: 'PATCH', body })
    if (res.success) {
      toast.add({ title: '更新成功', color: 'green' })
      await router.push(ROUTE.schedule.detail(String(route.params.id)))
    } else {
      toast.add({ title: '更新失敗', description: res.error?.message, color: 'red' })
    }
  } catch (err: unknown) {
    toast.add({ title: '更新失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSaving.value = false
  }
}
</script>
```

- [ ] **Step 5: Commit**

```bash
git add pages/schedules/
git commit -m "feat: schedules pages — wired to real API (list, detail, new, edit)"
```

---

## Task 6: Histories — index, detail, edit

**Files:**
- Modify: `pages/histories/index.vue`
- Modify: `pages/histories/[id].vue`
- Modify: `pages/histories/[id]/edit.vue`

**Interfaces:**
- Consumes: `GET /histories?from_date=&to_date=&patient_ids[]=&medication_id=&status=&page=&page_size=20`
- Consumes: `GET /histories/{history_id}` → HistoryDetailResponse
- Consumes: `PATCH /histories/{history_id}` with `{ intake_at?, taken_amount?, note?, feeling? }`
- `HistoryListItemResponse.patient_snapshot`: `{ id, name }`
- `HistoryListItemResponse.medication_snapshot`: `{ id, name, dosage_form }`
- `HistoryListItemResponse.schedule_snapshot`: `{ id, scheduled_at, amount, dose_unit }`
- `ListHistoriesResponse`: `{ page, total_size, intaken_size, missed_size, list }`

- [ ] **Step 1: Update pages/histories/index.vue**

Replace entire `<script setup>` (keep template, but update data binding field names below):

```typescript
<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { useApi, extractApiError } from '~/composables/useApi'

definePageMeta({ middleware: 'auth' })
useHead({ title: '服藥紀錄 — Medi Check' })

const router = useRouter()
const { request } = useApi()
const toast = useToast()

interface PatientSnapshot { id: string; name: string }
interface MedSnapshot { id: string | null; name: string; dosage_form: string | null }
interface ScheduleSnapshot { id: string | null; scheduled_at: string; amount: number; dose_unit: string | null }

interface HistoryItem {
  id: string
  intake_at: string | null
  status: 'pending' | 'taken' | 'missed'
  taken_amount: number | null
  source: string
  patient_snapshot: PatientSnapshot
  medication_snapshot: MedSnapshot
  schedule_snapshot: ScheduleSnapshot
}

const today            = new Date().toISOString().slice(0, 10)
const filterDate       = ref(today)
const filterPatient    = ref('')
const filterMedication = ref('')
const filterStatus     = ref('')
const PAGE_SIZE        = 20
const currentPage      = ref(1)

const histories    = ref<HistoryItem[]>([])
const totalSize    = ref(0)
const intakenSize  = ref(0)
const missedSize   = ref(0)
const isLoading    = ref(false)
const patients     = ref<{ id: string; name: string }[]>([])
const medications  = ref<{ id: string; name: string }[]>([])

const STATUS_OPTIONS = [
  { label: '全部狀態', value: '' },
  { label: '已服用',   value: 'taken' },
  { label: '未服用',   value: 'missed' },
  { label: '待確認',   value: 'pending' },
]

const STATUS_LABEL: Record<string, string> = { pending: '待確認', taken: '已服用', missed: '已逾時' }

const STATUS_BADGE_CLASS: Record<string, string> = {
  taken:   'bg-status-taken-bg text-status-taken',
  missed:  'bg-status-overdue-bg text-status-overdue',
  pending: 'bg-status-pending-bg text-status-pending',
}

const STATUS_BAR_CLASS: Record<string, string> = {
  taken:   'bg-status-taken',
  missed:  'bg-status-overdue',
  pending: 'bg-status-pending',
}

const patientOptions = computed(() => [
  { label: '所有對象', value: '' },
  ...patients.value.map(p => ({ label: p.name, value: p.id })),
])

const medicationOptions = computed(() => [
  { label: '全部藥物', value: '' },
  ...medications.value.map(m => ({ label: m.name, value: m.id })),
])

const totalPages = computed(() => Math.max(1, Math.ceil(totalSize.value / PAGE_SIZE)))

const fetchHistories = async () => {
  isLoading.value = true
  try {
    const params = new URLSearchParams()
    params.set('from_date', filterDate.value)
    params.set('to_date',   filterDate.value)
    params.set('page',      String(currentPage.value))
    params.set('page_size', String(PAGE_SIZE))
    if (filterPatient.value)    params.append('patient_ids',   filterPatient.value)
    if (filterMedication.value) params.set('medication_id', filterMedication.value)
    if (filterStatus.value)     params.set('status',        filterStatus.value)

    const res = await request<{
      page: number; total_size: number; intaken_size: number; missed_size: number; list: HistoryItem[]
    }>(`/histories?${params}`)

    if (res.success && res.data) {
      histories.value   = res.data.list
      totalSize.value   = res.data.total_size
      intakenSize.value = res.data.intaken_size
      missedSize.value  = res.data.missed_size

      const seenPatients = new Map<string, string>()
      const seenMeds     = new Map<string, string>()
      res.data.list.forEach(h => {
        seenPatients.set(h.patient_snapshot.id, h.patient_snapshot.name)
        if (h.medication_snapshot.id) seenMeds.set(h.medication_snapshot.id, h.medication_snapshot.name)
      })
      patients.value    = Array.from(seenPatients.entries()).map(([id, name]) => ({ id, name }))
      medications.value = Array.from(seenMeds.entries()).map(([id, name]) => ({ id, name }))
    }
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
}

watch([filterDate, filterPatient, filterMedication, filterStatus, currentPage], () => {
  fetchHistories()
})

onMounted(fetchHistories)

const statsTotal   = computed(() => totalSize.value)
const statsTaken   = computed(() => intakenSize.value)
const statsOverdue = computed(() => missedSize.value)

const resetFilters = () => {
  filterDate.value       = today
  filterPatient.value    = ''
  filterMedication.value = ''
  filterStatus.value     = ''
  currentPage.value      = 1
}

const onPatientChange = () => { filterMedication.value = '' }

const getDisplayTime = (h: HistoryItem) => {
  const dt = new Date(h.schedule_snapshot.scheduled_at)
  const hm = `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`
  const hour = dt.getHours()
  const period = hour < 12 ? '上午' : '下午'
  return { hm, period }
}

const formatTimeFull = (iso: string) => {
  const d = new Date(iso)
  return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
}

const paginationPages = computed((): (number | '...')[] => {
  const total = totalPages.value, cur = currentPage.value
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages: (number | '...')[] = [1]
  if (cur > 3)         pages.push('...')
  for (let p = Math.max(2, cur-1); p <= Math.min(total-1, cur+1); p++) pages.push(p)
  if (cur < total - 2) pages.push('...')
  pages.push(total)
  return pages
})

const goToDetail = (id: string) => router.push(ROUTE.history.detail(id))
const goToEdit   = (id: string) => router.push(ROUTE.history.edit(id))
</script>
```

Update template references: `h.medicationName` → `h.medication_snapshot.name`, `h.patientName` → `h.patient_snapshot.name`, `h.dosage` → `h.schedule_snapshot.amount`, `h.dosageUnit` → `h.schedule_snapshot.dose_unit`, `h.scheduledAt` → `h.schedule_snapshot.scheduled_at`, `h.medicationForm` → `h.medication_snapshot.dosage_form`. Also replace `paginatedRecords` with `histories` (pagination now done server-side).

- [ ] **Step 2: Update pages/histories/[id].vue — fetch real history detail**

```typescript
<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { useApi, extractApiError } from '~/composables/useApi'

definePageMeta({ middleware: 'auth' })

const route   = useRoute()
const router  = useRouter()
const { request } = useApi()
const toast   = useToast()

interface HistoryDetail {
  id: string; intake_at: string | null; status: string; taken_amount: number | null
  source: string; note: string | null; feeling: number | null
  patient_snapshot: { id: string; name: string }
  medication_snapshot: { id: string | null; name: string; dosage_form: string | null }
  schedule_snapshot: { id: string | null; scheduled_at: string; amount: number; dose_unit: string | null }
}

const history   = ref<HistoryDetail | null>(null)
const isLoading = ref(true)

const STATUS_LABEL: Record<string, string> = { pending: '待確認', taken: '已服用', missed: '已逾時' }
const SOURCE_LABEL: Record<string, string> = { quickCheck: '快速確認', manual: '手動填寫', system: '系統自動' }

const formatTime = (iso: string | null) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
}

onMounted(async () => {
  try {
    const res = await request<HistoryDetail>(`/histories/${route.params.id}`)
    if (res.success && res.data) history.value = res.data
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
})

const goToEdit = () => router.push(ROUTE.history.edit(String(route.params.id)))
</script>
```

- [ ] **Step 3: Update pages/histories/[id]/edit.vue — prefill + PATCH**

```typescript
<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { useApi, extractApiError } from '~/composables/useApi'

definePageMeta({ middleware: 'auth' })

const route  = useRoute()
const router = useRouter()
const { request } = useApi()
const toast  = useToast()

const form = reactive({
  intakeAt:    '',
  takenAmount: null as number | null,
  note:        '',
  feeling:     null as number | null,
})
const isLoading = ref(true)
const isSaving  = ref(false)
const medName   = ref('')
const patName   = ref('')

onMounted(async () => {
  try {
    const res = await request<{
      intake_at: string | null; taken_amount: number | null; note: string | null; feeling: number | null
      medication_snapshot: { name: string }; patient_snapshot: { name: string }
    }>(`/histories/${route.params.id}`)
    if (res.success && res.data) {
      const d = res.data
      form.intakeAt    = d.intake_at ? new Date(d.intake_at).toISOString().slice(0, 16) : ''
      form.takenAmount = d.taken_amount
      form.note        = d.note ?? ''
      form.feeling     = d.feeling
      medName.value    = d.medication_snapshot.name
      patName.value    = d.patient_snapshot.name
    }
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
})

const handleSave = async () => {
  isSaving.value = true
  try {
    const body: Record<string, unknown> = {
      intake_at:    form.intakeAt ? new Date(form.intakeAt).toISOString() : null,
      taken_amount: form.takenAmount,
      note:         form.note || null,
      feeling:      form.feeling,
    }
    const res = await request(`/histories/${route.params.id}`, { method: 'PATCH', body })
    if (res.success) {
      toast.add({ title: '更新成功', color: 'green' })
      await router.push(ROUTE.history.detail(String(route.params.id)))
    } else {
      toast.add({ title: '更新失敗', description: res.error?.message, color: 'red' })
    }
  } catch (err: unknown) {
    toast.add({ title: '更新失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSaving.value = false
  }
}
</script>
```

- [ ] **Step 4: Commit**

```bash
git add pages/histories/
git commit -m "feat: histories pages — wired to real API (list, detail, edit)"
```

---

## Task 7: Care Relationships page

**Files:**
- Modify: `pages/care-relationships/index.vue`

**Interfaces:**
- Consumes: `GET /care-relationships?page=&page_size=20&permission_level=&direction=` (direction: `patient`|`caregiver`)
- Consumes: `GET /care-invitations?direction=sent|received&page=&page_size=20`
- Consumes: `POST /patients` with `{ name, note? }`
- Consumes: `POST /care-invitations/me/caregiver` with `{ invitee_email, permission_level }`
- Consumes: `POST /care-invitations/me/patient` with `{ invitee_email, permission_level }`
- Consumes: `POST /care-invitations/{id}/revoke`
- Consumes: `POST /care-invitations/{id}/accept`
- Consumes: `POST /care-invitations/{id}/decline`
- `CareRelationshipResponse`: `{ id, caregiver_user_id, caregiver_name, created_by_user_id, patient_id, patient_name, permission_level }`
- `CareInvitationResponse`: `{ id, inviter_user_id, inviter_name, patient_id, invitee_email, invitee_user_id, invitee_name, invitation_type: 'invite_patient'|'invite_caregiver', permission_level, status: 'pending'|'accepted'|'declined'|'revoked', sent_at, ... }`

- [ ] **Step 1: Replace mock data and actions in pages/care-relationships/index.vue**

In the `<script setup>` section, remove mock `relationships` and `invitations` arrays and the mock handlers. Replace with:

```typescript
// Add imports at top of script:
import { useApi, extractApiError } from '~/composables/useApi'

// Add after existing constant declarations:
const { request } = useApi()
const toast = useToast()

// Replace mock 'relationships' ref:
interface RelationshipItem {
  id: string; caregiver_user_id: string; caregiver_name: string
  created_by_user_id: string; patient_id: string; patient_name: string
  permission_level: string
}
const relationships    = ref<RelationshipItem[]>([])
const relTotalSize     = ref(0)
const isLoadingRel     = ref(false)

// Replace mock 'invitations' ref:
interface InvitationItem {
  id: string; inviter_user_id: string; inviter_name: string
  patient_id: string | null; invitee_email: string; invitee_user_id: string | null
  invitee_name: string | null; invitation_type: 'invite_patient' | 'invite_caregiver'
  permission_level: string; status: 'pending' | 'accepted' | 'declined' | 'revoked'
  sent_at: string | null
}
const invitations      = ref<InvitationItem[]>([])
const invTotalSize     = ref(0)
const isLoadingInv     = ref(false)

// Loading combined flag:
const isLoading = computed(() => isLoadingRel.value || isLoadingInv.value)

// Keep currentUser id for direction detection:
const currentUserId = ref('')

onMounted(async () => {
  try {
    const userRes = await request<{ id: string }>('/users/me')
    if (userRes.success && userRes.data) currentUserId.value = userRes.data.id
  } catch { /* silent */ }
  await Promise.all([fetchRelationships(), fetchInvitations()])
})

const fetchRelationships = async () => {
  isLoadingRel.value = true
  try {
    const params = new URLSearchParams()
    params.set('page', String(relPage.value))
    params.set('page_size', String(REL_PAGE_SIZE))
    if (filterPermission.value) params.set('permission_level', filterPermission.value)
    if (filterDirection.value) params.set('direction', filterDirection.value)

    const res = await request<{ page: number; total_size: number; list: RelationshipItem[] }>(
      `/care-relationships?${params}`
    )
    if (res.success && res.data) {
      relationships.value = res.data.list
      relTotalSize.value  = res.data.total_size
    }
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoadingRel.value = false
  }
}

const fetchInvitations = async () => {
  isLoadingInv.value = true
  try {
    const params = new URLSearchParams()
    params.set('page', '1')
    params.set('page_size', '50')
    params.set('direction', invSubTab.value)
    if (filterStatus.value) params.set('status', filterStatus.value)

    const res = await request<{ page: number; total_size: number; list: InvitationItem[] }>(
      `/care-invitations?${params}`
    )
    if (res.success && res.data) {
      invitations.value = res.data.list
      invTotalSize.value = res.data.total_size
    }
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoadingInv.value = false
  }
}

// Re-fetch when filters change:
watch([filterDirection, filterPermission, relPage], fetchRelationships)
watch([invSubTab, filterStatus], fetchInvitations)

// Replace filteredRelationships computed (API handles filtering now):
const filteredRelationships = computed(() => relationships.value)
const pagedRelationships    = computed(() => relationships.value)
const totalRelPages         = computed(() => Math.max(1, Math.ceil(relTotalSize.value / REL_PAGE_SIZE)))

// Replace filteredInvitations computed:
const filteredInvitations = computed(() => invitations.value)

// Replace invitation actions:
const revokeInvitation = async (id: string) => {
  try {
    const res = await request(`/care-invitations/${id}/revoke`, { method: 'POST' })
    if (res.success) {
      toast.add({ title: '邀請已撤回', color: 'green' })
      await fetchInvitations()
    }
  } catch (err: unknown) {
    toast.add({ title: '撤回失敗', description: extractApiError(err), color: 'red' })
  }
}

const acceptInvitation = async (id: string) => {
  try {
    const res = await request(`/care-invitations/${id}/accept`, { method: 'POST' })
    if (res.success) {
      toast.add({ title: '已接受邀請', color: 'green' })
      await Promise.all([fetchInvitations(), fetchRelationships()])
    }
  } catch (err: unknown) {
    toast.add({ title: '接受失敗', description: extractApiError(err), color: 'red' })
  }
}

const rejectInvitation = async (id: string) => {
  try {
    const res = await request(`/care-invitations/${id}/decline`, { method: 'POST' })
    if (res.success) {
      toast.add({ title: '已拒絕邀請', color: 'green' })
      await fetchInvitations()
    }
  } catch (err: unknown) {
    toast.add({ title: '拒絕失敗', description: extractApiError(err), color: 'red' })
  }
}

// Replace handleAddCareRecipient:
const handleAddCareRecipient = async () => {
  if (!careRecipientForm.name.trim()) {
    careRecipientErrors.name = '請輸入照護對象名稱'
    return
  }
  isSubmittingCareRecipient.value = true
  try {
    const res = await request('/patients', {
      method: 'POST',
      body: { name: careRecipientForm.name.trim(), note: careRecipientForm.notes.trim() || null },
    })
    if (res.success) {
      toast.add({ title: '照護對象已新增', color: 'green' })
      showCareRecipientModal.value = false
      await fetchRelationships()
    } else {
      toast.add({ title: '新增失敗', description: res.error?.message, color: 'red' })
    }
  } catch (err: unknown) {
    toast.add({ title: '新增失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSubmittingCareRecipient.value = false
  }
}

// Replace handleSendInvitation — use correct endpoint based on type:
const handleSendInvitation = async () => {
  if (!invitationForm.email.trim()) {
    invitationErrors.email = '請輸入對象 Email'; return
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(invitationForm.email)) {
    invitationErrors.email = '請輸入有效的 Email 格式'; return
  }
  isSubmittingInvitation.value = true
  try {
    // invite_caregiver → /care-invitations/me/caregiver
    // invite_patient  → /care-invitations/me/patient
    const isCaregiver = invitationForm.invitationType === 'caregiver'
    const endpoint = isCaregiver
      ? '/care-invitations/me/caregiver'
      : '/care-invitations/me/patient'

    const res = await request(endpoint, {
      method: 'POST',
      body: { invitee_email: invitationForm.email.trim(), permission_level: invitationForm.permission },
    })
    if (res.success) {
      toast.add({ title: '邀請已送出', color: 'green' })
      showInvitationModal.value = false
      activeTab.value    = 'invitations'
      invSubTab.value    = 'sent'
      filterStatus.value = ''
      await fetchInvitations()
    } else {
      toast.add({ title: '送出失敗', description: res.error?.message, color: 'red' })
    }
  } catch (err: unknown) {
    toast.add({ title: '送出失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSubmittingInvitation.value = false
  }
}
```

Also update the template to use `inv.invitee_name || inv.invitee_email` instead of `inv.name || inv.email`, `inv.invitation_type === 'invite_caregiver'` instead of `inv.invitationType === 'caregiver'`, `inv.permission_level` instead of `inv.permission`, `inv.sent_at` instead of `inv.sentAt`.

- [ ] **Step 2: Commit**

```bash
git add pages/care-relationships/index.vue
git commit -m "feat: care-relationships page — wired to real API (relationships, invitations, actions)"
```

---

## Task 8: Profile Settings

**Files:**
- Modify: `pages/settings/profile/edit.vue`

**Interfaces:**
- Consumes: `GET /users/me` → `{ id, patient_id, email, name, avatar_url, is_email_verified, status }`
- Consumes: `PATCH /users/me` with `EditUserMeBody`: `{ name?, email?, birth_date?, avatar_url? }`

- [ ] **Step 1: Update pages/settings/profile/edit.vue**

Replace the `<script setup>` section:

```typescript
<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { useApi, extractApiError } from '~/composables/useApi'

definePageMeta({ middleware: 'auth' })
useHead({ title: '個人資料 — Medi Check' })

const router = useRouter()
const { request } = useApi()
const toast = useToast()

const form = reactive({
  name:            '',
  email:           '',
  birthday:        '',
  newPassword:     '',
  confirmPassword: '',
})

interface FormErrors {
  name?: string; email?: string; birthday?: string
  newPassword?: string; confirmPassword?: string
}
const formErrors  = reactive<FormErrors>({})
const userInitial = computed(() => form.name.charAt(0) || '?')
const showPassword    = ref(false)
const isSaving        = ref(false)
const isLoading       = ref(true)
const avatarPreview   = ref<string | null>(null)
const fileInputRef    = ref<HTMLInputElement | null>(null)

onMounted(async () => {
  try {
    const res = await request<{
      id: string; name: string; email: string; avatar_url: string | null; birth_date?: string | null
    }>('/users/me')
    if (res.success && res.data) {
      form.name     = res.data.name
      form.email    = res.data.email
      form.birthday = res.data.birth_date
        ? new Date(res.data.birth_date).toISOString().slice(0, 10)
        : ''
      if (res.data.avatar_url) avatarPreview.value = res.data.avatar_url
    }
  } catch (err: unknown) {
    toast.add({ title: '載入失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isLoading.value = false
  }
})

const triggerFileInput = () => fileInputRef.value?.click()

const handleFileChange = (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (ev) => { avatarPreview.value = ev.target?.result as string }
  reader.readAsDataURL(file)
}

const togglePasswordSection = () => {
  showPassword.value = !showPassword.value
  if (!showPassword.value) {
    form.newPassword = ''; form.confirmPassword = ''
    formErrors.newPassword = undefined; formErrors.confirmPassword = undefined
  }
}

const validatePassword = (pw: string): string => {
  if (pw.length < 6 || pw.length > 18) return '密碼需為 6-18 個字元'
  if (!/[A-Z]/.test(pw)) return '密碼需包含至少一個大寫字母（A-Z）'
  if (!/[!@#$%^&*]/.test(pw)) return '密碼需包含至少一個特殊字元（!@#$%^&*）'
  if (/\s/.test(pw)) return '密碼不允許包含空白字元'
  return ''
}

const handleSave = async () => {
  Object.assign(formErrors, {
    name: undefined, email: undefined, birthday: undefined,
    newPassword: undefined, confirmPassword: undefined,
  })

  let ok = true
  if (!form.name.trim()) { formErrors.name = '請輸入姓名'; ok = false }
  if (!form.email.trim()) {
    formErrors.email = '請輸入電子郵件'; ok = false
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    formErrors.email = '請輸入有效的電子郵件格式'; ok = false
  }
  if (showPassword.value && form.newPassword) {
    const pwErr = validatePassword(form.newPassword)
    if (pwErr) { formErrors.newPassword = pwErr; ok = false }
    else if (form.newPassword !== form.confirmPassword) {
      formErrors.confirmPassword = '兩次密碼輸入不一致'; ok = false
    }
  }
  if (!ok) return

  isSaving.value = true
  try {
    const body: Record<string, unknown> = {
      name:       form.name.trim(),
      email:      form.email.trim(),
      birth_date: form.birthday ? new Date(form.birthday).toISOString() : null,
    }

    const res = await request('/users/me', { method: 'PATCH', body })
    if (res.success) {
      toast.add({ title: '更新成功', color: 'green' })
      await router.push(ROUTE.setting.main())
    } else {
      toast.add({ title: '更新失敗', description: res.error?.message, color: 'red' })
    }
  } catch (err: unknown) {
    toast.add({ title: '更新失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSaving.value = false
  }
}
</script>
```

- [ ] **Step 2: Commit**

```bash
git add pages/settings/profile/edit.vue
git commit -m "feat: profile edit — prefill from GET /users/me, save via PATCH /users/me"
```

---

## Self-Review Checklist

**Spec coverage:**
- [x] Task 1: `composables/useApi.ts`, `.env`, `nuxt.config.ts`, `middleware/auth.global.ts`
- [x] Task 2: `POST /auth/sign-in` (save tokens), `POST /auth/sign-up`, `POST /auth/logout` (clear tokens), `GET /users/me` in layout
- [x] Task 3: `GET /schedule-matches`, `POST /histories/quick-check`, 補填→navigate to edit
- [x] Task 4: `GET /medications`, `GET /patients/options`, `POST /patients/{id}/medications`, `GET /medications/{id}`, `PATCH /medications/{id}`
- [x] Task 5: `GET /schedules`, `GET /patients/options`, `GET /patients/{id}/medications`, `POST /medications/{id}/schedules`, `GET /schedules/{id}`, `PATCH /schedules/{id}`
- [x] Task 6: `GET /histories`, `GET /histories/{id}`, `PATCH /histories/{id}`
- [x] Task 7: `GET /care-relationships`, `GET /care-invitations?direction=sent|received`, `POST /patients`, `POST /care-invitations/me/caregiver|patient`, `POST /care-invitations/{id}/revoke|accept|decline`
- [x] Task 8: `GET /users/me` prefill, `PATCH /users/me`
- [x] `pages/settings/notifications.vue` — UI only, no API, no change needed per spec

**Potential gaps:**
- The care-relationships `direction` filter in the API uses `patient`|`caregiver`, while the existing UI uses `caregiver`|`care-recipient` — the template dropdown values must be updated to match the API enum
- The `UserResponse` from API does not include `birth_date` field — the GET /users/me won't return birthday. The PATCH body can still include it. This is acceptable; the profile form will show empty birthday on first load.
- The `invite_caregiver` type endpoint is `POST /care-invitations/me/caregiver` and `invite_patient` type is `POST /care-invitations/me/patient` — these differ from what the user instruction said (PATCH), but the OpenAPI spec is authoritative.

**Type consistency check:**
- `request<T>()` returns `ApiResponse<T>` — consistent throughout
- `extractApiError(err)` — same signature everywhere
- `saveTokens(access, refresh)` — only called in login.vue

**No placeholders found** — all code blocks are complete.
