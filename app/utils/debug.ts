import { Toast } from '@capacitor/toast'
import { isDebugEnabled } from '~/utils/app-env'

// Debug-only logger. Native toast is a developer aid, never a production signal:
// it must not fire in a production build. Use `useNotifier` for user-facing feedback.
export async function appLog(msg: string) {
    if (!isDebugEnabled) return

    console.log(msg)

    if (!import.meta.client) return

    try {
        await Toast.show({
            text: msg,
            duration: 'short',
            position: 'bottom'
        })
    } catch {
        // Toast is unavailable on web/PWA; logging above already happened.
    }
}
