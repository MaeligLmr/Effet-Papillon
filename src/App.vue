<script setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import Decor from './components/Decor.vue';
import Modal from './components/Modal.vue';

const route = useRoute();
const label = computed(() => ({ vote: 'Vote', screen: 'Écran', admin: 'Régie' }[route.name] || ''));
</script>

<template>
  <Decor />
  <div class="shell" :class="'r-' + String(route.name || '')">
    <div class="topbar"><span>Effet papillon</span><span>{{ label }}</span></div>
    <RouterView />
  </div>
  <Modal />
</template>
