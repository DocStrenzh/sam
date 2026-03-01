<template>
  <div class="page">
    <h1 class="title">Levels</h1>

    <div class="grid">
      <button
          v-for="lvl in levels"
          :key="lvl.id"
          class="card"
          @click="open(lvl.id)"
      >
        <div class="card__title">{{ lvl.name }}</div>
        <div class="card__text">Canvas: {{ lvl.size.w }}×{{ lvl.size.h }}</div>
        <div class="card__text">Slots: {{ lvl.slots.length }}</div>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'

const store = useStore()
const router = useRouter()

const levels = computed(() => store.getters['td/getLevels'])

function open(id) {
  store.dispatch('td/openLevel', id)
  router.push(`/level/${id}`)
}
</script>

<style scoped>
.page { max-width: 1100px; margin: 0 auto; }
.title { margin: 0 0 12px; }

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
}

.card {
  text-align: left;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 14px;
  cursor: pointer;
}

.card:hover { background: var(--soft); }

.card__title { font-weight: 800; margin-bottom: 6px; }
.card__text { color: var(--muted); font-size: 14px; margin-top: 2px; }
</style>