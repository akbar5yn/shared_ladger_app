<template>
  <div class="flex flex-col gap-4 text-base mt-10" :class="{ 'dark-text': isDark }">
    <section class="text-black" :class="{ 'dark-section': isDark }">
      <h1 class="text-[30px] text-center font-bold" @click="onTitleTap">Shared Ledger</h1>
      <p class="text-center text-[13px] mt-2 text-gray-500">
        Welcome. This is our private space for financial clarity and communication. Sign
        in to manage our shared economy and maintain seamless family connection.
      </p>
    </section>
    <section class="h-fit flex flex-col">
      <form class="flex flex-col gap-2 text-black" @submit.prevent="emit('submit')">
        <div class="flex items-center justify-between px-[5px] capitalize">
          <label
for="email" class="text-[13px] font-medium px-[5px]"
            :class="[isDark ? 'text-white' : 'text-gray-800']">E-mail</label>
          <Transition name="error" mode="out-in">
            <span v-if="authStore.errors?.Email" key="email-error" class="text-red-400 text-xs">
              {{ authStore.errors.Email[0] }}
            </span>

            <span
v-else-if="authStore.errors?.Format && formEmail?.trim().length > 0" key="format-error"
              class="text-red-400 text-xs">
              {{ authStore.errors.Format[0] }}
            </span>
          </Transition>
        </div>

        <div class="border-animasi-wrapper w-full">
          <div
class="flex items-center gap-1 field-container"
            :class="[isDark ? 'text-white bg-gray-700' : 'bg-gray-200 text-gray-500']">
            <UIcon name="i-heroicons-envelope" class="h-5 w-5 shrink-0" />
            <input
id="email" v-model="formEmail" type="text" class="w-full text-sm"
              :class="[isDark ? 'text-white placeholder-white/60' : 'text-gray-800 placeholder-gray-400']"
              autocomplete="off" placeholder="Masukan alamat email anda" @input="authStore.clearField('Email')">
          </div>
        </div>
        <div class="flex items-center justify-between px-[5px] capitalize">
          <label
for="password" class="text-[13px] font-medium px-[5px] mt-2"
            :class="[isDark ? 'text-white' : 'text-gray-800']">Password</label>
          <Transition name="error">
            <div v-if="authStore.errors?.Password">
              <p class="text-red-400 text-xs">
                {{ authStore.errors.Password[0] }}
              </p>
            </div>
          </Transition>
        </div>
        <div class="border-animasi-wrapper w-full">
          <div
class="flex items-center gap-1 field-container"
            :class="[isDark ? 'text-white bg-gray-700' : 'bg-gray-200 text-gray-500']">
            <UIcon name="i-heroicons-lock-closed" class="h-5 w-5 shrink-0" />
            <input
id="password" v-model="formPassword" type="password" class="w-full text-sm"
              :class="[isDark ? 'text-white placeholder-white/60' : 'text-gray-800 placeholder-gray-400']"
              autocomplete="off" placeholder="Masukan kata sandi anda">
          </div>
        </div>

        <button
:disabled="isLoading" type="submit"
          class="bg-[#f9ab26] py-2 mt-4 text-black rounded-[10px] font-bold login-btn border border-black transition-all duration-300"
          :class="{ 'bg-[#f9ac267a] text-gray-500': isLoading }">
          <span v-if="isLoading" class="loading">Loading</span>
          <span v-else>Sign in</span>
        </button>
      </form>
    </section>
    <div class="flex items-center gap-2 justify-center text-gray-600">
      <div class="h-[0.1px] w-[20%] bg-gray-600" />
      <p class="text-gray-400">Atau masuk dengan</p>
      <div class="h-[0.1px] w-[20%] bg-gray-600" />
    </div>
    <div class="flex gap-2 w-full justify-center">
      <div class="google-button-wrapper w-[50%]">
        <button
class="google-button-inner w-full py-2 border-2 border-gray-400"
          :class="[isDark ? 'bg-gray-600 border-2 border-gray-400' : 'bg-white']">
          <span class="flex items-center justify-center gap-2">
            <span name="i-simple-icons-google" class="google-icon-gradient">G</span>
            <span class="font-medium">Sign in Google</span>
          </span>
        </button>
      </div>
    </div>

    <div class="flex items-center justify-center gap-1 text-[13px]" :class="[isDark ? 'text-gray-400' : 'text-gray-600']">
      <span>Belum punya akun?</span>
      <NuxtLink to="/auth/register" class="font-bold text-[#f9ab26]">Daftar</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAuthStore } from "~/stores/auth";
import { useUIStore } from "~/stores/ui";
import { isDebugEnabled } from "~/utils/app-env";
const authStore = useAuthStore();
const themeStore = useUIStore();
const isDark = computed(() => themeStore.isDark);
const router = useRouter();
const props = defineProps<{
  email: string;
  password: string;
  isLoading: boolean;
}>();

const emit = defineEmits(["update:email", "update:password", "submit"]);

// Debug: tap title "Shared Ledger" 3x untuk buka halaman API log
let tapCount = 0;
let tapTimer: ReturnType<typeof setTimeout> | null = null;
const onTitleTap = () => {
  if (!isDebugEnabled) return
  tapCount++;
  if (tapTimer) clearTimeout(tapTimer);
  tapTimer = setTimeout(() => {
    tapCount = 0;
  }, 800);
  if (tapCount >= 3) {
    tapCount = 0;
    router.push("/debug-log");
  }
};

const formEmail = computed({
  get: () => props.email,
  set: (value) => emit("update:email", value),
});

const formPassword = computed({
  get: () => props.password,
  set: (value) => emit("update:password", value),
});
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
