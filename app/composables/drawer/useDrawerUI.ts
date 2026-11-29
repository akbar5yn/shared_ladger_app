// composables/useDrawerUI.ts

/**
 * Tinggi area aman bawah (gesture bar / notch) dalam px.
 * Dibaca dari CSS env() lewat elemen probe, karena tidak ada API JS langsung.
 */
const safeAreaBottom = (): number => {
    if (typeof document === 'undefined') return 0;
    const probe = document.getElementById('safe-area-probe');
    if (!probe) return 0;
    return probe.getBoundingClientRect().height || 0;
};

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
            // Safe area bawah ikut dihitung: perangkat ber-notch punya area
            // sistem di dasar layar, dan sebelumnya hanya dipakai angka tetap
            // 16px sehingga handle bisa tertutup gesture bar.
            const bottomInset = 16 + safeAreaBottom();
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

    /**
     * Ambang snap. Aplikasi ini memakai tiga posisi (dokumen §4 "Drawer states"):
     *   CLOSED -> hanya handle terlihat di atas bottom nav
     *   HALF   -> setengah layar, untuk daftar/selector
     *   FULL   -> seluruh ruang, untuk detail panjang
     * PEEK sengaja tidak dipakai: jaraknya terlalu dekat dengan CLOSED untuk
     * layar HP dan hanya menambah kebingungan.
     */
    const snapTops = computed(() => {
        const { min, max } = limits.value;
        return {
            full: min,
            half: Math.round(min + (max - min) * 0.5),
            closed: max,
        };
    });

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

        const { full, half, closed } = snapTops.value;

        // Snap ke posisi terdekat dari tiga kandidat. Sebelumnya hanya
        // open/closed dengan titik tengah, sehingga HALF tidak mungkin dicapai.
        const candidates = [full, half, closed];
        const nearest = candidates.reduce((best, cur) =>
            Math.abs(cur - currentTop.value) < Math.abs(best - currentTop.value) ? cur : best,
        );

        drawerOpen.value = nearest !== closed;
        currentTop.value = nearest;
    };

    // Buka/tutup drawer dengan sekali tap, tanpa perlu drag.
    const isOpen = computed(() => drawerOpen.value);

    // Posisi HALF aktif? Dipakai UI untuk memutuskan seberapa detail isinya.
    const isHalf = computed(() => Math.abs(currentTop.value - snapTops.value.half) <= 2);

    const settleTo = (open: boolean, position: 'full' | 'half' = 'full') => {
        isDragging.value = false;
        isSettling.value = true;
        drawerOpen.value = open;
        currentTop.value = open ? snapTops.value[position] : snapTops.value.closed;
        // Animasi CSS ~0.8s; setelah selesai, biarkan updatePositions bekerja lagi.
        setTimeout(() => {
            isSettling.value = false;
        }, 850);
    };

    /**
     * Tombol panah: CLOSED -> FULL -> CLOSED.
     *
     * Sebelumnya tombol ini memutar tiga tingkat (CLOSED -> HALF -> FULL ->
     * CLOSED), sehingga tap pertama hanya membuka setengah dan user harus
     * menekan dua kali untuk melihat isi penuh. Itu terasa seperti bug.
     * Tiga tingkat tetap ada untuk DRAG (dilepas di tengah = HALF), tapi
     * tombol melompat langsung ke penuh karena itu yang diharapkan.
     */
    const toggle = () => {
        if (!drawerOpen.value) {
            settleTo(true, 'full');
            return;
        }
        settleTo(false);
    };

    const openDrawer = () => settleTo(true, 'full');

    // Membuka di posisi setengah (dipakai bila pemanggil ingin pratinjau).
    const openHalf = () => settleTo(true, 'half');

    // Membuka penuh untuk konten detail (mis. daftar panjang).
    const openFull = () => settleTo(true, 'full');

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

    return { currentTop, isDragging, isMounted, onTouchStart, onTouchMove, onTouchEnd, updatePositions, initialHeight, navHeight, isSpendingLocked, initObserver, isOpen, isHalf, snapTops, toggle, openDrawer, openHalf, openFull, closeDrawer };
};