<template>
  <div class="px-4 pb-10 pt-6 md:px-6 lg:px-8">
    <div class="mx-auto max-w-2xl">

      <!-- Back link -->
      <NuxtLink
        :to="backRoute"
        class="mb-6 flex items-center gap-1.5 text-sm text-on-surface-variant
               transition-colors hover:text-on-surface"
      >
        <UIcon name="i-heroicons-arrow-left" class="h-4 w-4" />
        返回
      </NuxtLink>

      <!-- Not found -->
      <div v-if="!isLoading && !history" class="flex flex-col items-center py-20 text-center">
        <UIcon name="i-heroicons-exclamation-circle" class="mb-3 h-12 w-12 text-outline" />
        <p class="text-on-surface-variant">找不到此服藥紀錄。</p>
      </div>

      <template v-else-if="history">

        <h1 class="mb-5 text-2xl font-bold text-on-surface">編輯服藥紀錄</h1>

        <!-- Read-only medication info card -->
        <div class="mb-6 rounded-2xl bg-surface p-5">

          <!-- Medication name + status badge -->
          <div class="mb-3 flex items-start justify-between gap-3">
            <div>
              <p class="text-xs text-on-surface-variant">藥品名稱</p>
              <p class="mt-0.5 font-bold text-on-surface">
                {{ history.medicationName }}
                <span v-if="history.medicationSubname" class="font-normal">
                  ({{ history.medicationSubname }})
                </span>
              </p>
            </div>
            <span
              class="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold"
              :class="STATUS_BADGE_CLASS[history.status]"
            >{{ STATUS_LABEL[history.status] }}</span>
          </div>

          <!-- Patient + form side by side -->
          <div class="mb-3 grid grid-cols-2 gap-3">
            <div class="flex items-center gap-2">
              <div class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-card">
                <UIcon name="i-heroicons-user" class="h-3.5 w-3.5 text-on-surface-variant" />
              </div>
              <div>
                <p class="text-xs text-on-surface-variant">病患姓名</p>
                <p class="text-sm font-medium text-on-surface">{{ history.patientName }}</p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <div class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-card">
                <UIcon name="i-heroicons-squares-2x2" class="h-3.5 w-3.5 text-on-surface-variant" />
              </div>
              <div>
                <p class="text-xs text-on-surface-variant">劑型</p>
                <p class="text-sm font-medium text-on-surface">{{ history.medicationForm }}</p>
              </div>
            </div>
          </div>

          <!-- Scheduled time -->
          <div class="flex items-center gap-2">
            <div class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-card">
              <UIcon name="i-heroicons-clock" class="h-3.5 w-3.5 text-on-surface-variant" />
            </div>
            <div>
              <p class="text-xs text-on-surface-variant">排定服藥時間</p>
              <p class="text-sm font-medium text-on-surface">
                {{ history.scheduledAt.split('T')[0] }}
                {{ formatTimeFull(history.scheduledAt) }}
              </p>
            </div>
          </div>

        </div>

        <!-- Editable fields -->
        <div class="rounded-2xl bg-surface-card p-5 shadow-card">
          <div class="space-y-5">

            <!-- Actual date + time side by side -->
            <div class="grid grid-cols-2 gap-4">
              <UFormGroup label="實際服藥日期" required :error="formErrors.actualDate">
                <UInput
                  v-model="form.actualDate"
                  type="date"
                  @update:model-value="formErrors.actualDate = undefined"
                />
              </UFormGroup>

              <UFormGroup label="實際服藥時間" required :error="formErrors.actualTime">
                <input
                  type="time"
                  :value="form.actualTime"
                  class="w-full rounded-lg border border-outline-variant bg-white px-3 py-[9px]
                         text-sm text-on-surface transition focus:border-brand focus:outline-none
                         focus:ring-1 focus:ring-brand"
                  @input="(e: Event) => {
                    form.actualTime = (e.target as HTMLInputElement).value
                    formErrors.actualTime = undefined
                  }"
                />
                <p v-if="formErrors.actualTime" class="mt-1 text-xs text-app-error">
                  {{ formErrors.actualTime }}
                </p>
              </UFormGroup>
            </div>

            <!-- Dosage + unit -->
            <UFormGroup label="實際服用劑量" required :error="formErrors.dosage">
              <div class="flex items-stretch gap-2">
                <UInput
                  v-model.number="form.dosage"
                  type="number"
                  min="0"
                  step="0.5"
                  class="flex-1"
                  @update:model-value="formErrors.dosage = undefined"
                />
                <div
                  class="flex items-center rounded-lg border border-outline-variant bg-surface
                         px-4 text-sm text-on-surface-variant"
                >{{ history.dosageUnit }}</div>
              </div>
            </UFormGroup>

            <!-- Notes textarea with character counter -->
            <UFormGroup label="備註事項（可選）">
              <div class="relative">
                <UTextarea
                  :model-value="form.notes"
                  :rows="5"
                  placeholder="例如：隨餐服用、有些微嗜睡..."
                  :ui="{ base: 'resize-none pb-7' }"
                  @update:model-value="(v: string) => { form.notes = v.slice(0, 500) }"
                />
                <span
                  class="pointer-events-none absolute bottom-2 right-3 text-xs text-on-surface-variant"
                >{{ form.notes.length }} / 500</span>
              </div>
            </UFormGroup>

          </div>
        </div>

        <!-- Action buttons -->
        <div class="mt-5 grid grid-cols-2 gap-3">
          <UButton
            variant="outline"
            color="gray"
            size="lg"
            class="justify-center"
            @click="handleCancel"
          >取消</UButton>

          <UButton
            size="lg"
            class="justify-center"
            :loading="isSaving"
            @click="handleSave"
          >儲存</UButton>
        </div>

      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import { STATUS_LABEL, STATUS_BADGE_CLASS, formatTimeFull } from '~/utils/mockHistories'
import type { HistoryRecord, HistoryStatus } from '~/utils/mockHistories'

const route       = useRoute()
const router      = useRouter()
const { request } = useApi()
const toast       = useToast()

const id        = computed(() => String(route.params.id ?? ''))
const backRoute = computed(() => ROUTE.history.detail(id.value))

useHead({
  title: computed(() =>
    history.value ? `編輯 ${history.value.medicationName} — Medi Check` : '編輯服藥紀錄 — Medi Check'
  ),
})

// ── API types ─────────────────────────────────────────────────────────────────
interface ApiPatientSnapshot    { id: string; name: string }
interface ApiMedicationSnapshot { id: string | null; name: string; dosage_form: string | null }
interface ApiScheduleSnapshot   { id: string | null; scheduled_at: string; amount: number; dose_unit: string | null }

interface HistoryDetailResponse {
  id: string
  intake_at: string | null
  status: 'pending' | 'taken' | 'missed'
  taken_amount: number | null
  patient_snapshot: ApiPatientSnapshot
  medication_snapshot: ApiMedicationSnapshot
  schedule_snapshot: ApiScheduleSnapshot
  note?: string | null
  feeling?: number | null
}

// ── State ─────────────────────────────────────────────────────────────────────
const isLoading = ref(false)
const isSaving  = ref(false)
const history   = ref<HistoryRecord | null>(null)

function mapApiHistory(r: HistoryDetailResponse): HistoryRecord {
  const status: HistoryStatus = r.status === 'missed' ? 'overdue' : r.status
  return {
    id:                r.id,
    patientId:         r.patient_snapshot.id,
    patientName:       r.patient_snapshot.name,
    medicationId:      r.medication_snapshot.id ?? '',
    medicationName:    r.medication_snapshot.name,
    medicationSubname: '',
    medicationForm:    r.medication_snapshot.dosage_form ?? '',
    scheduledAt:       r.schedule_snapshot.scheduled_at,
    takenAt:           r.intake_at ?? null,
    dosage:            r.taken_amount ?? r.schedule_snapshot.amount,
    dosageUnit:        r.schedule_snapshot.dose_unit ?? '',
    status,
    notes:             r.note ?? undefined,
  }
}

// ── Form state ────────────────────────────────────────────────────────────────
const form = reactive({
  actualDate: '',
  actualTime: '',
  dosage:     0,
  notes:      '',
})

onMounted(async () => {
  isLoading.value = true
  try {
    const res = await request<HistoryDetailResponse>(`/histories/${id.value}`)
    if (res.success && res.data) {
      const h = mapApiHistory(res.data)
      history.value      = h
      form.actualDate    = h.takenAt?.split('T')[0] ?? h.scheduledAt.split('T')[0]
      form.actualTime    = h.takenAt?.split('T')[1]?.slice(0, 5)
                         ?? h.scheduledAt.split('T')[1]?.slice(0, 5)
                         ?? '08:00'
      form.dosage        = h.dosage
      form.notes         = h.notes ?? ''
    }
  } catch { /* history stays null → not found */ }
  finally { isLoading.value = false }
})

// ── Validation ────────────────────────────────────────────────────────────────
interface FormErrors {
  actualDate?: string
  actualTime?: string
  dosage?: string
}
const formErrors = reactive<FormErrors>({})

const validate = (): boolean => {
  let ok = true
  if (!form.actualDate)               { formErrors.actualDate = '請選擇實際服藥日期'; ok = false }
  if (!form.actualTime)               { formErrors.actualTime = '請輸入實際服藥時間'; ok = false }
  if (!form.dosage || form.dosage <= 0) { formErrors.dosage    = '請輸入正確的劑量';   ok = false }
  return ok
}

// ── Handlers ──────────────────────────────────────────────────────────────────
const handleSave = async () => {
  Object.assign(formErrors, { actualDate: undefined, actualTime: undefined, dosage: undefined })
  if (!validate()) return

  isSaving.value = true
  try {
    const body = {
      intake_at:    `${form.actualDate}T${form.actualTime}:00`,
      taken_amount: Number(form.dosage),
      note:         form.notes.trim() || null,
      feeling:      null,
    }
    const res = await request(`/histories/${id.value}`, { method: 'PATCH', body })
    if (!res.success) {
      toast.add({ title: '儲存失敗', description: res.error?.message, color: 'red' })
      return
    }
    toast.add({ title: '已儲存', color: 'green' })
    await router.push(ROUTE.history.detail(id.value))
  } catch (err) {
    toast.add({ title: '儲存失敗', description: extractApiError(err), color: 'red' })
  } finally {
    isSaving.value = false
  }
}

const handleCancel = () => router.push(ROUTE.history.detail(id.value))
</script>
