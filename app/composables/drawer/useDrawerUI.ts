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
    const initialHeight = ref(0);
    let globalObserver: ResizeObserver | null = null;

    const updatePositions = () => {
        const h = initialHeight.value || window.innerHeight;
        const headerEl = document.getElementById("main-header");
        const mainSlot = document.getElementById("main-slot");
        // Header drawer: tinggi garis handle yang terlihat saat tertutup.
        const drawerHeader = document.getElementById("drawer-header");

        if (headerEl) limits.value.min = headerEl.getBoundingClientRect().bottom + 10;

        let safeZone = h - 100;
        if (drawerHeader) {
            const bottomInset = 16;
            const drawerHeaderHeight = drawerHeader.getBoundingClientRect().height ?? 0;
            safeZone = window.innerHeight - drawerHeaderHeight - bottomInset;
        }

        if (mainSlot) {
            const spendingBottom = Math.floor(mainSlot.getBoundingClientRect().bottom);
            // Mode tertutup: hanya garis handle yang terlihat di dasar layar,
            // jadi drawer praktis menempel bawah. Drawer dibuka lewat tap garis
            // atau drag (atau tombol "Lihat semua detail" di dashboard).
            limits.value.max = spendingBottom > safeZone ? safeZone : spendingBottom;

            // Pastikan area dashboard tidak tertutup drawer sama sekali.
            const closedTop = h - (drawerHeader?.getBoundingClientRect().height ?? 0);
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

    // Saat pindah route: tutup drawer tanpa animasi (langsung "turun"), lalu
    // buka lagi setelah konten route baru ter-mount. Tujuannya supaya isi
    // drawer selalu milik route yang aktif, tanpa perlu skeleton.
    const resetForRouteChange = () => {
        isSettling.value = true;
        drawerOpen.value = false;
        currentTop.value = limits.value.max;
        nextTick(() => {
            // Beri waktu satu frame + animasi singkat agar konten baru ter-render.
            setTimeout(() => {
                settleTo(true);
            }, 120);
        });
    };

    // Section aktif di dalam drawer. Drawer adalah wadah; navigasi yang
    // menentukan ISINYA (bukan menumpuk semua section lalu di-scroll).
    //   home    -> saldo, arus kas bulan ini, transaksi terakhir, advisor
    //   pending -> notifikasi masuk yang belum dicatat (antrean)
    //   history -> riwayat transaksi yang sudah tercatat
    const activeSection = useState<'home' | 'pending' | 'history'>('drawer_activeSection', () => 'home');

    // True selama perpindahan section (turun -> ganti isi -> naik). Dipakai UI
    // untuk memblokir interaksi dan menampilkan skeleton, supaya user tidak
    // menekan tombol milik konten lama yang sedang dibongkar.
    const isSwitching = useState<boolean>('drawer_isSwitching', () => false);

    // Pindah section: tutup drawer -> ganti isi (muat data bila perlu) ->
    // buka lagi. Jadi terlihat drawer "berpindah konten", bukan diam.
    const openSection = async (
        section: 'home' | 'pending' | 'history',
        load?: () => Promise<void>,
    ) => {
        // Section yang sama & drawer sudah terbuka: tidak perlu animasi.
        if (drawerOpen.value && activeSection.value === section) return;

        isSwitching.value = true;
        const alreadyOpen = drawerOpen.value;

        // 1. Turunkan dulu (kalau sedang terbuka) supaya perpindahan terlihat.
        if (alreadyOpen) {
            settleTo(false);
            await new Promise((resolve) => setTimeout(resolve, 360));
        }

        // 2. Ganti isi drawer + muat datanya.
        activeSection.value = section;
        try {
            await load?.();
        } catch (e) {
            console.error('[drawer] load section failed:', e);
        }

        // 3. Naikkan lagi, lalu lepas kunci setelah animasi buka selesai.
        settleTo(true);
        setTimeout(() => {
            isSwitching.value = false;
        }, 850);
    };

    const initObserver = () => {
        if (globalObserver) globalObserver.disconnect();
        const mainSlot = document.getElementById("main-slot");
        if (mainSlot) {
            globalObserver = new ResizeObserver(() => updatePositions());
            globalObserver.observe(mainSlot);
        }
    };

    return { currentTop, isDragging, isMounted, onTouchStart, onTouchMove, onTouchEnd, updatePositions, initialHeight, isSpendingLocked, initObserver, isOpen, toggle, openDrawer, closeDrawer, resetForRouteChange, openSection, activeSection, isSwitching };
};