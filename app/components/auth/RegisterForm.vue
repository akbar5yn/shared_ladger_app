<template>
  <div class="flex flex-col gap-4 text-base mt-6" :class="{ 'dark-text': isDark }">
    <section class="text-black" :class="{ 'dark-section': isDark }">
      <h1 class="text-[30px] text-center font-bold">Buat Akun</h1>
      <p class="text-center text-[13px] mt-2 text-gray-500">
        Daftar untuk mulai mencatat keuangan bersama. Cukup satu akun untuk semua perangkat kamu.
      </p>
    </section>

    <section class="h-fit flex flex-col">
      <form class="flex flex-col gap-2 text-black" @submit.prevent="onSubmit">
        <div class="flex items-center justify-between px-[5px] capitalize">
          <label
            for="name"
            class="text-[13px] font-medium px-[5px]"
            :class="[isDark ? 'text-white' : 'text-gray-800']"
          >Nama</label>
          <Transition name="error" mode="out-in">
            <span v-if="authStore.errors?.Name" class="text-red-400 text-xs">
              {{ authStore.errors.Name[0] }}
            </span>
          </Transition>
        </div>

        <div class="border-animasi-wrapper w-full">
          <div
            class="flex items-center gap-1 field-container"
            :class="[isDark ? 'text-white bg-gray-700' : 'bg-gray-200 text-gray-500']"
          >
            <UIcon name="i-heroicons-user" class="h-5 w-5 shrink-0" />
            <input
              id="name"
              v-model="formName"
              type="text"
              class="w-full text-sm"
              :class="[isDark ? 'text-white placeholder-white/60' : 'text-gray-800 placeholder-gray-400']"
              autocomplete="name"
              placeholder="Masukan nama lengkap anda"
              @input="authStore.clearField('Name')"
            >
          </div>
        </div>

        <div class="flex items-center justify-between px-[5px] capitalize">
          <label
            for="email"
            class="text-[13px] font-medium px-[5px] mt-2"
            :class="[isDark ? 'text-white' : 'text-gray-800']"
          >E-mail</label>
          <Transition name="error" mode="out-in">
            <span v-if="authStore.errors?.Email" class="text-red-400 text-xs">
              {{ authStore.errors.Email[0] }}
            </span>
          </Transition>
        </div>

        <div class="border-animasi-wrapper w-full">
          <div
            class="flex items-center gap-1 field-container"
            :class="[isDark ? 'text-white bg-gray-700' : 'bg-gray-200 text-gray-500']"
          >
            <UIcon name="i-heroicons-envelope" class="h-5 w-5 shrink-0" />
            <input
              id="email"
              v-model="formEmail"
              type="text"
              class="w-full text-sm"
              :class="[isDark ? 'text-white placeholder-white/60' : 'text-gray-800 placeholder-gray-400']"
              autocomplete="email"
              placeholder="Masukan alamat email anda"
              @input="authStore.clearField('Email')"
            >
          </div>
        </div>

        <div class="flex items-center justify-between px-[5px] capitalize">
          <label
            for="password"
            class="text-[13px] font-medium px-[5px] mt-2"
            :class="[isDark ? 'text-white' : 'text-gray-800']"
          >Password</label>
          <Transition name="error" mode="out-in">
            <span v-if="authStore.errors?.Password" class="text-red-400 text-xs">
              {{ authStore.errors.Password[0] }}
            </span>
            <span v-else-if="passwordMismatch" class="text-red-400 text-xs">
              Konfirmasi password tidak sama
            </span>
          </Transition>
        </div>

        <div class="border-animasi-wrapper w-full">
          <div
            class="flex items-center gap-1 field-container"
            :class="[isDark ? 'text-white bg-gray-700' : 'bg-gray-200 text-gray-500']"
          >
            <UIcon name="i-heroicons-lock-closed" class="h-5 w-5 shrink-0" />
            <input
              id="password"
              v-model="formPassword"
              type="password"
              class="w-full text-sm"
              :class="[isDark ? 'text-white placeholder-white/60' : 'text-gray-800 placeholder-gray-400']"
              autocomplete="new-password"
              placeholder="Minimal 8 karakter"
              @input="authStore.clearField('Password')"
            >
          </div>
        </div>

        <div class="flex items-center justify-between px-[5px] capitalize">
          <label
            for="confirm-password"
            class="text-[13px] font-medium px-[5px] mt-2"
            :class="[isDark ? 'text-white' : 'text-gray-800']"
          >Konfirmasi Password</label>
        </div>

        <div class="border-animasi-wrapper w-full">
          <div
            class="flex items-center gap-1 field-container"
            :class="[isDark ? 'text-white bg-gray-700' : 'bg-gray-200 text-gray-500']"
          >
            <UIcon name="i-heroicons-lock-closed" class="h-5 w-5 shrink-0" />
            <input
              id="confirm-password"
              v-model="formConfirmPassword"
              type="password"
              class="w-full text-sm"
              :class="[isDark ? 'text-white placeholder-white/60' : 'text-gray-800 placeholder-gray-400']"
              autocomplete="new-password"
              placeholder="Ulangi kata sandi anda"
            >
          </div>
        </div>

        <button
          :disabled="isLoading || passwordMismatch"
          type="submit"
          class="bg-[#f9ab26] py-2 mt-4 text-black rounded-[10px] font-bold login-btn border border-black transition-all duration-300"
          :class="{ 'bg-[#f9ac267a] text-gray-500': isLoading || passwordMismatch }"
        >
          <span v-if="isLoading" class="loading">Memuat</span>
          <span v-else>Daftar</span>
        </button>
      </form>
    </section>

    <div class="flex items-center justify-center gap-1 text-[13px]" :class="[isDark ? 'text-gray-400' : 'text-gray-600']">
      <span>Sudah punya akun?</span>
      <NuxtLink to="/auth" class="font-bold text-[#f9ab26]">Masuk</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAuthStore } from "~/stores/auth";
import { useUIStore } from "~/stores/ui";

const authStore = useAuthStore();
const themeStore = useUIStore();
const isDark = computed(() => themeStore.isDark);

const props = defineProps<{
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  isLoading: boolean;
}>();

const emit = defineEmits([
  "update:name",
  "update:email",
  "update:password",
  "update:confirmPassword",
  "submit",
]);

const passwordMismatch = computed(
  () =>
    props.confirmPassword.length > 0 &&
    props.password !== props.confirmPassword,
);

const formName = computed({
  get: () => props.name,
  set: (value) => emit("update:name", value),
});

const formEmail = computed({
  get: () => props.email,
  set: (value) => emit("update:email", value),
});

const formPassword = computed({
  get: () => props.password,
  set: (value) => emit("update:password", value),
});

const formConfirmPassword = computed({
  get: () => props.confirmPassword,
  set: (value) => emit("update:confirmPassword", value),
});

// Validasi ringan di klien; aturan sebenarnya tetap di backend (class-validator).
const onSubmit = () => {
  if (passwordMismatch.value) return;
  emit("submit");
};
</script>

<style scoped>
.error-enter-active,
.error-leave-active {
  transition: all 0.2s ease;
}

.error-enter-from {
  opacity: 0;
  transform: translateX(6px);
}

.error-leave-to {
  opacity: 0;
  transform: translateX(6px);
}

.dark-section {
  h1 {
    color: #ffffff;
  }

  p {
    color: rgba(255, 255, 255, 0.65);
  }
}

.dark-text {
  color: #ffffff;
}
</style>

