<template>
  <!--
    Satu tombol untuk aksi di kepala halaman.

    Sebelumnya setiap halaman menyusun tombolnya sendiri: "Filter" dan "Muat
    ulang" di Transaksi, "Akun aktif" dan "Tambah" di Akun, masing-masing dengan
    padding, radius dan warna berbeda. Hasilnya dua halaman terlihat seperti dua
    aplikasi. Komponen ini satu-satunya bentuk untuk aksi kepala halaman.

    Dua varian saja:
      quiet   — aksi sekunder, permukaan tenang
      primary — satu aksi utama per layar
    `dot` menandai keadaan (mis. ada filter aktif) tanpa menambah warna baru.
  -->
  <button
    type="button"
    class="page-action press"
    :class="[`is-${variant}`]"
    :disabled="disabled"
    :aria-pressed="pressed"
    @click="emit('click')">
    <UIcon v-if="icon" :name="icon" class="action-icon text-[16px]" />
    <span class="action-label">{{ label }}</span>
    <span v-if="dot" class="action-dot" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string
    icon?: string
    variant?: 'quiet' | 'primary'
    disabled?: boolean
    /** Titik penanda keadaan, mis. filter sedang aktif. */
    dot?: boolean
    pressed?: boolean
  }>(),
  {
    icon: undefined,
    variant: 'quiet',
    disabled: false,
    dot: false,
    pressed: undefined,
  },
)

const emit = defineEmits<{ click: [] }>()
</script>

<style scoped>
.page-action {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid transparent;
  white-space: nowrap;
  transition:
    background-color 140ms cubic-bezier(0.22, 1, 0.36, 1),
    border-color 140ms cubic-bezier(0.22, 1, 0.36, 1),
    color 140ms cubic-bezier(0.22, 1, 0.36, 1);
}

.page-action:disabled {
  opacity: 0.45;
}

.action-label {
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
}

.action-icon {
  flex-shrink: 0;
}

.is-quiet {
  background: var(--raised);
  color: var(--ink-2);
}

.is-quiet:hover:not(:disabled) {
  border-color: var(--line-strong);
}

.is-primary {
  background: var(--accent-fill);
  color: var(--accent-ink);
  font-weight: 600;
}

/* Penanda keadaan memakai aksen yang sama dengan badge akun aktif, jadi
   seluruh aplikasi punya satu bahasa untuk "ada sesuatu di sini". */
.action-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--accent);
  flex-shrink: 0;
}

.is-primary .action-dot {
  background: var(--accent-ink);
}
</style>
