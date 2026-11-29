// composables/useDrawerUI.ts
export const useDrawerUI = () => {
    // State drawer dipakai bersama antar komponen (Drawer dan tombol
    // "lihat detail" di dashboard). Tanpa useState, tiap pemanggilan membuat
    // salinan baru sehingga openDrawer() dari luar tidak berefek.
    const currentTop = useState<number>('drawer_currentTop', () => 500);
    const isDragging = useState<boolean>('drawer_isDragging', () => false);
    // True selama animasi buka/tutup dari tombol, supaya updatePositions tidak
    // menimpa posisi yang sedang dituju.
    const isSettling = useState<boolean>('drawer_isSettling', () => false);
    // Status buka/tutup eksplisit (bukan diturunkan dari currentTop yang bisa
    // berada di tengah animasi), supaya toggle tidak salah arah.
    const drawerOpen = useState<boolean>('drawer_isOpen', () => false);
    const isMounted = useState<boolean>('drawer_isMounted', () => false);
    const isSpendingLocked = useState<boolean>('drawer_isSpendingLocked', () => false);
    const startY = ref(0);
    const startTop = ref(0);
    const limits = useState<{ min: number; max: number }>('drawer_limits', () => ({ min: 80, max: 500 }));
    // Tinggi bottom nav. Drawer harus berhenti DI ATAS nav (bukan menutupinya),
    // supaya tab tetap bisa ditekan saat drawer terbuka.
    const navHeight = useState<number>('drawer_navHeight', () => 0);
    const initialHeight = ref(0);
    let globalObserver: ResizeObserver | null = null;

    // Kontainer scroll halaman. `#main-slot` hanya ada di /dashboard, jadi
    // halaman lain harus jatuh ke container milik layout — tanpa fallback ini,
    // limits tidak pernah terhitung dan drawer tersangkut di nilai default.
    const findScroller = () =>
        document.getElementById("main-slot") ??
        document.querySelector<HTMLElement>(".glass-layer .main-slot");

    const updatePositions = () => {
        const h = initialHeight.value || window.innerHeight;
        const headerEl = document.getElementById("main-header");
        const mainSlot = findScroller();
        // Header drawer: tinggi garis handle yang terlihat saat tertutup.
        const drawerHeader = document.getElementById("drawer-header");
        // Bottom nav: ukur langsung (termasuk padding safe-area).
        const navEl = document.getElementById("bottom-nav");
        navHeight.value = navEl ? Math.round(navEl.getBoundingClientRect().height) : 0;

        if (headerEl) limits.value.min = headerEl.getBoundingClientRect().bottom + 10;

        let safeZone = h - 100;
        if (drawerHeader) {
            const bottomInset = 16;
            const drawerHeaderHeight = drawerHeader.getBoundingClientRect().height ?? 0;
            safeZone = window.innerHeight - drawerHeaderHeight - bottomInset - navHeight.value;
        }

        if (mainSlot) {
            const spendingBottom = Math.floor(mainSlot.getBoundingClientRect().bottom);
            // Mode tertutup: hanya garis handle yang terlihat di dasar layar,
            // tepat di atas bottom nav.
            limits.value.max = spendingBottom > safeZone ? safeZone : spendingBottom;

            // Pastikan area dashboard tidak tertutup drawer sama sekali.
            const closedTop =
                h - (drawerHeader?.getBoundingClientRect().height ?? 0) - navHeight.value;
            limits.value.max = Math.max(limits.value.max, closedTop);

            if (isSpendingLocked.value) {
                mainSlot.style.maxHeight = "";
                mainSlot.style.overflow = "";
                isSpendingLocked.value = false;
            }
        }

        // Hanya ikut posisi tertutup kalau drawer memang sedang tertutup.
        // Kalau dipaksa selalu, toggle "tutup" akan berhenti di nilai hasil
        // observasi (mis. 853) alih-alih batas bawah yang sebenarnya.
        if (!isDragging.value && !isSettling.value && !isOpen.value) {
            currentTop.value = limits.value.max;
        }
    };

    const onTouchStart = (e: TouchEvent) => {
        const touch = e.touches[0];
        if (!touch) return;
        isDragging.value = true;
        startY.value = touch.clientY;
        startTop.value = currentTop.value;
    };

    const onTouchMove = (e: TouchEvent) => {
        if (!isDragging.value) return;
        const touch = e.touches[0];
        if (!touch) return;
        const deltaY = touch.clientY - startY.value;
        const newTop = startTop.value + deltaY;
        if (newTop >= limits.value.min && newTop <= limits.value.max) currentTop.value = newTop;
    };

    const onTouchEnd = () => {
        isDragging.value = false;
        const mid = (limits.value.min + limits.value.max) / 2;
        const open = currentTop.value < mid;
        // Drag mengubah status juga, supaya toggle berikutnya tidak salah arah.
        drawerOpen.value = open;
        currentTop.value = open ? limits.value.min : limits.value.max;
    };

    // Buka/tutup drawer dengan sekali tap, tanpa perlu drag.
    const isOpen = computed(() => drawerOpen.value);

    const settleTo = (open: boolean) => {
        isDragging.value = false;
        isSettling.value = true;
        drawerOpen.value = open;
        currentTop.value = open ? limits.value.min : limits.value.max;
        // Animasi CSS ~0.8s; setelah selesai, biarkan updatePositions bekerja lagi.
        setTimeout(() => {
            isSettling.value = false;
        }, 850);
    };

    const toggle = () => settleTo(!drawerOpen.value);

    const openDrawer = () => settleTo(true);

    const closeDrawer = () => settleTo(false);

    // Navigasi halaman sekarang memakai route (BottomNav), jadi mesin section
    // di dalam drawer tidak lagi dipakai — drawer berisi aksi kontekstual saja.

    const initObserver = () => {
        if (globalObserver) globalObserver.disconnect();
        const mainSlot = findScroller();
        if (mainSlot) {
            globalObserver = new ResizeObserver(() => updatePositions());
            globalObserver.observe(mainSlot);
        }
    };

    return { currentTop, isDragging, isMounted, onTouchStart, onTouchMove, onTouchEnd, updatePositions, initialHeight, navHeight, isSpendingLocked, initObserver, isOpen, toggle, openDrawer, closeDrawer };
};