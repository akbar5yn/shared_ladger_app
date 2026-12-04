<template>
  <div class="skeleton">
    <div class="surface r-card card">
      <div class="bar w24"/>
      <div class="bar tall w44"/>
      <div class="split"/>
      <div class="bar wfull"/>
      <div class="bar three"/>
    </div>

    <div class="surface r-card card">
      <div class="bar w40"/>
      <div class="bar mid w28"/>
      <div class="runway"/>
      <div class="bar wfull"/>
    </div>
  </div>
</template>

<script setup lang="ts">
// No state on purpose: the skeleton is pure markup.
</script>

<style scoped>
.skeleton {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
}

.card {
  padding: 20px;
  display: flex;
  flex-direction: column;
}

.bar {
  height: 12px;
  border-radius: 6px;
  background: var(--raised);
  margin-top: 8px;
}

.tall { height: 32px; border-radius: 8px; }
.mid { height: 24px; border-radius: 8px; }

.split {
  height: 8px;
  border-radius: 4px;
  background: var(--raised);
  margin-top: 20px;
}

.runway {
  height: 28px;
  border-radius: 4px;
  background: var(--raised);
  margin-top: 16px;
}

.w24 { width: 96px; }
.w40 { width: 160px; }
.w44 { width: 176px; }
.w28 { width: 112px; }
.wfull { width: 100%; }
.three { width: 75%; }
</style>
