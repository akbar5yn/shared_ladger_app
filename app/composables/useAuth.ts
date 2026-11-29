import type { FetchError } from 'ofetch'
import {
  loginService,
  registerService,
  type TCredentials,
  type TRegisterPayload,
} from '~/services/auth.service'
import { useAuthStore } from '~/stores/auth';
import { useTransactionStore } from '~/stores/useTransactionStore';
import { useBankStore } from '~/stores/banks';
import { useBankObserver } from '~/composables/useBankObserver';
import { useSocket } from '~/composables/useSocket';
import type { TLoginResult } from '~/types/IUser'

export const useAuth = () => {
  const authStore = useAuthStore()
  const transactionStore = useTransactionStore()
  const { notifyError, notifySuccess } = useNotifier()
  const router = useRouter()
  const isLoading = ref(false)

  const useLogin = async (credentials: TCredentials): Promise<TLoginResult> => {
    isLoading.value = true

    try {
      const res = await loginService(credentials)

      isLoading.value = false

      return {
        success: res.success,
        data: res.data,
      }
    } catch (error: unknown) {
      const errData = (error as FetchError)?.data

      isLoading.value = false

      return {
        success: false,
        message: errData.message ?? 'Login failed',
        errors: errData?.errors ?? {
          Format: [],
          Email: [],
          Password: [],
        },
      }
    }
  }

  const handleUserLogin = async (credentials: TCredentials) => {
    const res = await useLogin(credentials)

    if (!res.success) {
      notifyError(res.message, 'error')
      authStore.setAuthError({
        errors: res.errors,
      })
      return
    }

    await finishAuth(res, 'Selamat datang di Shared Lager App')
  }

  const useRegister = async (payload: TRegisterPayload): Promise<TLoginResult> => {
    isLoading.value = true

    try {
      const res = await registerService(payload)

      isLoading.value = false

      return {
        success: res.success,
        data: res.data,
      }
    } catch (error: unknown) {
      const errData = (error as FetchError)?.data

      isLoading.value = false

      return {
        success: false,
        message: errData?.message ?? 'Registrasi gagal',
        errors: errData?.errors ?? {},
      }
    }
  }

  const handleUserRegister = async (payload: TRegisterPayload) => {
    const res = await useRegister(payload)

    if (!res.success) {
      notifyError(res.message, 'error')
      authStore.setAuthError({
        errors: res.errors,
      })
      return false
    }

    await finishAuth(res, 'Akun berhasil dibuat. Selamat bergabung!')
    return true
  }

  // Langkah yang sama untuk login dan register: simpan sesi, sambungkan socket,
  // muat akun, lalu masuk ke dashboard.
  const finishAuth = async (
    res: Extract<TLoginResult, { success: true }>,
    welcomeMessage: string,
  ) => {
    await authStore.setLoginAction(res)
    useSocket().connect()

    // Balance ada di Account, bukan User (User tidak punya field actualBalance).
    // User baru belum punya akun, jadi blok ini boleh tidak menghasilkan apa-apa.
    const bankStore = useBankStore();
    const { getAccount } = useBankObserver();
    await getAccount();

    const firstAccount = bankStore.accounts[0];
    if (firstAccount) {
      await transactionStore.setActualBalance(firstAccount.balance);
      bankStore.updateActiveId();
    }

    await router.push('/dashboard')

    setTimeout(() => {
      notifySuccess(welcomeMessage, 'success')
    }, 300)
  }

  const handleLogout = async () => {
    useSocket().disconnect()
    // logout() menghapus token/cookie secara async; tunggu selesai sebelum
    // navigasi agar sesi tidak sempat tersimpan ulang oleh plugin persist.
    await authStore.logout()
    // Halaman login ada di /auth — /login tidak pernah ada dan jatuh ke 404.
    await router.replace('/auth')
  }

  return {
    token: computed(() => authStore.token),
    isLoggedIn: computed(() => authStore.isLoggedIn),
    useLogin,
    handleUserLogin,
    useRegister,
    handleUserRegister,
    logout: handleLogout,
    isLoading,
  }
}
