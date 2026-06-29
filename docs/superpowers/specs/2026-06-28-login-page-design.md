# Medi Check — Login Page Design Spec

**Date:** 2026-06-28  
**Status:** Approved  
**Scope:** Login page + shared auth layout + design token update

---

## 1. Files Changed

| File | Action |
|------|--------|
| `tailwind.config.js` | Rewrite — add full DESIGN.md color tokens |
| `assets/css/tailwind.css` | Add Be Vietnam Pro Google Font import |
| `components/auth/AuthShell.vue` | Rewrite — correct colors, `#brand` slot, proper RWD |
| `layouts/auth.vue` | Minimal wrapper — `<main><slot /></main>` with `bg-surface` |
| `pages/login.vue` | Rewrite — Chinese content, Nuxt UI, all required features |
| `utils/validation.ts` | Update — Chinese messages, fix password rule to 6–18 chars |

---

## 2. Color Token Mapping

Defined in `tailwind.config.js` under `theme.extend.colors`:

```js
primary: { DEFAULT: '#006492', dark: '#004b6f', light: '#2d9cdb' }
'on-primary': '#FFFFFF'
surface: { DEFAULT: '#F7F9FB', card: '#FFFFFF' }
'on-surface': '#191C1E'
'on-surface-variant': '#3F4850'
outline: { DEFAULT: '#6F7881', variant: '#BEC7D1' }
error: { DEFAULT: '#BA1A1A', bg: '#FFDAD6' }
status: {
  pending:  { DEFAULT: '#006492', bg: '#CAE6FF' }
  taken:    { DEFAULT: '#2D6A4F', bg: '#D8F3DC' }
  overdue:  { DEFAULT: '#BA1A1A', bg: '#FFDAD6' }
}
```

Class usage: `bg-brand`, `text-on-surface`, `text-status-pending`, `bg-status-taken-bg`, etc.

---

## 3. Responsive Layout

Three breakpoints:

### Mobile (< 768px)
- No card border; form fills viewport width with `px-5` padding
- Logo icon + "Medi Check" + "歡迎回來" stacked and centered at top
- Form fields below, full-width login button

### Tablet (768px–1024px)
- Centered white card: `max-w-[480px]`, `rounded-2xl`, soft shadow
- Logo + title inside card header area
- Form below inside same card

### Desktop (≥ 1024px)
- Full-screen two-column grid: `grid-cols-[1fr_1fr]`, `min-h-screen`
- Left: brand panel (`bg-brand-dark` to `bg-brand` gradient, white text)
- Right: `bg-surface` form area, centered content `max-w-md`

---

## 4. AuthShell Component

**Props:** none (all content via slots)

**Slots:**
- `#brand` — left brand panel content (desktop only, inside `hidden lg:flex` aside)
- `#form` — right-side form content (always rendered)

**Structure:**
```
<section class="min-h-screen bg-surface">
  <div class="lg:grid lg:min-h-screen lg:grid-cols-[1fr_1fr]">
    <aside class="hidden lg:flex bg-gradient(primary-dark→primary)">
      <slot name="brand" />
    </aside>
    <div class="flex items-center justify-center px-5 py-10 lg:bg-surface">
      <!-- tablet card wrapper: sm:bg-surface-card sm:rounded-2xl sm:shadow -->
      <div class="w-full max-w-md sm:rounded-2xl sm:bg-surface-card sm:px-8 sm:py-10 lg:rounded-none lg:bg-transparent lg:p-0">
        <slot name="form" />
      </div>
    </div>
  </div>
</section>
```

---

## 5. Login Page (`pages/login.vue`)

**`definePageMeta({ layout: 'auth' })`**

### Brand slot content (desktop left panel)
- App icon: `rounded-2xl bg-white/20` square with white `+` SVG
- "Medi Check" heading, white, `font-bold text-4xl`
- Tagline: "輕鬆管理每日服藥，守護自己與家人的健康"
- Three feature bullets with check-circle icons:
  - 精準定時提醒
  - 多位家人管理
  - 醫療級資安保護
- Slide indicator dots at bottom

### Form slot content
1. **Mobile/tablet header** (`lg:hidden`): centered logo icon + "Medi Check" + "歡迎回來"
2. **Desktop header** (`hidden lg:block`): "歡迎回來" h1 + subtitle
3. **API error alert**: `UAlert` color=red variant=soft, shown when `formError` is set
4. **Form** (`@submit.prevent="handleLogin"`):
   - `UFormGroup` label="電子郵件" + `UInput` type=email, icon=`i-heroicons-envelope`, placeholder="example@email.com"
   - `UFormGroup` label="密碼" + `UInput` type=password/text (toggle), icon=`i-heroicons-lock-closed`, trailing eye icon button
   - "忘記密碼？" right-aligned `NuxtLink` in `text-brand` below password field
   - `UButton` block type=submit label="登入" loading state
5. **Divider**: `UDivider` label="或使用以下方式登入"
6. **Social buttons**: `grid grid-cols-2 gap-3`
   - Google: `UButton` variant=outline, Google SVG color logo, label="Google"
   - Apple: `UButton` variant=outline, Apple SVG icon, label="Apple"
   - Both call `handleSocialLogin('google'|'apple')` → `console.warn`
7. **Register link**: "還沒有帳號？ " + `NuxtLink to="/register"` "立即註冊" in `text-brand`
8. **Copyright**: "© 2025 Medi Check." in `text-on-surface-variant text-xs`

### Reactive state
```ts
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const isSubmitting = ref(false)
const formError = ref('')
const errors = reactive<{ email?: string; password?: string }>({})
```

### Login flow
1. Clear `formError`, clear field errors
2. `validateLoginForm(email, password)` → set `errors`, return if invalid
3. `isSubmitting = true`
4. `$fetch('/auth/sign-in', { method: 'POST', body: { email, password } })`
5. On success: `router.push(ROUTE.main())` (token storage deferred to auth middleware layer)
6. On error: set `formError` from response or fallback message
7. `finally`: `isSubmitting = false`

---

## 6. Validation (`utils/validation.ts`)

Password rules (from product spec §3.1.3):
- Required: "請輸入密碼"
- 6–18 chars: "密碼長度須為 6–18 個字元"
- No whitespace: "密碼不得包含空白字元"
- Uppercase required: "密碼須包含至少一個大寫字母"
- Special char (`!@#$%^&*`): "密碼須包含至少一個特殊字元（!@#$%^&*）"

Email rules:
- Required: "請輸入電子郵件"
- Format: "電子郵件格式不正確"

---

## 7. Out of Scope

- OAuth integration for Google/Apple (placeholder UI only)
- Forgot password page/flow (link exists but target page not implemented here)
- Token storage strategy (handled at router/middleware layer, future work)
- Register page (separate spec)
