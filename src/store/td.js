import { LEVELS } from '@/data/levels'

const START_COINS = 120
const ENEMY_REWARD = 20

const TOWER_TYPES = ['gun', 'sniper', 'rapid']

const TOWER_CONFIG = {
  gun: {
    buildCost: 40,
    upgradeBaseCost: 30,
    upgradeStepCost: 20,
    stats: { damage: 10, fireRate: 1.0, range: 90, maxHp: 100 }
  },
  sniper: {
    buildCost: 70,
    upgradeBaseCost: 50,
    upgradeStepCost: 30,
    stats: { damage: 25, fireRate: 0.6, range: 150, maxHp: 80 }
  },
  rapid: {
    buildCost: 55,
    upgradeBaseCost: 35,
    upgradeStepCost: 22,
    stats: { damage: 6, fireRate: 2.0, range: 80, maxHp: 110 }
  }
}

function uid(prefix) {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`
}

function getTowerConfig(type) {
  return TOWER_CONFIG[type] || TOWER_CONFIG.gun
}

function getTowerStats(type, level) {
  const base = getTowerConfig(type).stats
  const lvl = level || 1

  return {
    damage: Math.round(base.damage * (1 + 0.25 * (lvl - 1))),
    fireRate: +(base.fireRate * (1 + 0.1 * (lvl - 1))).toFixed(2),
    range: Math.round(base.range + 15 * (lvl - 1)),
    maxHp: Math.round(base.maxHp * (1 + 0.2 * (lvl - 1)))
  }
}

function getTowerBuildCost(type) {
  return getTowerConfig(type).buildCost
}

function getTowerUpgradeCost(type, level) {
  const config = getTowerConfig(type)
  return config.upgradeBaseCost + (level - 1) * config.upgradeStepCost
}

function dist2(a, b) {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return dx * dx + dy * dy
}

export default {
  namespaced: true,

  state() {
    return {
      levels: LEVELS,
      currentLevelId: LEVELS[0]?.id || null,

      mode: 'idle',
      buildType: 'gun',

      coins: START_COINS,

      slots: [],
      towersById: {},
      enemies: [],

      selectedTowerId: null,
      selectedEnemyId: null
    }
  },

  getters: {
    getLevels: (s) => s.levels,

    getCurrentLevel: (s) => {
      if (!s.currentLevelId) return null
      return s.levels.find((l) => l.id === s.currentLevelId) || null
    },

    getMode: (s) => s.mode,
    getBuildType: (s) => s.buildType,
    getTowerTypes: () => TOWER_TYPES,

    getCoins: (s) => s.coins,

    getSlots: (s) => s.slots,
    getTowersById: (s) => s.towersById,
    getEnemies: (s) => s.enemies,

    getSelectedTowerId: (s) => s.selectedTowerId,
    getSelectedEnemyId: (s) => s.selectedEnemyId,

    getSelectedTower: (s) => (s.selectedTowerId ? s.towersById[s.selectedTowerId] : null),
    getSelectedEnemy: (s) => (s.selectedEnemyId ? s.enemies.find((e) => e.id === s.selectedEnemyId) : null),

    getSelectedTowerStats: (s, g) => {
      const t = g.getSelectedTower
      if (!t) return null
      return getTowerStats(t.type, t.level)
    },

    getSelectedTowerUpgradeCost: (s, g) => {
      const t = g.getSelectedTower
      if (!t) return 0
      return getTowerUpgradeCost(t.type, t.level)
    },

    canUpgradeSelectedTower: (s, g) => {
      const t = g.getSelectedTower
      if (!t) return false
      return s.coins >= getTowerUpgradeCost(t.type, t.level)
    },

    getTowerStats: () => (type, level) => getTowerStats(type, level),
    getTowerBuildCost: () => (type) => getTowerBuildCost(type),
    getTowerUpgradeCost: () => (type, level) => getTowerUpgradeCost(type, level)
  },

  mutations: {
    OPEN_LEVEL(state, levelId) {
      const lvl = state.levels.find((l) => l.id === levelId)
      if (!lvl) return

      state.currentLevelId = levelId

      state.mode = 'idle'
      state.buildType = 'gun'
      state.coins = START_COINS

      state.selectedTowerId = null
      state.selectedEnemyId = null

      state.towersById = {}
      state.enemies = []

      state.slots = lvl.slots.map((s) => ({
        id: s.id,
        pos: { x: s.pos.x, y: s.pos.y },
        towerId: null
      }))
    },

    SET_MODE(state, mode) {
      state.mode = mode
    },

    SET_BUILD_TYPE(state, type) {
      state.buildType = type
    },

    SELECT_TOWER(state, towerId) {
      state.selectedTowerId = towerId
      state.selectedEnemyId = null
    },

    SELECT_ENEMY(state, enemyId) {
      state.selectedEnemyId = enemyId
      state.selectedTowerId = null
    },

    PLACE_TOWER(state, { slotId, type }) {
      const slot = state.slots.find((s) => s.id === slotId)
      if (!slot) return
      if (slot.towerId) return

      const cost = getTowerBuildCost(type)
      if (state.coins < cost) return

      const towerId = uid('t')
      const base = getTowerConfig(type).stats

      state.coins -= cost

      state.towersById[towerId] = {
        id: towerId,
        type,
        level: 1,
        hp: base.maxHp,
        lastShotAt: 0
      }

      slot.towerId = towerId
      state.selectedTowerId = towerId
      state.selectedEnemyId = null
      state.mode = 'idle'
    },

    UPGRADE_SELECTED_TOWER(state) {
      const id = state.selectedTowerId
      if (!id) return

      const tower = state.towersById[id]
      if (!tower) return

      const cost = getTowerUpgradeCost(tower.type, tower.level)
      if (state.coins < cost) return

      state.coins -= cost
      tower.level += 1

      const stats = getTowerStats(tower.type, tower.level)
      if (tower.hp > stats.maxHp) tower.hp = stats.maxHp
    },

    REMOVE_SELECTED_TOWER(state) {
      const id = state.selectedTowerId
      if (!id) return

      const slot = state.slots.find((s) => s.towerId === id)
      if (slot) slot.towerId = null

      delete state.towersById[id]
      state.selectedTowerId = null
    },

    ADD_ENEMY_AT_SPAWN(state) {
      const lvl = state.levels.find((l) => l.id === state.currentLevelId)
      const spawn = lvl?.enemySpawnPoints?.[0] || { x: 60, y: 60 }

      const enemyId = uid('e')

      state.enemies.push({
        id: enemyId,
        pos: { x: spawn.x, y: spawn.y },
        hp: 100,
        reward: ENEMY_REWARD
      })

      state.selectedEnemyId = enemyId
      state.selectedTowerId = null
      state.mode = 'idle'
    },

    MOVE_ENEMY(state, { id, x, y }) {
      const enemy = state.enemies.find((e) => e.id === id)
      if (!enemy) return

      enemy.pos.x = x
      enemy.pos.y = y
    },

    TICK(state, now) {
      if (!state.enemies.length) return

      const alive = []
      const activeTowers = []

      for (let i = 0; i < state.slots.length; i += 1) {
        const slot = state.slots[i]
        if (!slot.towerId) continue

        const tower = state.towersById[slot.towerId]
        if (!tower) continue

        activeTowers.push({
          id: tower.id,
          type: tower.type,
          level: tower.level,
          lastShotAt: tower.lastShotAt || 0,
          pos: slot.pos
        })
      }

      if (!activeTowers.length) {
        for (let i = 0; i < state.enemies.length; i += 1) alive.push(state.enemies[i])
        state.enemies = alive
        return
      }

      for (let ei = 0; ei < state.enemies.length; ei += 1) {
        const enemy = state.enemies[ei]
        let hp = enemy.hp

        for (let ti = 0; ti < activeTowers.length; ti += 1) {
          const t = activeTowers[ti]
          const stats = getTowerStats(t.type, t.level)

          const cooldownMs = 1000 / stats.fireRate
          if (now - t.lastShotAt < cooldownMs) continue

          const r2 = stats.range * stats.range
          const d2 = dist2(t.pos, enemy.pos)
          if (d2 > r2) continue

          hp -= stats.damage
          t.lastShotAt = now

          if (hp <= 0) break
        }

        if (hp > 0) {
          alive.push({
            id: enemy.id,
            pos: enemy.pos,
            hp,
            reward: enemy.reward
          })
        } else {
          state.coins += enemy.reward || 0
          if (state.selectedEnemyId === enemy.id) state.selectedEnemyId = null
        }
      }

      for (let i = 0; i < activeTowers.length; i += 1) {
        const t = activeTowers[i]
        const original = state.towersById[t.id]
        if (original) original.lastShotAt = t.lastShotAt
      }

      state.enemies = alive
    }
  },

  actions: {
    openLevel({ commit }, levelId) {
      commit('OPEN_LEVEL', levelId)
    },

    toggleBuildMode({ state, commit }) {
      if (state.mode === 'build') {
        commit('SET_MODE', 'idle')
        return
      }

      commit('SELECT_TOWER', null)
      commit('SELECT_ENEMY', null)
      commit('SET_MODE', 'build')
    },

    slotClick({ state, commit }, slotId) {
      const slot = state.slots.find((s) => s.id === slotId)
      if (!slot) return

      if (state.mode === 'build') {
        commit('PLACE_TOWER', { slotId, type: state.buildType })
        return
      }

      if (slot.towerId) commit('SELECT_TOWER', slot.towerId)
    },

    towerClick({ commit }, towerId) {
      commit('SELECT_TOWER', towerId)
      commit('SET_MODE', 'idle')
    },

    enemyClick({ commit }, enemyId) {
      commit('SELECT_ENEMY', enemyId)
      commit('SET_MODE', 'idle')
    },

    tick({ commit }, now) {
      commit('TICK', now)
    }
  }
}