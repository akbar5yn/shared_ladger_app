/**
 * Format nominal rupiah saat mengetik.
 *
 * Kenapa ada: sebelumnya setiap input nominal menangani sendiri-sendiri —
 * tiga modal punya formatter duplikat, empat lainnya sama sekali tidak
 * memformat. Akibatnya input yang sama terasa berbeda antar layar.
 *
 * Aturan:
 *  - hanya digit yang dianggap angka (titik/koma/spasi/spasi tak terlihat
 *    dibuang), sehingga "1.000.000" dan "1000000" menghasilkan nilai sama
 *  - nol di depan dibuang agar "007" tidak menjadi "0.070"
 *  - kosong tetap kosong (bukan "0"), supaya placeholder bisa tampil
 */
export const digitsOnly = (raw: string): string => raw.replace(/\D/g, '')

export const normalizeDigits = (raw: string): string => {
  const digits = digitsOnly(raw)
  // Buang nol di depan, tapi pertahankan satu nol bila memang "0".
  const trimmed = digits.replace(/^0+(?=\d)/, '')
  return trimmed
}

/** "1000000" -> "1.000.000". Kosong -> "". */
export const formatThousands = (raw: string): string => {
  const digits = normalizeDigits(raw)
  if (!digits) return ''
  return Number(digits).toLocaleString('id-ID')
}

/** Nilai angka dari input apa pun. Kosong -> 0 (bukan NaN). */
export const parseAmount = (raw: string): number => {
  const digits = normalizeDigits(raw)
  if (!digits) return 0
  const value = Number(digits)
  return Number.isFinite(value) ? value : 0
}

/**
 * Handler input untuk `<input>` nominal.
 *
 * Menulis balik nilai yang sudah diformat ke elemen, lalu mengembalikan digit
 * murni supaya pemanggil bisa menyimpannya ke model. Nilai ditulis balik ke
 * elemen karena v-model akan menyimpan string berformat; kalau pemanggil
 * memakai v-model, gunakan `@input` ini bersama `:value`, bukan v-model.
 */
export const onAmountInput = (
  event: Event,
  onDigits: (digits: string) => void,
): void => {
  const digits = applyAmountFormat(event)
  onDigits(digits)
}

/**
 * Format elemen input di tempat, lalu kembalikan digit murninya.
 * Dipakai pemanggil yang mengelola state sendiri (mis. form reaktif).
 */
export const applyAmountFormat = (event: Event): string => {
  const el = event.target as HTMLInputElement
  const digits = normalizeDigits(el.value)
  const pretty = formatThousands(digits)
  // Kursor ke akhir: format hanya menambah pemisah, jadi ini cukup dan
  // menghindari lompatan kursor saat mengetik cepat.
  if (el.value !== pretty) {
    el.value = pretty
    el.setSelectionRange(pretty.length, pretty.length)
  }
  return digits
}
