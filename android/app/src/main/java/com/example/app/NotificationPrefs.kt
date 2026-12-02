package com.example.app

import android.content.Context

/**
 * Kunci penyimpanan yang dipakai lintas proses.
 *
 * Listener berjalan di proses terpisah dari UI, jadi keduanya harus memakai
 * nama file dan kunci yang PERSIS sama. Sebelumnya nama-nama ini ditulis ulang
 * di beberapa tempat, dan salah ketik satu kunci berarti fitur mati diam-diam.
 */
object NotificationPrefs {
    /** File SharedPreferences bersama listener dan plugin. */
    const val FILE = "BankNotifications"

    /**
     * Daftar package yang boleh ditangkap, satu package per baris.
     *
     * Ditulis plugin (dari data server) dan dibaca listener. Ini yang
     * menggantikan daftar hardcode di listener.
     */
    const val KEY_ALLOWED_PACKAGES = "allowed_packages"

    fun open(context: Context) =
        context.getSharedPreferences(FILE, Context.MODE_PRIVATE)
}
