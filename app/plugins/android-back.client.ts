import { useAndroidBack } from '~/composables/useAndroidBack'

/**
 * Plugin klien: memasang listener tombol Back Android satu kali saat boot.
 * Dipisah dari composable supaya tidak terdaftar berulang per komponen.
 */
export default defineNuxtPlugin(async () => {
  const { init } = useAndroidBack()
  await init()
})
