<template>
  <div class="frame">
    <svg
        class="svg"
        :viewBox="`0 0 ${level.size.w} ${level.size.h}`"
        @pointermove="onPointerMove"
        @pointerup="stopDrag"
        @pointerleave="stopDrag"
    >
      <rect x="0" y="0" :width="level.size.w" :height="level.size.h" fill="#0b1220" />

      <polyline
          :points="pathPoints"
          fill="none"
          stroke="#334155"
          stroke-width="10"
          stroke-linecap="round"
          stroke-linejoin="round"
          opacity="0.9"
      />
      <polyline
          :points="pathPoints"
          fill="none"
          stroke="#111827"
          stroke-width="4"
          stroke-linecap="round"
          stroke-linejoin="round"
          opacity="0.6"
      />

      <g v-for="s in slots" :key="s.id">
        <circle
            :cx="s.pos.x"
            :cy="s.pos.y"
            r="14"
            :fill="s.towerId ? '#111827' : '#0f172a'"
            stroke="#94a3b8"
            stroke-width="2"
            opacity="0.95"
            class="clickable"
            @click.stop="emit('slot-click', s.id)"
        />

        <g
            v-if="s.towerId && towersById[s.towerId]"
            class="clickable"
            @click.stop="emit('tower-click', s.towerId)"
        >
          <circle :cx="s.pos.x" :cy="s.pos.y" r="10" :fill="towerColor(towersById[s.towerId].type)" />
          <text
              :x="s.pos.x"
              :y="s.pos.y + 4"
              text-anchor="middle"
              font-size="10"
              fill="#e5e7eb"
              style="user-select:none"
          >
            {{ towersById[s.towerId].level }}
          </text>
        </g>
      </g>

      <g v-if="rangeCircle">
        <circle :cx="rangeCircle.x" :cy="rangeCircle.y" :r="rangeCircle.r" fill="#60a5fa" opacity="0.12" />
        <circle
            :cx="rangeCircle.x"
            :cy="rangeCircle.y"
            :r="rangeCircle.r"
            fill="none"
            stroke="#60a5fa"
            stroke-width="2"
            opacity="0.45"
            stroke-dasharray="6 6"
        />
      </g>

      <g v-for="e in enemies" :key="e.id">
        <circle
            :cx="e.pos.x"
            :cy="e.pos.y"
            r="10"
            fill="#ef4444"
            stroke="#fecaca"
            stroke-width="2"
            class="enemy"
            @click.stop="emit('enemy-click', e.id)"
            @pointerdown.stop="startDrag(e.id, $event)"
        />
        <text
            :x="e.pos.x"
            :y="e.pos.y - 14"
            text-anchor="middle"
            font-size="11"
            fill="#fecaca"
            style="user-select:none"
        >
          {{ e.hp }}
        </text>
      </g>

      <text x="12" y="24" font-size="12" fill="#94a3b8">
        Click slots / click tower / drag enemies
      </text>
    </svg>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  level: Object,
  slots: Array,
  towersById: Object,
  enemies: Array,
  selectedTowerId: String,
  getTowerStats: Function
})

const emit = defineEmits(['slot-click', 'tower-click', 'enemy-click', 'enemy-move'])

const pathPoints = computed(() => {
  const pts = props.level.path || []
  return pts.map((p) => `${p.x},${p.y}`).join(' ')
})

function towerColor(type) {
  if (type === 'sniper') return '#22c55e'
  if (type === 'rapid') return '#a78bfa'
  return '#60a5fa'
}

const rangeCircle = computed(() => {
  const id = props.selectedTowerId
  if (!id) return null

  const slot = props.slots.find((s) => s.towerId === id)
  const tower = props.towersById[id]
  if (!slot || !tower) return null

  const stats = props.getTowerStats ? props.getTowerStats(tower.type, tower.level) : null
  const r = stats ? stats.range : 90

  return { x: slot.pos.x, y: slot.pos.y, r }
})

const draggingId = ref(null)

function startDrag(enemyId, evt) {
  draggingId.value = enemyId
  evt.target.setPointerCapture(evt.pointerId)
}

function stopDrag() {
  draggingId.value = null
}

function onPointerMove(evt) {
  if (!draggingId.value) return

  const svg = evt.currentTarget
  const pt = svg.createSVGPoint()
  pt.x = evt.clientX
  pt.y = evt.clientY
  const cursor = pt.matrixTransform(svg.getScreenCTM().inverse())

  emit('enemy-move', { id: draggingId.value, x: cursor.x, y: cursor.y })
}
</script>

<style scoped>
.frame {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
  background: #0b1220;
}

.svg {
  width: 100%;
  height: auto;
  display: block;
}

.clickable { cursor: pointer; }

.enemy { cursor: grab; }
</style>