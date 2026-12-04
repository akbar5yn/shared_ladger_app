<template>
  <!-- Judul halaman seragam. Memakai token yang sama dengan Beranda, supaya
       satu aplikasi tidak punya dua palet: latar layout sudah memakai ramp
       kertas, jadi header ini harus ikut, bukan tetap slate. -->
  <header class="page-header">
    <!-- Eyebrow opsional. Sebelumnya wajib, sehingga halaman mengisinya dengan
         kata yang tidak menambah apa pun ("Lokasi"). -->
    <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>

    <div class="title-row">
      <div class="title-col">
        <h1 class="title">{{ title }}</h1>
        <p v-if="subtitle" class="subtitle">{{ subtitle }}</p>
      </div>

      <div class="action">
        <slot name="action" />
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
defineProps<{
  eyebrow?: string
  title: string
  subtitle?: string
}>()
</script>

<style scoped>
.page-header {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0 16px;
}

.eyebrow {
  font-size: 12px;
  font-weight: 400;
  line-height: 16px;
  color: var(--ink-3);
}

/* Teks kiri yang menyusut, aksi yang tidak. Tanpa ini judul panjang menekan
   tombol sampai labelnya pecah jadi dua baris. */
.title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.title-col {
  min-width: 0;
  flex: 1;
}

/* Hierarki dari ukuran dan warna, bukan dari tebal. */
.title {
  font-size: 28px;
  font-weight: 500;
  line-height: 1.15;
  color: var(--ink);
  overflow-wrap: break-word;
}

.subtitle {
  margin-top: 2px;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  color: var(--ink-2);
  overflow-wrap: break-word;
}

.action {
  flex-shrink: 0;
}
</style>
