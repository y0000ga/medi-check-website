<template>
  <div class="px-4 pb-10 pt-6 md:px-6 lg:px-8">

    <!-- Back link -->
    <NuxtLink
      :to="ROUTE.schedule.list()"
      class="mb-6 flex items-center gap-1.5 text-sm text-on-surface-variant
             transition-colors hover:text-on-surface"
    >
      <UIcon name="i-heroicons-arrow-left" class="h-4 w-4" />
      返回排程列表
    </NuxtLink>

    <h1 class="mb-5 text-2xl font-bold text-on-surface">新增排程</h1>

    <!-- Step progress -->
    <div class="mb-8">
      <StepProgress :steps="STEPS" :current="currentStep" />
    </div>

    <!-- ═══════════════════════════════
         Step 0: 選擇照護對象
    ═══════════════════════════════ -->
    <div v-if="currentStep === 0">
      <div class="mb-4">
        <UInput
          v-model="patientSearch"
          placeholder="搜尋病人姓名..."
          icon="i-heroicons-magnifying-glass"
        />
      </div>

      <p class="mb-3 text-sm font-medium text-on-surface-variant">照護對象列表</p>

      <div v-if="patientsLoading" class="py-8 text-center text-sm text-on-surface-variant">載入中…</div>

      <div v-else class="space-y-2">
        <div
          v-for="p in pagedPatients"
          :key="p.id"
          class="flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 transition-colors"
          :class="selectedPatientId === p.id
            ? 'border-brand bg-brand-container/20'
            : 'border-outline-variant hover:border-outline'"
          @click="selectedPatientId = p.id"
        >
          <div
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-bold"
            :class="selectedPatientId === p.id ? 'bg-brand text-white' : 'bg-brand-container text-brand'"
          >{{ p.name.charAt(0) }}</div>

          <div class="flex-1">
            <p class="font-semibold text-on-surface">{{ p.name }}</p>
            <p v-if="p.relation" class="text-sm text-on-surface-variant">{{ p.relation }}</p>
          </div>

          <div
            class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2"
            :class="selectedPatientId === p.id ? 'border-brand bg-brand' : 'border-outline'"
          >
            <UIcon v-if="selectedPatientId === p.id" name="i-heroicons-check" class="h-3 w-3 text-white" />
          </div>
        </div>

        <div v-if="filteredPatients.length === 0" class="py-8 text-center text-sm text-on-surface-variant">
          找不到符合的照護對象
        </div>
      </div>

      <!-- Patients pagination -->
      <div v-if="totalPatientPages > 1" class="mt-4 flex justify-center gap-2">
        <button
          class="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface"
          @click="patientPage > 1 && patientPage--"
        ><UIcon name="i-heroicons-chevron-left" class="h-4 w-4" /></button>
        <button
          v-for="n in totalPatientPages"
          :key="n"
          class="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-medium transition-colors"
          :class="n === patientPage ? 'bg-brand text-white' : 'text-on-surface hover:bg-surface'"
          @click="patientPage = n"
        >{{ n }}</button>
        <button
          class="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface"
          @click="patientPage < totalPatientPages && patientPage++"
        ><UIcon name="i-heroicons-chevron-right" class="h-4 w-4" /></button>
      </div>
    </div>

    <!-- ═══════════════════════════════
         Step 1: 選擇藥品
    ═══════════════════════════════ -->
    <div v-else-if="currentStep === 1">
      <div class="mb-4">
        <UInput
          v-model="medicationSearch"
          placeholder="搜尋藥品名稱..."
          icon="i-heroicons-magnifying-glass"
        />
      </div>

      <p class="mb-3 text-sm font-medium text-on-surface-variant">
        {{ selectedPatient?.name }} 的藥品
      </p>

      <div v-if="medicationsLoading" class="rounded-2xl bg-surface-variant py-10 text-center text-sm text-on-surface-variant">
        載入中…
      </div>
      <div v-else-if="filteredMedications.length === 0" class="rounded-2xl bg-surface-variant py-10 text-center text-sm text-on-surface-variant">
        此照護對象目前無藥品記錄
      </div>

      <div v-else class="space-y-2">
        <div
          v-for="m in filteredMedications"
          :key="m.id"
          class="flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 transition-colors"
          :class="selectedMedicationId === m.id
            ? 'border-brand bg-brand-container/20'
            : 'border-outline-variant hover:border-outline'"
          @click="selectedMedicationId = m.id"
        >
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            :class="getFormMeta(m.dosage_form).bgClass"
          >
            <UIcon :name="getFormMeta(m.dosage_form).icon" class="h-5 w-5" :class="getFormMeta(m.dosage_form).textClass" />
          </div>

          <div class="flex-1">
            <p class="font-semibold text-on-surface">{{ m.name }}</p>
            <p class="text-sm text-on-surface-variant">{{ m.dosage_form }}</p>
          </div>

          <div
            class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2"
            :class="selectedMedicationId === m.id ? 'border-brand bg-brand' : 'border-outline'"
          >
            <UIcon v-if="selectedMedicationId === m.id" name="i-heroicons-check" class="h-3 w-3 text-white" />
          </div>
        </div>
      </div>
    </div>

    <!-- ═══════════════════════════════
         Step 2: 設定規則
    ═══════════════════════════════ -->
    <div v-else-if="currentStep === 2">
      <!-- Selection summary chips -->
      <div class="mb-5 flex flex-wrap gap-2">
        <span class="flex items-center gap-1.5 rounded-full bg-brand-container px-3 py-1 text-xs font-medium text-brand">
          <UIcon name="i-heroicons-user" class="h-3.5 w-3.5" />
          {{ selectedPatient?.name }}
        </span>
        <span class="flex items-center gap-1.5 rounded-full bg-brand-container px-3 py-1 text-xs font-medium text-brand">
          <UIcon name="i-heroicons-link" class="h-3.5 w-3.5" />
          {{ selectedMedication?.name }}
        </span>
      </div>

      <div class="space-y-5">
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
          <UFormGroup label="劑量" required :error="formErrors.dosage">
            <UInput
              v-model="form.dosage"
              type="number"
              min="1"
              step="1"
              placeholder="1"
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

        <!-- ── Repeat fields ── -->
        <template v-if="form.scheduleType === 'repeat'">
          <div class="rounded-2xl border-2 border-outline-variant p-4">
            <div class="mb-3 flex items-center gap-2 text-sm font-semibold text-on-surface">
              <UIcon name="i-heroicons-arrow-path" class="h-4 w-4 text-brand" />
              重複規則設定
            </div>

            <div class="space-y-4">
              <!-- 頻率單位 + 間隔 -->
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
                    placeholder="1"
                    @update:model-value="formErrors.repeatInterval = undefined"
                  />
                </UFormGroup>
              </div>

              <!-- 指定星期（僅週頻率） -->
              <div v-if="form.repeatFrequency === 'weekly'">
                <p class="mb-2 text-sm font-medium text-on-surface">
                  指定星期
                  <span class="text-app-error">*</span>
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
                  placeholder="12"
                  @update:model-value="formErrors.endCount = undefined"
                />
              </UFormGroup>
            </div>
          </div>
        </template>
      </div>
    </div>

    <!-- ═══════════════════════════════
         Step 3: 確認送出
    ═══════════════════════════════ -->
    <div v-else>
      <div class="rounded-2xl bg-surface-card p-5 shadow-card">
        <h2 class="mb-4 font-semibold text-on-surface">排程摘要</h2>
        <dl class="space-y-3">
          <div v-for="item in confirmSummary" :key="item.label" class="flex gap-4">
            <dt class="w-24 shrink-0 text-sm text-on-surface-variant">{{ item.label }}</dt>
            <dd class="flex-1 text-sm font-medium text-on-surface">{{ item.value }}</dd>
          </div>
        </dl>
      </div>

      <!-- Weekdays display -->
      <div v-if="form.scheduleType === 'repeat' && form.repeatFrequency === 'weekly' && form.repeatDays.length > 0" class="mt-3 flex items-center gap-2 px-1">
        <p class="text-sm text-on-surface-variant">指定星期：</p>
        <div class="flex gap-1.5">
          <span
            v-for="day in sortedSelectedDays"
            :key="day.value"
            class="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white"
          >{{ day.label }}</span>
        </div>
      </div>
    </div>

    <!-- ── Navigation buttons ── -->
    <div class="mt-8 flex gap-3">
      <UButton
        variant="outline"
        class="flex-1"
        @click="handleBack"
      >{{ currentStep === 0 ? '取消' : '上一步' }}</UButton>

      <UButton
        class="flex-1"
        :disabled="isNextDisabled"
        :loading="isSubmitting"
        @click="handleNext"
      >{{ currentStep === STEPS.length - 1 ? '確認新增' : '下一步' }}</UButton>
    </div>

  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { getFormMeta, DOSAGE_UNITS, WEEK_DAYS, formatTime, WEEKDAY_TO_INT } from '~/utils/mockSchedules'
import type { WeekDay } from '~/utils/mockSchedules'

useHead({ title: '新增排程 — Medi Check' })

const router      = useRouter()
const { request } = useApi()
const toast       = useToast()

const STEPS = ['選擇照護對象', '選擇藥品', '設定規則', '確認送出']
const PATIENT_PAGE_SIZE = 4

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

// ── Interfaces ────────────────────────────────────────────────────────────────
interface PatientOption { id: string; name: string; relation?: string }
interface MedicationOption { id: string; name: string; dosage_form: string; patient_id: string; patient_name: string }
interface ListMedicationResponse { page: number; total_size: number; list: MedicationOption[] }

// ── State ─────────────────────────────────────────────────────────────────────
const currentStep  = ref(0)
const isSubmitting = ref(false)

// Step 0
const patients        = ref<PatientOption[]>([])
const patientsLoading = ref(false)
const patientSearch   = ref('')
const selectedPatientId = ref('')
const patientPage     = ref(1)

// Step 1
const medications        = ref<MedicationOption[]>([])
const medicationsLoading = ref(false)
const medicationSearch   = ref('')
const selectedMedicationId = ref('')

// Step 2
const form = reactive({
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

// ── Load patients on mount ────────────────────────────────────────────────────
onMounted(async () => {
  patientsLoading.value = true
  try {
    const res = await request<PatientOption[]>('/patients/options')
    if (res.success && res.data) patients.value = res.data
    else toast.add({ title: '無法載入照護對象', description: res.error?.message, color: 'red' })
  } catch (err) {
    toast.add({ title: '無法載入照護對象', description: extractApiError(err), color: 'red' })
  } finally {
    patientsLoading.value = false
  }
})

// ── Load medications when patient selected ────────────────────────────────────
watch(selectedPatientId, async (newId) => {
  medications.value = []
  selectedMedicationId.value = ''
  if (!newId) return
  medicationsLoading.value = true
  try {
    const res = await request<ListMedicationResponse>(`/patients/${newId}/medications`, {
      params: { page: 1, page_size: 100 },
    })
    if (res.success && res.data) medications.value = res.data.list
  } catch (err) {
    toast.add({ title: '無法載入藥品', description: extractApiError(err), color: 'red' })
  } finally {
    medicationsLoading.value = false
  }
})

// ── Derived ───────────────────────────────────────────────────────────────────
const selectedPatient = computed(() =>
  patients.value.find(p => p.id === selectedPatientId.value) ?? null
)
const selectedMedication = computed(() =>
  medications.value.find(m => m.id === selectedMedicationId.value) ?? null
)

const filteredPatients = computed(() => {
  const q = patientSearch.value.trim().toLowerCase()
  return q ? patients.value.filter(p => p.name.toLowerCase().includes(q)) : patients.value
})

const totalPatientPages = computed(() =>
  Math.max(1, Math.ceil(filteredPatients.value.length / PATIENT_PAGE_SIZE))
)
const pagedPatients = computed(() =>
  filteredPatients.value.slice((patientPage.value - 1) * PATIENT_PAGE_SIZE, patientPage.value * PATIENT_PAGE_SIZE)
)

watch(patientSearch, () => { patientPage.value = 1 })

const filteredMedications = computed(() => {
  const q = medicationSearch.value.trim().toLowerCase()
  return q ? medications.value.filter(m => m.name.toLowerCase().includes(q)) : medications.value
})

const isNextDisabled = computed(() => {
  if (currentStep.value === 0) return !selectedPatientId.value
  if (currentStep.value === 1) return !selectedMedicationId.value
  return false
})

const sortedSelectedDays = computed(() =>
  WEEK_DAYS.filter(w => form.repeatDays.includes(w.value))
)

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
  else if (c === 'date') form.endCount = ''
  else if (c === 'count') form.endDate = ''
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

// ── Step 2 validation ─────────────────────────────────────────────────────────
const validateStep2 = () => {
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

// ── Navigation ────────────────────────────────────────────────────────────────
const handleBack = () => {
  if (currentStep.value === 0) router.push(ROUTE.schedule.list())
  else currentStep.value--
}

const handleNext = async () => {
  if (currentStep.value === 2 && !validateStep2()) return

  if (currentStep.value < STEPS.length - 1) {
    currentStep.value++
    return
  }

  // Submit
  if (!selectedMedication.value) return
  isSubmitting.value = true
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

    const res = await request<{ id: string }>(
      `/medications/${selectedMedicationId.value}/schedules`,
      { method: 'POST', body },
    )
    if (!res.success) {
      toast.add({ title: '新增失敗', description: res.error?.message, color: 'red' })
      return
    }
    toast.add({ title: '排程已新增', color: 'green' })
    await router.push(ROUTE.schedule.list())
  } catch (err) {
    toast.add({ title: '新增失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSubmitting.value = false
  }
}

// ── Confirm summary ───────────────────────────────────────────────────────────
const confirmSummary = computed(() => {
  const patient = selectedPatient.value
  const med     = selectedMedication.value
  const items: { label: string; value: string }[] = [
    {
      label: '照護對象',
      value: patient ? `${patient.name}${patient.relation ? `（${patient.relation}）` : ''}` : '',
    },
    {
      label: '藥品',
      value: med ? `${med.name}（${med.dosage_form}）` : '',
    },
    { label: '開始日期', value: form.startDate },
    { label: '服藥時間', value: form.timeSlots.map(t => formatTime(t)).join(' / ') },
    { label: '劑量',     value: `${form.dosage} ${form.dosageUnit}` },
    { label: '排程類型', value: form.scheduleType === 'once' ? '單次' : '重複' },
  ]
  if (form.scheduleType === 'repeat') {
    const freqLabel = form.repeatFrequency === 'daily' ? '日' : '週'
    items.push({ label: '頻率', value: `每 ${form.repeatInterval} ${freqLabel}` })
    const endLabel =
      form.endCondition === 'never' ? '永不結束' :
      form.endCondition === 'date'  ? `至 ${form.endDate}` :
      `${form.endCount} 次後結束`
    items.push({ label: '結束條件', value: endLabel })
  }
  return items
})
</script>
