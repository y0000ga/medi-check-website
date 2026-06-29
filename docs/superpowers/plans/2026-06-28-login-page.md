# Medi Check Login Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the Medi Check `/login` page with correct DESIGN.md colors, Traditional Chinese copy, fully-responsive layout (mobile/tablet/desktop), and all required features (email/password form, show/hide password, validation, social login placeholders, backend error display).

**Architecture:** Foundational Tailwind color tokens are defined first so all subsequent components use semantic class names. `AuthShell.vue` provides the responsive container via two named slots: `#brand` (desktop left panel, hidden on mobile/tablet) and `#form` (always-visible right panel). `pages/login.vue` fills both slots and owns all reactive state and business logic.

**Tech Stack:** Nuxt 3, Vue 3 Composition API, TypeScript, Nuxt UI v2 (`UFormGroup`, `UInput`, `UButton`, `UDivider`, `UAlert`, `UIcon`), Tailwind CSS, `$fetch`, `useRouter`

## Global Constraints

- All user-facing copy: Traditional Chinese (zh-TW)
- Primary color: `#006492` — never use old `brand-500: #0f766e`
- Font: Be Vietnam Pro (Google Fonts), loaded via CSS `@import`
- Breakpoints: mobile `< 640px` (no card), tablet `640px–1024px` (white card), desktop `≥ 1024px` (2-column layout)
- Password rules: 6–18 chars, no whitespace, at least one uppercase, at least one special char from `!@#$%^&*`
- All routes imported from `~/constants/route.ts` — no hardcoded route strings in components
- Nuxt UI icon prefix: `i-heroicons-*` (Heroicons set)

---

## File Map

| File | Action | Responsibility |
|------|--------|----------------|
| `tailwind.config.js` | Rewrite | DESIGN.md color tokens, Be Vietnam Pro font family, shadow tokens |
| `app.config.ts` | Modify | Set `ui.primary: 'primary'` so Nuxt UI components use our custom primary |
| `assets/css/tailwind.css` | Modify | Add Be Vietnam Pro Google Fonts import, update body to use `bg-surface` |
| `constants/route.ts` | Modify | Add `forgotPassword: () => '/forgot-password'` |
| `utils/validation.ts` | Rewrite | Chinese error messages, 6–18 char password rule, whitespace check |
| `layouts/auth.vue` | Modify | Strip old slate color, become minimal transparent wrapper |
| `components/auth/AuthShell.vue` | Rewrite | Responsive container: 2-col desktop, card tablet, bare mobile |
| `pages/login.vue` | Rewrite | Full login UI: brand panel content, form, validation, social buttons |

---

### Task 1: Foundation — Tailwind Tokens + Font + Nuxt UI Primary Config

**Files:**
- Modify: `tailwind.config.js`
- Modify: `app.config.ts`
- Modify: `assets/css/tailwind.css`

**Interfaces:**
- Produces: `bg-brand`, `bg-brand-dark`, `bg-brand-light`, `text-brand`, `text-brand-dark`, `bg-surface`, `bg-surface-card`, `text-on-surface`, `text-on-surface-variant`, `bg-error-bg`, `text-error`, `bg-status-pending-bg`, `text-status-pending`, `bg-status-taken-bg`, `text-status-taken`, `bg-status-overdue-bg`, `text-status-overdue`, `shadow-card`, `font-sans` (Be Vietnam Pro)
- Produces: Nuxt UI `color="primary"` on `UButton` resolves to `#006492`

- [ ] **Step 1: Rewrite `tailwind.config.js`**

Replace the entire file:

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './components/**/*.{vue,js,ts}',
    './layouts/**/*.vue',
    './pages/**/*.vue',
    './app.vue',
    './nuxt.config.{js,ts}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 20px 60px rgba(15, 23, 42, 0.12)',
        card: '0 2px 24px rgba(0, 100, 146, 0.08)',
      },
      colors: {
        // Primary palette — shade 500 = #006492 so Nuxt UI color="primary" works
        primary: {
          50:      '#e0f4ff',
          100:     '#b8e3ff',
          200:     '#8cd0ff',
          300:     '#5ebcf7',
          400:     '#2d9cdb',
          500:     '#006492',
          600:     '#004b6f',
          700:     '#003049',
          800:     '#001e2f',
          900:     '#000e17',
          950:     '#000009',
          DEFAULT: '#006492',
          dark:    '#004b6f',
          light:   '#2d9cdb',
        },
        'on-primary': '#FFFFFF',
        surface: {
          DEFAULT: '#F7F9FB',
          card:    '#FFFFFF',
        },
        'on-surface':         '#191C1E',
        'on-surface-variant': '#3F4850',
        outline: {
          DEFAULT: '#6F7881',
          variant: '#BEC7D1',
        },
        error: {
          DEFAULT: '#BA1A1A',
          bg:      '#FFDAD6',
        },
        status: {
          pending: { DEFAULT: '#006492', bg: '#CAE6FF' },
          taken:   { DEFAULT: '#2D6A4F', bg: '#D8F3DC' },
          overdue: { DEFAULT: '#BA1A1A', bg: '#FFDAD6' },
        },
      },
    },
  },
  plugins: [],
}
```

- [ ] **Step 2: Update `app.config.ts` to configure Nuxt UI primary**

Replace the entire file:

```ts
export default defineAppConfig({
  appName: 'Medi Check Frontend',
  appDescription: 'A responsive Nuxt web app for Medi Check.',
  ui: {
    primary: 'primary',
  },
})
```

- [ ] **Step 3: Update `assets/css/tailwind.css`**

Replace the entire file:

```css
@import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;
@import "@nuxt/ui";

@layer base {
  html {
    @apply scroll-smooth;
  }

  body {
    @apply bg-surface font-sans text-on-surface antialiased;
  }

  a {
    @apply no-underline;
  }
}

@layer components {
  .page-shell {
    @apply mx-auto w-[min(1120px,calc(100%-2rem))] py-5 md:py-8;
  }
}
```

- [ ] **Step 4: Verify tokens load**

Run `npm run dev` and open `http://localhost:3000`.

Expected: dev server starts without errors. In DevTools → Elements → body → Computed Styles, `font-family` contains `Be Vietnam Pro`. Body background color resolves to `#F7F9FB`.

- [ ] **Step 5: Commit**

```bash
git add tailwind.config.js app.config.ts assets/css/tailwind.css
git commit -m "feat: add DESIGN.md color tokens, Be Vietnam Pro font, and Nuxt UI primary config"
```

---

### Task 2: Validation — Chinese Messages + Corrected Password Rules

**Files:**
- Modify: `utils/validation.ts`
- Modify: `constants/route.ts`

**Interfaces:**
- Produces: `validateLoginForm(email: string, password: string): { valid: boolean; errors: LoginErrors; values: { email: string; password: string } }`
- Produces: `LoginErrors = { email?: string; password?: string }`
- Produces: `ROUTE.forgotPassword()` returns `'/forgot-password'`

- [ ] **Step 1: Rewrite `utils/validation.ts`**

```typescript
export type LoginErrors = {
  email?: string;
  password?: string;
};

const isValidEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

export const validateLoginForm = (email: string, password: string) => {
  const errors: LoginErrors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = '請輸入電子郵件';
  } else if (!isValidEmail(trimmedEmail)) {
    errors.email = '電子郵件格式不正確';
  }

  if (!password) {
    errors.password = '請輸入密碼';
  } else if (/\s/.test(password)) {
    errors.password = '密碼不得包含空白字元';
  } else if (password.length < 6 || password.length > 18) {
    errors.password = '密碼長度須為 6–18 個字元';
  } else if (!/[A-Z]/.test(password)) {
    errors.password = '密碼須包含至少一個大寫字母';
  } else if (!/[!@#$%^&*]/.test(password)) {
    errors.password = '密碼須包含至少一個特殊字元（!@#$%^&*）';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: {
      email: trimmedEmail,
      password,
    },
  };
};
```

- [ ] **Step 2: Add `forgotPassword` to `constants/route.ts`**

Add the `forgotPassword` entry inside the `ROUTE` object, after `login`:

```typescript
export const ROUTE = {
  main: () => '/main',
  register: () => '/register',
  login: () => '/login',
  forgotPassword: () => '/forgot-password',

  history: createReadEditRoutes('/histories'),
  medication: createCrudRoutes('/medications'),
  patient: createCrudRoutes('/patients'),
  schedule: createCrudRoutes('/schedules'),

  setting: {
    main: () => '/settings',
    careInvitations: {
      list: () => '/settings/care-invitations',
      new: () => '/settings/care-invitations/new',
    },
    careRelationships: {
      list: () => '/settings/care-relationships',
    },
    profile: {
      edit: () => '/settings/profile/edit',
    },
  },
} as const;
```

- [ ] **Step 3: Commit**

```bash
git add utils/validation.ts constants/route.ts
git commit -m "feat: update login validation to Chinese messages, fix password rules (6-18 chars, whitespace check), add forgotPassword route"
```

---

### Task 3: Update `layouts/auth.vue`

**Files:**
- Modify: `layouts/auth.vue`

**Interfaces:**
- Consumes: nothing
- Produces: transparent layout wrapper — renders `<slot />` with no additional styling (AuthShell owns all visual chrome)

- [ ] **Step 1: Replace `layouts/auth.vue`**

```vue
<template>
  <div>
    <slot />
  </div>
</template>
```

- [ ] **Step 2: Commit**

```bash
git add layouts/auth.vue
git commit -m "feat: simplify auth layout to transparent wrapper (AuthShell owns visual chrome)"
```

---

### Task 4: Rewrite `AuthShell.vue` — Responsive Container

**Files:**
- Modify: `components/auth/AuthShell.vue`

**Interfaces:**
- Consumes: `bg-brand`, `bg-brand-dark`, `bg-brand-light`, `bg-surface`, `bg-surface-card`, `shadow-card` (from Task 1)
- Produces: named slot `#brand` — rendered in `<aside>`, hidden on `< 1024px`
- Produces: named slot `#form` — rendered in right panel, always visible; wrapped in white card on `640px–1024px`

**RWD behaviour:**
- `< 640px` (mobile): right panel only, no card, `px-5 py-10`
- `640px–1024px` (tablet): right panel in `rounded-2xl bg-surface-card shadow-card px-8 py-10`, centered, `max-w-[480px]`
- `≥ 1024px` (desktop): two-column grid (`grid-cols-2 min-h-screen`). Left: `bg-gradient-to-br from-brand-dark via-primary to-brand-light`. Right: `bg-surface`, centered `max-w-[420px]`, card reset to transparent.

- [ ] **Step 1: Rewrite `components/auth/AuthShell.vue`**

```vue
<template>
  <section class="bg-surface">
    <div class="flex min-h-screen flex-col lg:grid lg:grid-cols-2">

      <!-- Left: brand panel — desktop only -->
      <aside
        class="relative hidden overflow-hidden bg-gradient-to-br from-brand-dark via-primary to-brand-light lg:flex lg:flex-col lg:items-start lg:justify-between lg:px-16 lg:py-20"
      >
        <!-- Decorative ambient blobs -->
        <div class="pointer-events-none absolute inset-0" aria-hidden="true">
          <div class="absolute -left-20 top-10 h-64 w-64 rounded-full bg-white/10 blur-3xl"></div>
          <div class="absolute -bottom-12 right-0 h-80 w-80 rounded-full bg-brand-light/20 blur-3xl"></div>
        </div>

        <div class="relative z-10 flex h-full w-full flex-col justify-between">
          <slot name="brand" />
        </div>
      </aside>

      <!-- Right: form panel -->
      <div class="flex flex-1 items-center justify-center px-5 py-10 lg:bg-surface lg:px-12 lg:py-16">
        <!--
          Mobile  (<640px):     no visual card — transparent, no border
          Tablet  (640–1024px): white card with rounded corners and shadow
          Desktop (≥1024px):    transparent again — grid column is the container
        -->
        <div
          class="w-full
                 sm:max-w-[480px] sm:rounded-2xl sm:bg-surface-card sm:px-8 sm:py-10 sm:shadow-card
                 lg:max-w-[420px] lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none"
        >
          <slot name="form" />
        </div>
      </div>

    </div>
  </section>
</template>
```

- [ ] **Step 2: Verify shell renders correctly with placeholder content**

Navigate to `http://localhost:3000/login` (login.vue still has its old content but now uses the new shell).

Check at three viewports:
- 375px: Single column, gray background, no card border visible
- 768px: Single column, white card with rounded corners centered on gray background
- 1280px: Two columns. Left has blue-to-teal gradient. Right is light gray.

- [ ] **Step 3: Commit**

```bash
git add components/auth/AuthShell.vue
git commit -m "feat: rewrite AuthShell with DESIGN.md colors, brand/form slots, 3-tier responsive layout"
```

---

### Task 5: Rewrite `pages/login.vue` — Full Login Page

**Files:**
- Modify: `pages/login.vue`

**Interfaces:**
- Consumes: `AuthShell` (`#brand` slot, `#form` slot)
- Consumes: `validateLoginForm(email, password)` → `{ valid, errors, values }` (from Task 2)
- Consumes: `ROUTE.main()`, `ROUTE.register()`, `ROUTE.forgotPassword()` (from Task 2)
- Consumes: `bg-brand`, `text-brand`, `text-on-surface`, `text-on-surface-variant` (from Task 1)
- Produces: complete `/login` page with all features from the design spec

- [ ] **Step 1: Rewrite `pages/login.vue`**

Replace the entire file:

```vue
<template>
  <AuthShell>

    <!-- ──────────────────────────────────────────────
         Desktop left brand panel
    ────────────────────────────────────────────── -->
    <template #brand>
      <div class="flex flex-col gap-12">

        <!-- Logo + wordmark -->
        <div class="flex items-center gap-4">
          <div class="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M16 6V26M6 16H26" stroke="white" stroke-width="3.5" stroke-linecap="round"/>
            </svg>
          </div>
          <span class="text-3xl font-bold text-white">Medi Check</span>
        </div>

        <!-- Tagline -->
        <p class="max-w-xs text-lg font-medium leading-relaxed text-white/90">
          輕鬆管理每日服藥，守護自己與家人的健康
        </p>

        <!-- Feature bullets -->
        <ul class="flex flex-col gap-5">
          <li
            v-for="feature in features"
            :key="feature"
            class="flex items-center gap-3 text-white/90"
          >
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <circle cx="11" cy="11" r="10" stroke="white" stroke-width="1.5" stroke-opacity="0.5"/>
              <path d="M7 11L10 14L15 9" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span class="text-base font-medium">{{ feature }}</span>
          </li>
        </ul>
      </div>

      <!-- Slide indicator dots -->
      <div class="flex items-center gap-2" aria-hidden="true">
        <span class="h-2 w-8 rounded-full bg-white"></span>
        <span class="h-2 w-2 rounded-full bg-white/40"></span>
        <span class="h-2 w-2 rounded-full bg-white/40"></span>
      </div>
    </template>

    <!-- ──────────────────────────────────────────────
         Form panel (all screen sizes)
    ────────────────────────────────────────────── -->
    <template #form>

      <!-- Mobile / tablet: logo header (hidden on desktop) -->
      <div class="mb-8 flex flex-col items-center gap-2 lg:hidden">
        <div class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand shadow-card">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M14 5V23M5 14H23" stroke="white" stroke-width="3" stroke-linecap="round"/>
          </svg>
        </div>
        <h1 class="text-xl font-bold text-brand">Medi Check</h1>
        <p class="text-sm text-on-surface-variant">歡迎回來</p>
      </div>

      <!-- Desktop: page heading (hidden on mobile / tablet) -->
      <div class="mb-8 hidden lg:block">
        <h1 class="text-3xl font-bold text-on-surface">歡迎回來</h1>
        <p class="mt-2 text-sm leading-relaxed text-on-surface-variant">
          請輸入您的帳號資訊以繼續管理健康
        </p>
      </div>

      <!-- Backend error alert — shown only when API returns an error -->
      <UAlert
        v-if="formError"
        class="mb-6"
        color="red"
        variant="soft"
        :description="formError"
      />

      <!-- Login form -->
      <form class="flex flex-col gap-5" @submit.prevent="handleLogin">

        <!-- Email field -->
        <UFormGroup label="電子郵件" :error="errors.email">
          <UInput
            v-model="email"
            class="w-full"
            type="email"
            autocomplete="email"
            placeholder="example@email.com"
            icon="i-heroicons-envelope"
            @update:model-value="clearFieldError('email')"
          />
        </UFormGroup>

        <!-- Password field + forgot-password link -->
        <div class="flex flex-col gap-1">
          <UFormGroup label="密碼" :error="errors.password">
            <UInput
              v-model="password"
              class="w-full"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              placeholder="請輸入密碼"
              icon="i-heroicons-lock-closed"
              @update:model-value="clearFieldError('password')"
            >
              <template #trailing>
                <button
                  type="button"
                  class="flex items-center px-1 text-on-surface-variant transition-colors hover:text-on-surface"
                  :aria-label="showPassword ? '隱藏密碼' : '顯示密碼'"
                  @click="showPassword = !showPassword"
                >
                  <UIcon
                    :name="showPassword ? 'i-heroicons-eye-slash' : 'i-heroicons-eye'"
                    class="h-5 w-5"
                  />
                </button>
              </template>
            </UInput>
          </UFormGroup>

          <div class="flex justify-end">
            <NuxtLink
              :to="ROUTE.forgotPassword()"
              class="text-sm text-brand transition-colors hover:text-brand-dark"
            >
              忘記密碼？
            </NuxtLink>
          </div>
        </div>

        <!-- Submit button -->
        <UButton
          type="submit"
          block
          size="lg"
          color="primary"
          :loading="isSubmitting"
          class="mt-1"
        >
          登入
        </UButton>
      </form>

      <!-- Social login section -->
      <UDivider class="my-6" label="或使用以下方式登入" />

      <div class="grid grid-cols-2 gap-3">
        <!-- Google -->
        <UButton
          variant="outline"
          block
          @click="handleSocialLogin('google')"
        >
          <template #leading>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M17.64 9.2045C17.64 8.5663 17.5827 7.9527 17.4764 7.3636H9V10.845H13.8436C13.635 11.97 13.0009 12.9232 12.0477 13.5614V15.8195H14.9564C16.6582 14.2527 17.64 11.9454 17.64 9.2045Z" fill="#4285F4"/>
              <path d="M9 18C11.43 18 13.4673 17.1941 14.9564 15.8195L12.0477 13.5614C11.2418 14.1014 10.2109 14.4204 9 14.4204C6.65591 14.4204 4.67182 12.8372 3.96409 10.71H0.957275V13.0418C2.43818 15.9832 5.48182 18 9 18Z" fill="#34A853"/>
              <path d="M3.96409 10.71C3.78409 10.17 3.68182 9.5932 3.68182 9C3.68182 8.4068 3.78409 7.83 3.96409 7.29V4.9582H0.957273C0.347727 6.1732 0 7.5477 0 9C0 10.4523 0.347727 11.8268 0.957273 13.0418L3.96409 10.71Z" fill="#FBBC05"/>
              <path d="M9 3.5795C10.3214 3.5795 11.5077 4.0336 12.4405 4.9255L15.0218 2.3441C13.4632 0.8918 11.4259 0 9 0C5.48182 0 2.43818 2.0168 0.957275 4.9582L3.96409 7.29C4.67182 5.1627 6.65591 3.5795 9 3.5795Z" fill="#EA4335"/>
            </svg>
          </template>
          Google
        </UButton>

        <!-- Apple -->
        <UButton
          variant="outline"
          block
          @click="handleSocialLogin('apple')"
        >
          <template #leading>
            <svg width="15" height="18" viewBox="0 0 15 18" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M12.4146 9.55273C12.4023 7.92676 13.1572 6.7207 14.6035 5.8418C13.7959 4.71094 12.5654 4.08691 10.9307 3.96094C9.38574 3.83789 7.69629 4.84863 7.0957 4.84863C6.45996 4.84863 4.95117 4.00195 3.76172 4.00195C1.30176 4.03711 -0.28418 5.88574 -0.28418 9.62402C-0.28418 10.8242 -0.0781251 12.0654 0.333008 13.3477C0.885742 14.9854 2.91895 18.8555 5.03711 18.7939C6.14063 18.7676 6.9209 18.0293 8.35352 18.0293C9.74121 18.0293 10.4639 18.7939 11.6885 18.7939C13.8271 18.7617 15.6719 15.2314 16.2002 13.5879C13.2725 12.2285 12.4146 9.63184 12.4146 9.55273ZM10.0352 2.73633C11.2305 1.30371 11.1162 0 11.0811 -0.459961C10.0352 -0.400391 8.82227 0.232422 8.12988 1.00781C7.37305 1.83691 6.94238 2.86035 7.03125 4.00195C8.16699 4.09277 9.19629 3.53906 10.0352 2.73633Z"/>
            </svg>
          </template>
          Apple
        </UButton>
      </div>

      <!-- Register link -->
      <p class="mt-8 text-center text-sm text-on-surface-variant">
        還沒有帳號？
        <NuxtLink
          :to="ROUTE.register()"
          class="font-semibold text-brand transition-colors hover:text-brand-dark"
        >
          立即註冊
        </NuxtLink>
      </p>

      <!-- Copyright -->
      <p class="mt-3 text-center text-xs text-on-surface-variant/60">
        © 2025 Medi Check.
      </p>
    </template>

  </AuthShell>
</template>

<script setup lang="ts">
import AuthShell from '~/components/auth/AuthShell.vue'
import { ROUTE } from '~/constants/route'
import { validateLoginForm } from '~/utils/validation'

definePageMeta({ layout: 'auth' })

useHead({
  title: '登入 — Medi Check',
  meta: [{ name: 'description', content: '登入以繼續管理您的服藥與健康紀錄。' }],
})

const features = ['精準定時提醒', '多位家人管理', '醫療級資安保護']

const email       = ref('')
const password    = ref('')
const showPassword = ref(false)
const isSubmitting = ref(false)
const formError   = ref('')
const errors      = reactive<{ email?: string; password?: string }>({})
const router      = useRouter()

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
    await $fetch('/auth/sign-in', {
      method: 'POST',
      body: { email: result.values.email, password: result.values.password },
    })
    await router.push(ROUTE.main())
  } catch (err: unknown) {
    const apiErr = err as { data?: { message?: string } }
    formError.value = apiErr?.data?.message ?? '登入失敗，請檢查您的帳號與密碼。'
  } finally {
    isSubmitting.value = false
  }
}

const handleSocialLogin = (provider: 'google' | 'apple') => {
  console.warn(`[Medi Check] Social login via ${provider} is not yet implemented.`)
}
</script>
```

- [ ] **Step 2: Verify mobile layout (~375px viewport)**

Set viewport to 375px width. Expected:
- Logo (blue rounded square + plus icon) centered at top
- "Medi Check" in `text-brand` below
- "歡迎回來" subtitle in `text-on-surface-variant`
- "電子郵件" label + email input with envelope icon
- "密碼" label + password input with lock icon + eye toggle button
- "忘記密碼？" right-aligned link below password field
- "登入" full-width blue button
- Horizontal divider "或使用以下方式登入"
- Google and Apple buttons side-by-side (2-column grid)
- "還沒有帳號？立即註冊" link at bottom
- "© 2025 Medi Check." copyright in small text
- No visible card border

- [ ] **Step 3: Verify tablet layout (~768px viewport)**

Set viewport to 768px. Expected:
- Same content as mobile, but now inside a white card with rounded corners and soft shadow
- Card centered on the `bg-surface` gray background
- Card has `rounded-2xl` corners clearly visible

- [ ] **Step 4: Verify desktop layout (~1280px viewport)**

Set viewport to 1280px. Expected:
- Left column: primary gradient background (dark blue → mid blue → light blue), white logo icon in translucent square, "Medi Check" bold white text, tagline, three check-circle feature bullets, slide dots at bottom-left
- Right column: light gray surface background, "歡迎回來" h1 heading, subtitle text (no mobile logo header visible), form, social buttons, register link, copyright

- [ ] **Step 5: Verify form validation errors (all messages)**

1. Submit empty form → "請輸入電子郵件" under email, "請輸入密碼" under password
2. Enter `notanemail` → "電子郵件格式不正確"
3. Enter `pass word1` (with space) → "密碼不得包含空白字元"
4. Enter `Ab1!` (4 chars) → "密碼長度須為 6–18 個字元"
5. Enter `abcdef!` (no uppercase) → "密碼須包含至少一個大寫字母"
6. Enter `Abcdefg` (no special char) → "密碼須包含至少一個特殊字元（!@#$%^&*）"

- [ ] **Step 6: Verify password show/hide toggle**

Click the eye icon in the password field. Confirm:
- Field type changes from `password` to `text` (characters become visible)
- Icon changes from `eye` to `eye-slash`
- Click again → type reverts to `password`, icon reverts to `eye`

- [ ] **Step 7: Verify social login placeholder**

Click "Google" or "Apple" button. Open browser DevTools console. Expected: `[Medi Check] Social login via google is not yet implemented.` (no error thrown, no navigation).

- [ ] **Step 8: Commit**

```bash
git add pages/login.vue
git commit -m "feat: implement login page with Chinese copy, RWD layout, Nuxt UI components, validation, and social login placeholders"
```

---

## Self-Review Checklist

- [x] **Spec coverage:**
  - Email field with format validation ✓ (Task 5 + Task 2)
  - Password field with show/hide toggle ✓ (Task 5)
  - 忘記密碼？ link ✓ (Task 5, ROUTE.forgotPassword from Task 2)
  - 登入 button with loading state ✓ (Task 5)
  - Google / Apple social buttons (UI only) ✓ (Task 5)
  - 還沒有帳號？立即註冊 link ✓ (Task 5)
  - Backend error display (UAlert above form) ✓ (Task 5)
  - Mobile RWD ✓ (Task 4 shell + Task 5 form)
  - Tablet RWD ✓ (Task 4 shell card)
  - Desktop RWD ✓ (Task 4 two-column grid + Task 5 brand slot)
  - DESIGN.md colors ✓ (Task 1)
  - Be Vietnam Pro font ✓ (Task 1)
  - Chinese validation messages ✓ (Task 2)
  - Password rule 6–18 chars ✓ (Task 2)
  - No hardcoded routes ✓ (all use ROUTE.*)

- [x] **No placeholders:** All steps have complete code blocks.

- [x] **Type consistency:**
  - `validateLoginForm` → `{ valid: boolean; errors: LoginErrors; values: { email: string; password: string } }` used consistently in Task 2 (definition) and Task 5 (consumption).
  - `ROUTE.forgotPassword()` defined in Task 2, consumed in Task 5.
  - `clearFieldError` takes `keyof typeof errors` which is `'email' | 'password'` — matches `errors` reactive object shape.
