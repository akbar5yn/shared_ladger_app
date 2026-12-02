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
    /**
     * True selama menutup TANPA animasi.
     *
     * Dipakai saat panel aksi cepat membuka modal: penutupan beranimasi 0.8s
     * membuat isi drawer masih terlihat di balik backdrop, dan setelah modal
     * ditutup potongan panel ikut muncul kembali. Menutup seketika berarti
     * yang tersisa hanya handle dan petunjuknya.
     */
    const isInstant = useState<boolean>('drawer_isInstant', () => false);
    const startY = ref(0);
    const startTop = ref(0);
    const limits = useState<{ min: number; max: number }>('drawer_limits', () => ({ min: 80, max: 500 }));
    // Tinggi bottom nav. Drawer harus berhenti DI ATAS nav (bukan menutupinya),
    // supaya tab tetap bisa ditekan saat drawer terbuka.
    const navHeight = useState<number>('drawer_navHeight', () => 0);
    /**
     * Posisi atas saat drawer memakai profil COMPACT (setinggi isinya).
     * Diukur dari DOM, bukan angka tetap: panel aksi cepat isinya bisa berubah
     * (mis. tambah tombol), dan angka tetap akan salah di layar lain.
     */
    const compactTop = useState<number>('drawer_compactTop', () => 0);
    const initialHeight = ref(0);
    let globalObserver: ResizeObserver | null = null;

    // Kontainer scroll halaman. `#main-slot` hanya ada di /dashboard, jadi
    // halaman lain harus jatuh ke container milik layout — tanpa fallback ini,
    // limits tidak pernah terhitung dan drawer tersangkut di nilai default.
    const findScroller = () =>
        document.getElementById("main-slot") ??
        document.querySelector<HTMLElement>(".glass-layer .main-slot");

    /**
     * Ukur tinggi isi drawer untuk profil COMPACT.
     *
     * Hasilnya adalah posisi `top` sehingga panel berhenti tepat setelah
     * isinya habis — bukan menutupi setengah layar hanya untuk 4 tombol.
     */
    const measureCompact = () => {
        if (typeof document === 'undefined') return;
        const content = document.getElementById('drawer-content');
        const header = document.getElementById('drawer-header');
        if (!content || !header) return;

        const h = initialHeight.value || window.innerHeight;
        const headerHeight = header.getBoundingClientRect().height ?? 0;
        const contentHeight = content.scrollHeight;
        // Ruang napas bawah + safe area, sama seperti hitungan posisi tertutup.
        const bottomInset = 16 + safeAreaBottom();

        const top =
            h - navHeight.value - headerHeight - contentHeight - bottomInset;

        // Jangan pernah melewati batas: lebih tinggi dari FULL berarti
        // "compact" malah membuka penuh.
        compactTop.value = Math.max(limits.value.min, Math.round(top));
    };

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
     *   CLOSED  -> hanya handle terlihat di atas bottom nav
     *   COMPACT -> setinggi isinya, khusus panel aksi cepat
     *   HALF    -> setengah layar, untuk daftar/selector
     *   FULL    -> seluruh ruang, untuk detail panjang
     * PEEK sengaja tidak dipakai: jaraknya terlalu dekat dengan CLOSED untuk
     * layar HP dan hanya menambah kebingungan.
     */
    const snapTops = computed(() => {
        const { min, max } = limits.value;
        const half = Math.round(min + (max - min) * 0.5);
        // COMPACT: setinggi isi panel aksi cepat, diukur dari DOM. Bila belum
        // terukur (mis. konten belum dirender), pakai tengah layar sebagai
        // cadangan supaya drawer tidak pernah "terbuka" setinggi nol.
        const measured = compactTop.value;
        // Terima juga nilai yang TEPAT sama dengan min (isi sangat tinggi):
        // itu berarti "compact" = penuh, dan itu jawaban yang benar — bukan
        // alasan untuk jatuh ke setengah layar.
        const compact =
            measured >= min && measured <= max ? measured : half;

        return { full: min, half, compact, closed: max };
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

    // Posisi COMPACT aktif? Dipakai header untuk menyembunyikan petunjuk geser.
    const isCompact = computed(
        () => Math.abs(currentTop.value - snapTops.value.compact) <= 2,
    );

    const settleTo = (
        open: boolean,
        position: 'full' | 'half' | 'compact' = 'full',
    ) => {
        isDragging.value = false;
        isSettling.value = true;
        drawerOpen.value = open;
        currentTop.value = open ? snapTops.value[position] : snapTops.value.closed;
        // Animasi CSS ~0.8s; setelah selesai, biarkan updatePositions bekerja lagi.
        setTimeout(() => {
            isSettling.value = false;

            // Sinkronkan ulang posisi SETELAH animasi selesai.
            //
            // Selama jendela 850ms ini `updatePositions()` sengaja tidak
            // menimpa `currentTop` (supaya tidak menabrak animasi), sehingga
            // angka `closed` diambil dari batas yang ada SAAT tombol ditekan.
            // Modal yang dibuka dari aksi cepat memakai scroll-lock pada
            // dokumen, dan itu bisa mengubah tinggi #main-slot / bottom nav
            // di jendela yang sama — akibatnya drawer berhenti sedikit di atas
            // posisi tertutupnya: isi menyembul dan teks petunjuk terdorong ke
            // atas. Mengukur ulang di sini menutup kelas bug itu, apa pun yang
            // berubah selama animasi berjalan.
            if (!drawerOpen.value) updatePositions();
        }, 850);
    };

    /**
     * Tombol panah: buka ke profil yang sesuai konteks, atau tutup bila sudah
     * terbuka. Profil diatur pemanggil lewat `setProfile`, bukan ditebak di
     * sini — drawer tidak tahu konteks mana yang sedang tampil.
     */
    const profile = useState<'compact' | 'full'>('drawer_profile', () => 'full');

    /**
     * Apakah drawer sedang dipakai sebagai PEMILIH dari dalam modal?
     *
     * Hanya dalam keadaan ini drawer harus di atas modal. Untuk pemakaian
     * biasa (aksi cepat), drawer justru harus DI BAWAH modal — kalau tidak,
     * membuka "Tambah Pemasukan" dari aksi cepat akan menutupi formnya sendiri.
     */
    const aboveModal = useState<boolean>('drawer_aboveModal', () => false);

    const setProfile = (next: 'compact' | 'full') => {
        profile.value = next;
        if (next === 'compact') measureCompact();
    };

    const toggle = async () => {
        if (!drawerOpen.value) {
            if (profile.value === 'compact') {
                await openCompact();
                return;
            }
            settleTo(true, 'full');
            return;
        }
        settleTo(false);
    };

    const openDrawer = () =>
        settleTo(true, profile.value === 'compact' ? 'compact' : 'full');

    // Membuka di posisi setengah (dipakai bila pemanggil ingin pratinjau).
    const openHalf = () => settleTo(true, 'half');

    // Membuka penuh untuk konten detail (mis. daftar panjang).
    const openFull = () => settleTo(true, 'full');

    // Membuka setinggi isi (panel aksi cepat).
    //
    // Diukur SETELAH render: saat fungsi ini dipanggil, konteks baru saja
    // diganti sehingga DOM masih berisi panel lama. Mengukur terlalu dini
    // menghasilkan tinggi panel yang salah (dan compact jatuh ke tengah layar).
    const openCompact = async () => {
        if (import.meta.client) {
            await nextTick();
            measureCompact();
        }
        settleTo(true, 'compact');
    };

    const closeDrawer = () => settleTo(false);

    /**
     * Tutup seketika tanpa animasi.
     *
     * Dipakai oleh "aksi cepat -> modal": modal harus muncul di atas panel
     * yang sudah benar-benar tertutup, bukan panel yang sedang meluncur turun.
     * Setelah render berikutnya flag dikembalikan, supaya buka/tutup biasa
     * tetap beranimasi.
     */
    const closeDrawerInstant = () => {
        isDragging.value = false;
        isSettling.value = false;
        drawerOpen.value = false;
        isInstant.value = true;
        currentTop.value = snapTops.value.closed;

        if (import.meta.client) {
            void nextTick().then(() => {
                setTimeout(() => {
                    isInstant.value = false;
                }, 60);
            });
        }
    };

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

    return { currentTop, isDragging, isSettling, isMounted, onTouchStart, onTouchMove, onTouchEnd, updatePositions, initialHeight, navHeight, isSpendingLocked, initObserver, isOpen, isHalf, isCompact, snapTops, profile, aboveModal, isInstant, setProfile, measureCompact, toggle, openDrawer, openHalf, openFull, openCompact, closeDrawer, closeDrawerInstant };
};