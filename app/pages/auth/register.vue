<template>
  <div>
    <div class="icon-wrapper">
      <ClientOnly>
        <NuxtImg src="/icons/ic_auth.svg" class="savings" alt="savings" />
      </ClientOnly>
    </div>
    <div class="flex flex-col gap-4">
      <RegisterForm
        v-model:name="form.name"
        v-model:email="form.email"
        v-model:password="form.password"
        v-model:confirm-password="form.confirmPassword"
        :is-loading="isLoading"
        @submit="submitRegister"
      />
    </div>
    <ToastModal />
  </div>
</template>

<script setup lang="ts">
import RegisterForm from "~/components/auth/RegisterForm.vue";
import ToastModal from "~/components/ui/modals/ToastModal.vue";
import { useAuthStore } from "~/stores/auth";

definePageMeta({
  middleware: ["guest"],
  layout: "auth",
});

const { handleUserRegister, isLoading } = useAuth();
const authStore = useAuthStore();

const form = ref({
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
});

onMounted(() => authStore.errors = null);

const submitRegister = () => {
  handleUserRegister({
    name: form.value.name,
    email: form.value.email,
    password: form.value.password,
  });
};
</script>

<style scoped>
.icon-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
}

.savings {
  width: 100%;
  height: 200px;
}
</style>
