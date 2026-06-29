<template>
  <div class="px-4 pb-10 pt-6 md:px-6 lg:px-8">

    <!-- Back link -->
    <NuxtLink
      :to="ROUTE.schedule.detail(id)"
      class="mb-6 flex items-center gap-1.5 text-sm text-on-surface-variant
             transition-colors hover:text-on-surface"
    >
      <UIcon name="i-heroicons-arrow-left" class="h-4 w-4" />
      返回排程列表
    </NuxtLink>

    <!-- Not found -->
    <div v-if="!isLoading && !schedule" class="flex flex-col items-center py-16 text-center">
      <UIcon name="i-heroicons-calendar-x-mark" class="mb-4 h-16 w-16 text-outline" />
      <p class="text-lg font-semibold text-on-surface">找不到此排程</p>
      <UButton class="mt-4" variant="outline" :to="ROUTE.schedule.list()">返回列表</UButton>
    </div>

    <template v-else-if="schedule">
      <h1 class="mb-6 text-2xl font-bold text-on-surface">編輯排程</h1>

      <div class="rounded-2xl bg-surface-card p-5 shadow-card">
        <div class="space-y-5">

          <!-- 所屬照護對象 (read-only) -->
          <UFormGroup label="所屬照護對象">
            <USelect v-model="form.patientId" :options="patientOptions" disabled />
          </UFormGroup>

          <!-- 藥品名稱 (read-only) -->
          <UFormGroup label="藥品名稱">
            <USelect v-model="form.medicationId" :options="medicationOptions" disabled />
          </UFormGroup>

          <!-- 開始日期 -->
          <UFormGroup label="開始日期" required :error="formErrors.startDate">
            <UInput
              v-model="form.startDate"
              type="date"
              @update:model-value="formErrors.startDate = undefined"
            />
          </UFormGroup>

          <!-- 服藥時間 -->
          <div>
            <p class="mb-2 text-sm font-medium text-on-surface">
              服藥時間
              <span class="text-app-error">*</span>
            </p>
            <p v-if="formErrors.timeSlots" class="mb-1 text-xs text-app-error">{{ formErrors.timeSlots }}</p>
            <div class="space-y-2">
              <div v-for="(_, i) in form.timeSlots" :key="i" class="flex items-center gap-2">
                <div class="relative flex-1">
                  <UIcon name="i-heroicons-clock" class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
                  <input
                    type="time"
                    :value="form.timeSlots[i]"
                    class="w-full rounded-lg border border-outline-variant bg-white py-2 pl-9 pr-4
                           text-sm text-on-surface focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
                    @input="updateTimeSlot(i, ($event.target as HTMLInputElement).value)"
                  />
                </div>
                <button
                  type="button"
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg
                         text-app-error transition-colors hover:bg-app-error/10
                         disabled:cursor-not-allowed disabled:opacity-40"
                  :disabled="form.timeSlots.length <= 1"
                  @click="removeTimeSlot(i)"
                ><UIcon name="i-heroicons-trash" class="h-4 w-4" /></button>
              </div>
            </div>
            <button
              type="button"
              class="mt-2 flex w-full items-center justify-center gap-2 rounded-xl
                     border-2 border-dashed border-outline-variant py-2.5 text-sm
                     text-on-surface-variant transition-colors hover:border-brand hover:text-brand"
              @click="addTimeSlot"
            >
              <UIcon name="i-heroicons-plus-circle" class="h-4 w-4" />
              新增時段
            </button>
          </div>

          <!-- 劑量 + 單位 -->
          <div class="grid grid-cols-2 gap-3">
            <UFormGroup label="單次劑量" required :error="formErrors.dosage">
              <UInput
                v-model="form.dosage"
                type="number"
                min="1"
                step="1"
                @update:model-value="formErrors.dosage = undefined"
              />
            </UFormGroup>
            <UFormGroup label="單位">
              <USelect v-model="form.dosageUnit" :options="DOSAGE_UNITS" />
            </UFormGroup>
          </div>

          <!-- 排程類型 -->
          <UFormGroup label="排程類型" required>
            <USelect v-model="form.scheduleType" :options="SCHEDULE_TYPE_OPTIONS" />
          </UFormGroup>

          <!-- ── Repeat section ── -->
          <div v-if="form.scheduleType === 'repeat'" class="rounded-2xl border-2 border-outline-variant p-4">
            <div class="mb-3 flex items-center gap-2 text-sm font-semibold text-on-surface">
              <UIcon name="i-heroicons-arrow-path" class="h-4 w-4 text-brand" />
              重複規則設定
            </div>

            <div class="space-y-4">
              <!-- 頻率 + 間隔 -->
              <div class="grid grid-cols-2 gap-3">
                <UFormGroup label="頻率">
                  <USelect v-model="form.repeatFrequency" :options="FREQ_OPTIONS" />
                </UFormGroup>
                <UFormGroup label="間隔（每 N）" :error="formErrors.repeatInterval">
                  <UInput
                    v-model="form.repeatInterval"
                    type="number"
                    min="1"
                    step="1"
                    @update:model-value="formErrors.repeatInterval = undefined"
                  />
                </UFormGroup>
              </div>

              <!-- 指定星期 -->
              <div v-if="form.repeatFrequency === 'weekly'">
                <p class="mb-2 text-sm font-medium text-on-surface">
                  指定星期<span class="text-app-error">*</span>
                </p>
                <p v-if="formErrors.repeatDays" class="mb-1 text-xs text-app-error">{{ formErrors.repeatDays }}</p>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="day in WEEK_DAYS"
                    :key="day.value"
                    type="button"
                    class="flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium transition-colors"
                    :class="form.repeatDays.includes(day.value)
                      ? 'bg-brand text-white'
                      : 'bg-surface-variant text-on-surface-variant hover:bg-outline-variant'"
                    @click="toggleDay(day.value)"
                  >{{ day.label }}</button>
                </div>
              </div>

              <!-- 結束條件 -->
              <UFormGroup label="結束條件">
                <USelect v-model="form.endCondition" :options="END_CONDITION_OPTIONS" />
              </UFormGroup>

              <!-- 結束日期 -->
              <UFormGroup
                v-if="form.endCondition === 'date'"
                label="結束日期"
                required
                :error="formErrors.endDate"
              >
                <UInput
                  v-model="form.endDate"
                  type="date"
                  @update:model-value="formErrors.endDate = undefined"
                />
              </UFormGroup>

              <!-- 發生次數 -->
              <UFormGroup
                v-if="form.endCondition === 'count'"
                label="發生次數"
                required
                :error="formErrors.endCount"
              >
                <UInput
                  v-model="form.endCount"
                  type="number"
                  min="1"
                  step="1"
                  @update:model-value="formErrors.endCount = undefined"
                />
              </UFormGroup>

              <!-- Result note -->
              <div class="flex items-start gap-2 rounded-xl bg-brand-container/40 px-3 py-2 text-xs text-brand">
                <UIcon name="i-heroicons-information-circle" class="mt-0.5 h-4 w-4 shrink-0" />
                <span class="leading-relaxed">
                  結束於：
                  <strong v-if="form.endCondition === 'never'">無結束日期</strong>
                  <strong v-else-if="form.endCondition === 'date'">{{ form.endDate || '（請選擇日期）' }}</strong>
                  <strong v-else>{{ form.endCount || '—' }} 次後結束</strong>
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>

      <!-- Action buttons -->
      <div class="mt-6 flex gap-3">
        <UButton variant="outline" class="flex-1" :to="ROUTE.schedule.detail(id)">取消</UButton>
        <UButton class="flex-1" :loading="isSaving" @click="handleSave">儲存變更</UButton>
      </div>
    </template>

  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { DOSAGE_UNITS, WEEK_DAYS, WEEKDAY_TO_INT, INT_TO_WEEKDAY } from '~/utils/mockSchedules'
import type { WeekDay } from '~/utils/mockSchedules'

const route       = useRoute()
const router      = useRouter()
const id          = computed(() => String(route.params.id ?? ''))
const { request } = useApi()
const toast       = useToast()

useHead({ title: '編輯排程 — Medi Check' })

const SCHEDULE_TYPE_OPTIONS = [
  { label: '單次', value: 'once' },
  { label: '重複', value: 'repeat' },
]
const FREQ_OPTIONS = [
  { label: '日', value: 'daily' },
  { label: '週', value: 'weekly' },
]
const END_CONDITION_OPTIONS = [
  { label: '永不結束', value: 'never' },
  { label: '指定日期', value: 'date' },
  { label: '指定次數', value: 'count' },
]

interface ScheduleDetailResponse {
  id: string; patient_id: string; patient_name: string
  medication_id: string; medication_name: string; medication_dosage_form: string
  timezone: string; start_date: string; time_slots: string[]
  amount: number; dose_unit: string | null
  frequency_unit: string | null; interval: number | null
  weekdays: number[] | null; end_type: string | null
  until_date: string | null; occurrence_count: number | null
}

// ── Form state ────────────────────────────────────────────────────────────────
const form = reactive({
  patientId:       '',
  medicationId:    '',
  startDate:       '',
  timeSlots:       ['08:00'] as string[],
  dosage:          1 as number | string,
  dosageUnit:      'tablet' as string,
  scheduleType:    'once' as 'once' | 'repeat',
  repeatFrequency: 'daily' as 'daily' | 'weekly',
  repeatInterval:  1 as number | string,
  repeatDays:      [] as WeekDay[],
  endCondition:    'never' as 'never' | 'date' | 'count',
  endDate:         '',
  endCount:        '' as number | string,
})

interface FormErrors {
  startDate?: string; timeSlots?: string; dosage?: string
  repeatInterval?: string; repeatDays?: string; endDate?: string; endCount?: string
}
const formErrors = reactive<FormErrors>({})
const isSaving   = ref(false)
const isLoading  = ref(false)

const patientName    = ref('')
const medicationName = ref('')
const schedule       = computed(() => patientName.value ? { id: id.value } : null)

const patientOptions   = computed(() =>
  patientName.value ? [{ label: patientName.value, value: form.patientId }] : []
)
const medicationOptions = computed(() =>
  medicationName.value ? [{ label: medicationName.value, value: form.medicationId }] : []
)

// ── Load from API ─────────────────────────────────────────────────────────────
onMounted(async () => {
  isLoading.value = true
  try {
    const res = await request<ScheduleDetailResponse>(`/schedules/${id.value}`)
    if (res.success && res.data) {
      const s = res.data
      patientName.value    = s.patient_name
      medicationName.value = s.medication_name
      form.patientId       = s.patient_id
      form.medicationId    = s.medication_id
      form.startDate       = s.start_date
      form.timeSlots       = [...s.time_slots]
      form.dosage          = s.amount
      form.dosageUnit      = s.dose_unit ?? 'tablet'

      const isRepeat = s.frequency_unit !== null
      form.scheduleType = isRepeat ? 'repeat' : 'once'
      if (isRepeat) {
        form.repeatFrequency = s.frequency_unit === 'week' ? 'weekly' : 'daily'
        form.repeatInterval  = s.interval ?? 1
        form.repeatDays      = (s.weekdays ?? []).map(n => INT_TO_WEEKDAY[n]).filter(Boolean) as WeekDay[]
        const endType        = s.end_type ?? 'never'
        form.endCondition    = endType === 'never' ? 'never' : endType === 'until' ? 'date' : 'count'
        form.endDate         = s.until_date ?? ''
        form.endCount        = s.occurrence_count ?? ''
      }
    }
  } catch { /* schedule stays null → not found */ }
  finally { isLoading.value = false }
})

// ── Watchers ──────────────────────────────────────────────────────────────────
watch(() => form.scheduleType, (t) => {
  if (t === 'once') {
    form.repeatFrequency = 'daily'; form.repeatInterval = 1; form.repeatDays = []
    form.endCondition = 'never'; form.endDate = ''; form.endCount = ''
  }
})
watch(() => form.repeatFrequency, (f) => { if (f === 'daily') form.repeatDays = [] })
watch(() => form.endCondition, (c) => {
  if (c === 'never') { form.endDate = ''; form.endCount = '' }
  else if (c === 'date')  form.endCount = ''
  else if (c === 'count') form.endDate  = ''
})

// ── Time slots ────────────────────────────────────────────────────────────────
const addTimeSlot    = () => { form.timeSlots.push('08:00') }
const removeTimeSlot = (i: number) => { if (form.timeSlots.length > 1) form.timeSlots.splice(i, 1) }
const updateTimeSlot = (i: number, v: string) => { form.timeSlots[i] = v }

const toggleDay = (day: WeekDay) => {
  const idx = form.repeatDays.indexOf(day)
  if (idx === -1) form.repeatDays.push(day)
  else form.repeatDays.splice(idx, 1)
}

// ── Validation ────────────────────────────────────────────────────────────────
const validate = () => {
  Object.assign(formErrors, {
    startDate: undefined, timeSlots: undefined, dosage: undefined,
    repeatInterval: undefined, repeatDays: undefined, endDate: undefined, endCount: undefined,
  })
  let ok = true
  if (!form.startDate) { formErrors.startDate = '請選擇開始日期'; ok = false }
  if (form.timeSlots.some(t => !t)) { formErrors.timeSlots = '請填寫所有服藥時間'; ok = false }
  if (!form.dosage || Number(form.dosage) < 1) { formErrors.dosage = '請輸入有效劑量'; ok = false }
  if (form.scheduleType === 'repeat') {
    const interval = Number(form.repeatInterval)
    if (!interval || interval < 1 || !Number.isInteger(interval)) {
      formErrors.repeatInterval = '請輸入正整數間隔'; ok = false
    }
    if (form.repeatFrequency === 'weekly' && form.repeatDays.length === 0) {
      formErrors.repeatDays = '請選擇至少一個星期'; ok = false
    }
    if (form.endCondition === 'date' && !form.endDate) {
      formErrors.endDate = '請選擇結束日期'; ok = false
    }
    if (form.endCondition === 'count') {
      const cnt = Number(form.endCount)
      if (!cnt || cnt < 1 || !Number.isInteger(cnt)) {
        formErrors.endCount = '請輸入正整數次數'; ok = false
      }
    }
  }
  return ok
}

// ── Save ──────────────────────────────────────────────────────────────────────
const handleSave = async () => {
  if (!validate()) return

  isSaving.value = true
  try {
    const timezone = import.meta.client ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC'
    const body: Record<string, unknown> = {
      timezone,
      start_date: form.startDate,
      time_slots: [...form.timeSlots],
      amount: Number(form.dosage),
      ...(form.dosageUnit ? { dose_unit: form.dosageUnit } : {}),
    }
    if (form.scheduleType === 'repeat') {
      body.frequency_unit = form.repeatFrequency === 'daily' ? 'day' : 'week'
      body.interval       = Number(form.repeatInterval)
      body.weekdays       = form.repeatDays.map(d => WEEKDAY_TO_INT[d])
      body.end_type       = form.endCondition === 'never' ? 'never' : form.endCondition === 'date' ? 'until' : 'counts'
      if (form.endCondition === 'date')  body.until_date       = form.endDate
      if (form.endCondition === 'count') body.occurrence_count = Number(form.endCount)
    }

    const res = await request(`/schedules/${id.value}`, { method: 'PATCH', body })
    if (!res.success) {
      toast.add({ title: '儲存失敗', description: res.error?.message, color: 'red' })
      return
    }
    toast.add({ title: '已儲存', color: 'green' })
    await router.push(ROUTE.schedule.detail(id.value))
  } catch (err) {
    toast.add({ title: '儲存失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSaving.value = false
  }
}
</script>
