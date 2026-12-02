<template>
  <!--
    Pemilih aplikasi bank yang mengirim notifikasi untuk rekening ini.

    Kenapa per aplikasi, bukan per bank: satu bank bisa punya beberapa aplikasi.
    BCA mobile (`com.bca`) dan Blu by BCA Digital (`com.bcadigital.blu`) adalah
    rekening yang berbeda, jadi pemetaannya harus bisa dipisah.
  -->
  <div class="source-picker">
    <div class="picker-head">
      <p class="picker-label">Aplikasi pengirim notifikasi</p>
      <span v-if="isLoading" class="picker-meta">memuat</span>
      <span v-else-if="!canDetectInstalled" class="picker-meta">tidak bisa dideteksi di web</span>
    </div>

    <p class="picker-hint">
      Pilih aplikasi yang mengirim notifikasi untuk rekening ini. Notifikasi dari
      aplikasi terpilih akan otomatis masuk ke akun ini.
    </p>

    <ul class="picker-list">
      <li v-for="opt in options" :key="opt.packageName">
        <button
          type="button"
          class="source-row press"
          :class="{ 'is-selected': selected.includes(opt.packageName), 'is-conflict': opt.conflict }"
          :disabled="opt.conflict || disabled"
          :aria-pressed="selected.includes(opt.packageName)"
          @click="toggle(opt.packageName)">
          <span class="source-check" :class="{ 'is-on': selected.includes(opt.packageName) }">
            <UIcon
              v-if="selected.includes(opt.packageName)"
              name="i-heroicons-check"
              class="text-[12px]" />
          </span>

          <span class="source-body">
            <span class="source-name">{{ opt.label }}</span>
            <span class="source-pkg figure">{{ opt.packageName }}</span>
          </span>

          <!--
            Keadaan dibaca sebagai kata, bukan hanya warna: terpasang, sudah
            menunjuk akun lain, atau sudah menunjuk akun ini.
          -->
          <span v-if="opt.conflict" class="source-tag is-warn">
            ke {{ opt.mappedTo }}
          </span>
          <span v-else-if="opt.installed" class="source-tag is-live">
            terpasang
          </span>
          <span v-else class="source-tag">tidak terpasang</span>
        </button>
      </li>
    </ul>

    <p v-if="conflictCount > 0" class="picker-warn">
      {{ conflictCount }} aplikasi sudah menunjuk akun lain. Lepaskan dulu
      pemetaannya di Pengaturan bila ingin dipindahkan.
    </p>
  </div>
</template>

<script setup lang="ts">
import type { ISourceOption } from '~/composables/useNotificationSources'

const props = withDefaults(
  defineProps<{
    options: ISourceOption[]
    /** Package yang sedang dipilih. */
    modelValue: string[]
    isLoading?: boolean
    canDetectInstalled?: boolean
    disabled?: boolean
  }>(),
  { isLoading: false, canDetectInstalled: false, disabled: false },
)

const emit = defineEmits<{ 'update:modelValue': [string[]] }>()

const selected = computed(() => props.modelValue)

const conflictCount = computed(() => props.options.filter((o) => o.conflict).length)

/**
 * Satu aplikasi satu toggle. Yang konflik tidak bisa ditekan — memindahkannya
 * diam-diam akan membajak akun yang sudah benar, dan server juga menolaknya.
 */
const toggle = (packageName: string) => {
  if (props.disabled) return

  const current = props.modelValue
  emit(
    'update:modelValue',
    current.includes(packageName)
      ? current.filter((p) => p !== packageName)
      : [...current, packageName],
  )
}
</script>

<style scoped lang="scss">
.source-picker {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.picker-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.picker-label {
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  color: var(--ink-2);
}

.picker-meta {
  font-size: 11px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

.picker-hint {
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  color: var(--ink-3);
}

.picker-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.source-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  text-align: start;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: var(--surface);
}

.source-row.is-selected {
  border-color: var(--accent);
}

.source-row.is-conflict {
  opacity: 0.55;
}

.source-check {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  border-radius: 4px;
  border: 1px solid var(--line-strong);
  color: var(--accent-ink);
}

.source-check.is-on {
  background: var(--accent-fill);
  border-color: var(--accent-fill);
}

.source-body {
  display: flex;
  flex-direction: column;
  gap: 0;
  min-width: 0;
  flex: 1;
}

.source-name {
  font-size: 13px;
  font-weight: 500;
  line-height: 18px;
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.source-pkg {
  font-size: 11px;
  font-weight: 400;
  line-height: 14px;
  color: var(--ink-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.source-tag {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

.source-tag.is-live {
  color: var(--pos);
}

.source-tag.is-warn {
  color: var(--accent);
}

.picker-warn {
  font-size: 11px;
  line-height: 16px;
  color: var(--accent);
}
</style>
