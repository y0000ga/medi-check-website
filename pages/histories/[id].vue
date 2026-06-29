<template>
  <div class="px-4 pb-10 pt-6 md:px-6 lg:px-8">
    <div class="mx-auto max-w-2xl">

      <!-- Back link -->
      <NuxtLink
        :to="ROUTE.history.list()"
        class="mb-6 flex items-center gap-1.5 text-sm text-on-surface-variant
               transition-colors hover:text-on-surface"
      >
        <UIcon name="i-heroicons-arrow-left" class="h-4 w-4" />
        返回服藥紀錄
      </NuxtLink>

      <!-- Not found -->
      <div v-if="!isLoading && !history" class="flex flex-col items-center py-20 text-center">
        <UIcon name="i-heroicons-exclamation-circle" class="mb-3 h-12 w-12 text-outline" />
        <p class="text-on-surface-variant">找不到此服藥紀錄。</p>
        <NuxtLink :to="ROUTE.history.list()" class="mt-4 text-sm font-medium text-brand underline">
          返回列表
        </NuxtLink>
      </div>

      <template v-else-if="history">

        <!-- Page header row -->
        <div class="mb-5 flex items-start justify-between gap-4">
          <div>
            <p class="mb-0.5 text-sm font-semibold uppercase tracking-widest text-brand">服藥紀錄</p>
            <h1 class="text-2xl font-bold text-on-surface">{{ history.medicationName }}</h1>
          </div>
          <UButton
            icon="i-heroicons-pencil-square"
            variant="outline"
            color="gray"
            @click="goToEdit"
          >編輯</UButton>
        </div>

        <!-- Medication info card -->
        <div class="mb-4 rounded-2xl bg-surface-card p-5 shadow-card">
          <p class="mb-3 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            藥品資訊
          </p>
          <dl class="space-y-4">

            <div class="flex items-start gap-3">
              <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-variant">
                <UIcon name="i-heroicons-beaker" class="h-4 w-4 text-on-surface-variant" />
              </div>
              <div>
                <dt class="text-xs text-on-surface-variant">藥品名稱</dt>
                <dd class="font-medium text-on-surface">
                  {{ history.medicationName }}
                  <span
                    v-if="history.medicationSubname"
                    class="ml-1 text-sm font-normal text-on-surface-variant"
                  >({{ history.medicationSubname }})</span>
                </dd>
              </div>
            </div>

            <div class="flex items-start gap-3">
              <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-variant">
                <UIcon name="i-heroicons-user" class="h-4 w-4 text-on-surface-variant" />
              </div>
              <div>
                <dt class="text-xs text-on-surface-variant">所屬照護對象</dt>
                <dd class="font-medium text-on-surface">{{ history.patientName }}</dd>
              </div>
            </div>

            <div class="flex items-start gap-3">
              <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-variant">
                <UIcon name="i-heroicons-squares-2x2" class="h-4 w-4 text-on-surface-variant" />
              </div>
              <div>
                <dt class="text-xs text-on-surface-variant">劑型</dt>
                <dd class="font-medium text-on-surface">{{ history.medicationForm }}</dd>
              </div>
            </div>

          </dl>
        </div>

        <!-- Record details card -->
        <div class="rounded-2xl bg-surface-card p-5 shadow-card">
          <p class="mb-3 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
            紀錄詳情
          </p>
          <dl class="space-y-4">

            <div class="flex items-start gap-3">
              <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-variant">
                <UIcon name="i-heroicons-calendar" class="h-4 w-4 text-on-surface-variant" />
              </div>
              <div>
                <dt class="text-xs text-on-surface-variant">預定服藥時間</dt>
                <dd class="font-medium text-on-surface">
                  {{ history.scheduledAt.split('T')[0] }}
                  {{ formatTimeFull(history.scheduledAt) }}
                </dd>
              </div>
            </div>

            <div class="flex items-start gap-3">
              <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-variant">
                <UIcon name="i-heroicons-clock" class="h-4 w-4 text-on-surface-variant" />
              </div>
              <div>
                <dt class="text-xs text-on-surface-variant">實際服藥時間</dt>
                <dd class="font-medium text-on-surface">
                  <template v-if="history.takenAt">
                    {{ history.takenAt.split('T')[0] }}
                    {{ formatTimeFull(history.takenAt) }}
                  </template>
                  <span v-else class="text-on-surface-variant">—</span>
                </dd>
              </div>
            </div>

            <div class="flex items-start gap-3">
              <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-variant">
                <UIcon name="i-heroicons-hashtag" class="h-4 w-4 text-on-surface-variant" />
              </div>
              <div>
                <dt class="text-xs text-on-surface-variant">實際劑量</dt>
                <dd class="font-medium text-on-surface">
                  {{ history.dosage }} {{ history.dosageUnit }}
                </dd>
              </div>
            </div>

            <div class="flex items-start gap-3">
              <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-variant">
                <UIcon name="i-heroicons-check-circle" class="h-4 w-4 text-on-surface-variant" />
              </div>
              <div>
                <dt class="mb-1 text-xs text-on-surface-variant">服藥狀態</dt>
                <dd>
                  <span
                    class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    :class="STATUS_BADGE_CLASS[history.status]"
                  >{{ STATUS_LABEL[history.status] }}</span>
                </dd>
              </div>
            </div>

            <div v-if="history.notes" class="flex items-start gap-3">
              <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-variant">
                <UIcon name="i-heroicons-document-text" class="h-4 w-4 text-on-surface-variant" />
              </div>
              <div>
                <dt class="text-xs text-on-surface-variant">備註</dt>
                <dd class="text-sm leading-relaxed text-on-surface">{{ history.notes }}</dd>
              </div>
            </div>

          </dl>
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

const id = computed(() => String(route.params.id ?? ''))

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

const isLoading = ref(false)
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

onMounted(async () => {
  isLoading.value = true
  try {
    const res = await request<HistoryDetailResponse>(`/histories/${id.value}`)
    if (res.success && res.data) history.value = mapApiHistory(res.data)
  } catch { /* history stays null → not found */ }
  finally { isLoading.value = false }
})

useHead({
  title: computed(() =>
    history.value ? `${history.value.medicationName} — 服藥紀錄 — Medi Check` : '服藥紀錄 — Medi Check'
  ),
})

const goToEdit = () => router.push(ROUTE.history.edit(id.value))
</script>
