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

    <!-- Not found -->
    <div v-if="!isLoading && !schedule" class="flex flex-col items-center py-16 text-center">
      <UIcon name="i-heroicons-calendar-x-mark" class="mb-4 h-16 w-16 text-outline" />
      <p class="text-lg font-semibold text-on-surface">找不到此排程</p>
      <UButton class="mt-4" variant="outline" :to="ROUTE.schedule.list()">返回列表</UButton>
    </div>

    <template v-else-if="schedule">
      <!-- Header -->
      <div class="mb-5 flex items-start justify-between gap-4">
        <div class="flex items-center gap-4">
          <div
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
            :class="getFormMeta(schedule.medicationForm).bgClass"
          >
            <UIcon
              :name="getFormMeta(schedule.medicationForm).icon"
              class="h-6 w-6"
              :class="getFormMeta(schedule.medicationForm).textClass"
            />
          </div>
          <div>
            <h1 class="text-xl font-bold text-on-surface">{{ schedule.medicationName }}</h1>
            <p class="text-sm text-on-surface-variant">
              {{ [schedule.medicationSubname, schedule.medicationForm].filter(Boolean).join(' · ') }}
            </p>
          </div>
        </div>
        <UButton variant="outline" size="sm" :to="ROUTE.schedule.edit(schedule.id)">
          <template #leading><UIcon name="i-heroicons-pencil-square" class="h-4 w-4" /></template>
          編輯
        </UButton>
      </div>

      <!-- Detail cards -->
      <div class="space-y-4">

        <!-- Basic info -->
        <div class="rounded-2xl bg-surface-card p-5 shadow-card">
          <h2 class="mb-4 text-sm font-semibold uppercase tracking-wide text-on-surface-variant">基本資訊</h2>
          <dl class="space-y-3">
            <div class="flex gap-4">
              <dt class="w-28 shrink-0 text-sm text-on-surface-variant">照護對象</dt>
              <dd class="flex-1 text-sm font-medium text-on-surface">{{ schedule.patientName }}</dd>
            </div>
            <div class="flex gap-4">
              <dt class="w-28 shrink-0 text-sm text-on-surface-variant">藥品名稱</dt>
              <dd class="flex-1 text-sm font-medium text-on-surface">
                {{ schedule.medicationName }}{{ schedule.medicationSubname ? `（${schedule.medicationSubname}）` : '' }}
              </dd>
            </div>
            <div class="flex gap-4">
              <dt class="w-28 shrink-0 text-sm text-on-surface-variant">開始日期</dt>
              <dd class="flex-1 text-sm font-medium text-on-surface">{{ schedule.startDate }}</dd>
            </div>
          </dl>
        </div>

        <!-- Time slots + dosage -->
        <div class="rounded-2xl bg-surface-card p-5 shadow-card">
          <h2 class="mb-4 text-sm font-semibold uppercase tracking-wide text-on-surface-variant">服藥設定</h2>
          <dl class="space-y-3">
            <div class="flex gap-4">
              <dt class="w-28 shrink-0 text-sm text-on-surface-variant">服藥時間</dt>
              <dd class="flex-1">
                <div class="flex flex-wrap gap-2">
                  <span
                    v-for="t in schedule.timeSlots"
                    :key="t"
                    class="rounded-full bg-brand-container px-3 py-1 text-sm font-semibold text-brand"
                  >{{ formatTime(t) }}</span>
                </div>
              </dd>
            </div>
            <div class="flex gap-4">
              <dt class="w-28 shrink-0 text-sm text-on-surface-variant">劑量</dt>
              <dd class="flex-1 text-sm font-medium text-on-surface">{{ schedule.dosage }} {{ schedule.dosageUnit }}</dd>
            </div>
          </dl>
        </div>

        <!-- Schedule rules -->
        <div class="rounded-2xl bg-surface-card p-5 shadow-card">
          <h2 class="mb-4 text-sm font-semibold uppercase tracking-wide text-on-surface-variant">排程規則</h2>
          <dl class="space-y-3">
            <div class="flex gap-4">
              <dt class="w-28 shrink-0 text-sm text-on-surface-variant">排程類型</dt>
              <dd class="flex-1 text-sm font-medium text-on-surface">{{ schedule.scheduleType === 'once' ? '單次' : '重複' }}</dd>
            </div>
            <template v-if="schedule.scheduleType === 'repeat'">
              <div class="flex gap-4">
                <dt class="w-28 shrink-0 text-sm text-on-surface-variant">頻率</dt>
                <dd class="flex-1 text-sm font-medium text-on-surface">{{ formatRepeatRule(schedule) }}</dd>
              </div>
              <div v-if="schedule.repeatFrequency === 'weekly' && schedule.repeatDays?.length" class="flex gap-4">
                <dt class="w-28 shrink-0 text-sm text-on-surface-variant">指定星期</dt>
                <dd class="flex-1">
                  <div class="flex flex-wrap gap-1.5">
                    <span
                      v-for="day in sortedRepeatDays"
                      :key="day.value"
                      class="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white"
                    >{{ day.label }}</span>
                  </div>
                </dd>
              </div>
              <div class="flex gap-4">
                <dt class="w-28 shrink-0 text-sm text-on-surface-variant">結束條件</dt>
                <dd class="flex-1 text-sm font-medium text-on-surface">{{ formatEndCondition(schedule) }}</dd>
              </div>
            </template>
          </dl>
        </div>

      </div>
    </template>

  </div>
</template>

<script setup lang="ts">
import { ROUTE } from '~/constants/route'
import {
  WEEK_DAYS, getFormMeta, formatTime, formatRepeatRule, formatEndCondition, INT_TO_WEEKDAY,
} from '~/utils/mockSchedules'
import type { Schedule, WeekDay } from '~/utils/mockSchedules'

const route       = useRoute()
const id          = computed(() => String(route.params.id ?? ''))
const { request } = useApi()

interface ScheduleDetailResponse {
  id: string; patient_id: string; patient_name: string
  medication_id: string; medication_name: string; medication_dosage_form: string
  timezone: string; start_date: string; time_slots: string[]
  amount: number; dose_unit: string | null
  frequency_unit: string | null; interval: number | null
  weekdays: number[] | null; end_type: string | null
  until_date: string | null; occurrence_count: number | null
}

const isLoading = ref(false)
const schedule  = ref<Schedule | null>(null)

function mapApiSchedule(r: ScheduleDetailResponse): Schedule {
  const isRepeat = r.frequency_unit !== null
  if (!isRepeat) {
    return {
      id: r.id, patientId: r.patient_id, patientName: r.patient_name,
      medicationId: r.medication_id, medicationName: r.medication_name,
      medicationSubname: '', medicationForm: r.medication_dosage_form,
      startDate: r.start_date, timeSlots: r.time_slots,
      dosage: r.amount, dosageUnit: r.dose_unit ?? '',
      scheduleType: 'once',
    }
  }
  const endCondition: 'never' | 'date' | 'count' =
    !r.end_type || r.end_type === 'never' ? 'never' :
    r.end_type === 'until' ? 'date' : 'count'
  return {
    id: r.id, patientId: r.patient_id, patientName: r.patient_name,
    medicationId: r.medication_id, medicationName: r.medication_name,
    medicationSubname: '', medicationForm: r.medication_dosage_form,
    startDate: r.start_date, timeSlots: r.time_slots,
    dosage: r.amount, dosageUnit: r.dose_unit ?? '',
    scheduleType: 'repeat',
    repeatFrequency: r.frequency_unit === 'week' ? 'weekly' : 'daily',
    repeatInterval: r.interval ?? 1,
    repeatDays: (r.weekdays ?? []).map(n => INT_TO_WEEKDAY[n]).filter(Boolean) as WeekDay[],
    endCondition,
    endDate: endCondition === 'date' ? (r.until_date ?? '') : undefined,
    endCount: endCondition === 'count' ? (r.occurrence_count ?? 0) : undefined,
  }
}

onMounted(async () => {
  isLoading.value = true
  try {
    const res = await request<ScheduleDetailResponse>(`/schedules/${id.value}`)
    if (res.success && res.data) schedule.value = mapApiSchedule(res.data)
  } catch { /* schedule stays null → not found */ }
  finally { isLoading.value = false }
})

useHead({ title: computed(() => schedule.value ? `${schedule.value.medicationName} 排程 — Medi Check` : '排程詳細 — Medi Check') })

const sortedRepeatDays = computed(() =>
  WEEK_DAYS.filter(w => schedule.value?.repeatDays?.includes(w.value))
)
</script>
