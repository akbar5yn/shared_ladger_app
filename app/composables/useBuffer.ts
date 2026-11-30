import {
  bufferService,
  type IBufferSummary,
  type IBufferSurvival,
} from '~/services/buffer.service'

/**
 * State uang bersama untuk Beranda dan drawer.
 *
 * Disimpan di `useState` supaya swipe antar akun, buka drawer, atau kembali ke
 * Beranda tidak memuat ulang dan tidak menampilkan angka berbeda.
 */
export const useBuffer = () => {
  const summary = useState<IBufferSummary | null>('buffer_summary', () => null)
  const survival = useState<IBufferSurvival | null>(
    'buffer_survival',
    () => null,
  )
  const isLoading = useState<boolean>('buffer_loading', () => false)
  const error = useState<string | null>('buffer_error', () => null)

  const load = async () => {
    isLoading.value = true
    error.value = null
    try {
      const [s, v] = await Promise.all([
        bufferService().summary(),
        bufferService().survival(),
      ])
      summary.value = s
      survival.value = v
    } catch (e) {
      console.error('Gagal memuat buffer', e)
      error.value = 'Gagal memuat ringkasan uang.'
    } finally {
      isLoading.value = false
    }
  }

  const reset = () => {
    summary.value = null
    survival.value = null
    error.value = null
  }

  return { summary, survival, isLoading, error, load, reset }
}
