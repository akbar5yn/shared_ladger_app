<template>
  <!--
    Tombol lonceng: status penangkapan notifikasi untuk SATU akun.

    Menyala  = ada setidaknya satu aplikasi yang notifikasinya diteruskan ke
               akun ini.
    Dicoret  = belum ada.

    Dulu pengaturan ini ada di halaman Pengaturan sebagai daftar global. Itu
    memisahkan "aplikasi mana" dari "akun mana", padahal keduanya satu
    keputusan. Sekarang tempatnya di kartu akun, tepat di samping aksi lain.
  -->
  <button
    type="button"
    class="bell"
    :class="linked.length ? 'is-on' : 'is-off'"
    :aria-label="ariaLabel"
    :aria-pressed="linked.length > 0"
    @click.stop="open = true">
    <UIcon :name="linked.length ? 'i-heroicons-bell' : 'i-heroicons-bell-slash'" />
  </button>

  <UModal
    v-model:open="open"
    :ui="{
      overlay: 'z-[440]',
      content:
        'w-[92vw] sm:max-w-md mx-auto rounded-[28px] overflow-hidden max-h-[85dvh] flex flex-col z-[445]',
    }">
    <template #content>
      <UCard
        :ui="{
          root: `border-none shadow-2xl flex flex-col min-h-0 ${ui.isDark ? 'bg-slate-900' : 'bg-white'}`,
          header: `px-6 py-5 border-b shrink-0 ${ui.isDark ? 'bg-slate-800/40 border-slate-800' : 'bg-gray-50 border-gray-100'}`,
          body: 'p-5 overflow-y-auto min-h-0 flex flex-col gap-3',
          footer: `px-6 py-4 border-none shrink-0 ${ui.isDark ? 'bg-slate-800/40' : 'bg-gray-50'}`,
        }">
        <template #header>
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="text-[11px] font-bold uppercase tracking-wide text-amber-500">
                Notifikasi
              </p>
              <h3 class="font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                {{ accountName }}
              </h3>
              <p class="text-xs text-gray-400">
                Aplikasi yang notifikasinya diteruskan ke rekening ini
              </p>
            </div>
            <button
              type="button"
              class="rounded-full bg-gray-200/50 dark:bg-slate-800 w-8 h-8 flex items-center justify-center shrink-0"
              aria-label="Tutup"
              @click="open = false">
              <UIcon name="i-heroicons-x-mark" class="text-slate-500" />
            </button>
          </div>
        </template>

        <p v-if="loading" class="text-[11px]" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
          Memuat aplikasi…
        </p>

        <template v-else>
          <p
            v-if="!options.length"
            class="text-[11px] leading-relaxed"
            :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
            Tidak ada aplikasi yang bisa dipakai. Tautkan dulu dari modal
            Tambah Akun, atau pastikan aplikasi banknya terpasang.
          </p>

          <ul v-else class="flex flex-col gap-1.5">
            <li
              v-for="option in options"
              :key="option.packageName"
              class="rounded-xl px-3 py-2.5 flex items-center justify-between gap-3 border"
              :class="option.on
                ? (ui.isDark ? 'bg-amber-500/10 border-amber-500/30' : 'bg-amber-50 border-amber-200')
                : (ui.isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-white border-slate-200')">
              <div class="min-w-0">
                <p class="text-sm font-bold truncate" :class="ui.isDark ? 'text-white' : 'text-slate-900'">
                  {{ option.label }}
                </p>
                <p class="text-[11px] truncate" :class="ui.isDark ? 'text-slate-500' : 'text-gray-400'">
                  {{ option.hint }}
                </p>
              </div>

              <!--
                Tombol ini MENGGANTIKAN status, bukan menambahkannya: satu
                aplikasi hanya boleh menunjuk satu akun, jadi tidak ada keadaan
                "aktif di dua tempat".
              -->
              <button
                type="button"
                class="px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 active:scale-95 transition disabled:opacity-40"
                :class="option.on
                  ? (ui.isDark ? 'bg-slate-800 text-rose-400' : 'bg-white text-rose-600')
                  : (ui.isDark ? 'bg-slate-800 text-amber-400' : 'bg-white text-amber-600')"
                :disabled="saving !== null || !!option.conflictWith"
                @click="toggle(option)">
                {{ option.conflictWith ? `Dipakai ${option.conflictWith}` : option.on ? 'Matikan' : 'Nyalakan' }}
              </button>
            </li>
          </ul>

          <p
class="text-[11px] leading-relaxed rounded-xl p-3"
            :class="ui.isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-50 text-slate-600'">
            Notifikasi hanya dibaca untuk mendeteksi nominal, merchant, dan arah
            transaksi. Kode OTP dan PIN tidak disimpan.
          </p>
        </template>

        <template #footer>
          <div class="flex items-center justify-end">
            <UButton
              color="neutral"
              variant="ghost"
              label="Tutup"
              :class="ui.isDark ? 'text-slate-400' : 'text-slate-600'"
              @click="open = false" />
          </div>
        </template>
      </UCard>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { useUIStore } from '~/stores/ui'
import { useNotificationSources } from '~/composables/useNotificationSources'
import { useNotifier } from '~/composables/useNotifier'
import {
  labelForSource,
  sourceBank,
  ALLOWED_SOURCES,
} from '../../../constant/package.helper'

const props = defineProps<{
  accountId: string
  accountName: string
}>()

const emit = defineEmits<{ changed: [] }>()

const ui = useUIStore()
const { notifyError } = useNotifier()
const { mappings, installed, refresh, link, unlink } = useNotificationSources()

const open = ref(false)
const loading = ref(false)
const saving = ref<string | null>(null)

/**
 * Aplikasi yang bisa dipilih untuk akun ini.
 *
 * Gabungan aplikasi terpasang dan pemetaan yang sudah ada.
 *
 * Identitas sebuah sumber adalah PACKAGE-nya. Server tidak lagi menerjemahkan
 * package ke nama bank — penerjemahan itu dulu membuat satu aplikasi punya dua
 * identitas (`org.telegram.messenger` dari perangkat vs `telegram` di
 * pemetaan), lalu tampil sebagai dua baris.
 *
 * Kekecualian yang tetap harus ditangani: baris LAMA di server bisa tersimpan
 * sebagai nama bank. Saat dibaca, nama itu diterjemahkan ke package-nya
 * sehingga hanya muncul satu baris. Data lama tidak hilang, dan tidak ada
 * penerjemahan saat MENULIS.
 */
const options = computed(() => {
  const here = new Set(
    mappings.value
      .filter((m) => m.accountId === props.accountId)
      .map((m) => m.sourcePkg),
  )

  const ownerOf = new Map(
    mappings.value.map((m) => [m.sourcePkg, m.account?.name ?? 'akun lain']),
  )

  /**
   * Package yang mewakili sebuah kunci pemetaan.
   *
   * Kunci baru = package. Kunci lama bisa nama bank (`telegram`), dan itu
   * diterjemahkan di sini — hanya untuk tampilan, bukan untuk penulisan.
   */
  const packagesOf = (key: string): string[] => {
    const value = key.toLowerCase()

    // Sudah berupa package.
    if (value.includes('.')) return [value]

    // Nama bank lama: pakai package yang dikenal untuk bank itu.
    const known = ALLOWED_SOURCES.filter(
      (s) => s.bank.toLowerCase() === value,
    ).map((s) => s.pkg)

    return known.length ? known : [value]
  }

  const grouped = new Map<
    string,
    {
      packageName: string
      label: string
      on: boolean
      hint: string
      conflictWith: string | null
    }
  >()

  /** Pakai package asli; nomor "nyala" dicocokkan lewat package juga. */
  const isOn = (pkg: string) =>
    here.has(pkg) ||
    // Baris lama yang tersimpan sebagai nama bank untuk package ini.
    (sourceBank(pkg) !== null && here.has(sourceBank(pkg) as string))

  const add = (pkg: string, label: string, installedHere: boolean) => {
    if (!pkg) return

    const key = pkg.toLowerCase()
    const existing = grouped.get(key)
    const on = isOn(key)
    const owner =
      ownerOf.get(key) ??
      (sourceBank(key) ? ownerOf.get(sourceBank(key) as string) ?? null : null)

    // Kalau sudah ada, cuma lengkapi: label perangkat lebih dipercaya, dan
    // status "nyala" menang.
    if (existing) {
      if (installedHere && existing.label === key) existing.label = label
      if (on) existing.on = true
      existing.conflictWith = existing.on ? null : owner
      return
    }

    grouped.set(key, {
      packageName: key,
      label,
      on,
      hint: on
        ? 'Notifikasi diteruskan ke rekening ini'
        : installedHere
          ? 'Terpasang di perangkat ini'
          : 'Aplikasi yang didukung',
      // Aplikasi yang menunjuk akun LAIN tidak bisa dipakai di sini sampai
      // dilepas di sana — memindahkannya diam-diam akan membajak akun itu.
      conflictWith: on ? null : owner,
    })
  }

  // Perangkat dulu: labelnya paling mungkin dikenali pengguna.
  for (const app of installed.value) add(app.packageName, app.label, true)

  // Pemetaan: kunci lama (nama bank) dipecah ke package-nya agar bertemu
  // baris yang sama dengan yang dilaporkan perangkat.
  for (const m of mappings.value) {
    for (const pkg of packagesOf(m.sourcePkg)) {
      add(pkg, labelForSource(pkg), false)
    }
  }

  return [...grouped.values()]
})

const linked = computed(() =>
  mappings.value.filter((m) => m.accountId === props.accountId),
)

const ariaLabel = computed(() =>
  linked.value.length
    ? `Notifikasi aktif untuk ${props.accountName} (${linked.value.length} aplikasi)`
    : `Notifikasi mati untuk ${props.accountName}`,
)

const toggle = async (option: {
  packageName: string
  on: boolean
  conflictWith: string | null
}) => {
  if (option.conflictWith) return

  saving.value = option.packageName
  try {
    if (option.on) {
      // Lepas package-nya DAN kunci nama bank lamanya. Tanpa yang kedua,
      // baris lama tetap menunjuk akun dan notifikasi terus diteruskan walau
      // tombolnya sudah dimatikan.
      const legacy = sourceBank(option.packageName)
      const keys = legacy
        ? [option.packageName, legacy]
        : [option.packageName]

      for (const key of keys) {
        // Hanya lepas yang memang tersambung; `unlink` untuk kunci yang tidak
        // ada tidak berbahaya, tetapi memanggilnya sia-sia.
        if (mappings.value.some((m) => m.sourcePkg === key)) await unlink(key)
      }
    } else {
      await link(option.packageName, props.accountId)
    }

    await refresh()
    emit('changed')
  } catch {
    notifyError('Gagal mengubah sambungan notifikasi', 'error')
  } finally {
    saving.value = null
  }
}

/**
 * Muat pemetaan saat modal dibuka.
 *
 * Tanpa ini, halaman Akun menampilkan lonceng dari state kosong pada
 * kunjungan pertama — terlihat mati padahal sudah aktif.
 */
watch(open, async (isOpen) => {
  if (!isOpen) return

  loading.value = true
  try {
    await refresh()
  } catch {
    notifyError('Gagal memuat daftar aplikasi', 'error')
  } finally {
    loading.value = false
  }
})

defineExpose({
  async load() {
    try {
      await refresh()
    } catch {
      // Diamkan: lonceng akan tampil mati sampai pemuatan berikutnya berhasil.
    }
  },
})
</script>

<style scoped>
.bell {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  transition: color 140ms ease, background-color 140ms ease;
}

/* Menyala: aksen, karena ini satu-satunya penanda keadaan di kartu akun. */
.bell.is-on {
  background: var(--accent-fill);
  color: var(--accent-ink);
}

/* Mati: netral, bukan merah — belum tentu sebuah kesalahan. */
.bell.is-off {
  background: var(--raised);
  color: var(--ink-3);
}

.bell:active {
  transform: scale(0.92);
}
</style>
