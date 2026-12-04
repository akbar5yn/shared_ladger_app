// stores/theme.ts

export const useUIStore = defineStore('ui', {
    state: () => ({
        isDark: false,
        isLogoutModalOpen: false,
        isPageLoading: true,
        isConfirmModalOpen: false,
        confirmModalConfig: {
            title: 'Apakah anda yakin?',
            description: 'Tindakan ini tidak dapat dibatalkan.',
            confirmText: 'Ya, Lanjutkan',
            cancelText: 'Batal',
            icon: 'i-heroicons-exclamation-triangle',
            variant: 'warning' as 'danger' | 'warning',
            onConfirm: () => { }
        }
    }),
    actions: {
        /**
         * Tokens (`--bg`, `--ink`, …) are declared under `.dark` in
         * `_tokens.scss`, so the class has to sit on the root element. It
         * cannot live on the layout wrapper: the drawer is teleported to
         * `<body>` and would fall back to the light ramp there.
         */
        syncThemeClass() {
            if (import.meta.server) return
            document.documentElement.classList.toggle('dark', this.isDark)
        },
        toggleTheme() {
            this.isDark = !this.isDark
            localStorage.setItem('theme', this.isDark ? 'dark' : 'light')
            this.syncThemeClass()
        },
        initTheme() {
            const saved = localStorage.getItem('theme')
            this.isDark = saved === 'dark'
            this.syncThemeClass()
        },
        openLogoutModal(isOpen: boolean) {
            this.isLogoutModalOpen = isOpen
        },
        openConfirmModal(config: Partial<typeof this.confirmModalConfig>) {
            this.confirmModalConfig = {
                title: config.title ?? 'Apakah anda yakin?',
                description: config.description ?? 'Tindakan ini tidak dapat dibatalkan.',
                confirmText: config.confirmText ?? 'Ya, Lanjutkan',
                cancelText: config.cancelText ?? 'Batal',
                icon: config.icon ?? 'i-heroicons-exclamation-triangle',
                variant: config.variant ?? 'warning',
                onConfirm: config.onConfirm ?? (() => { })
            }
            this.isConfirmModalOpen = true
        },
        setPageLoading(status: boolean) {
            this.isPageLoading = status;
        }
    }
})