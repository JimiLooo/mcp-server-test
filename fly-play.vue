<template>
  <div class="ludo-root">
    <header class="topbar">
      <div class="brand">四人飞行棋</div>
      <div class="controls">
        <button class="btn" @click="resetGame">重开一局</button>
        <button class="btn" :disabled="rolling || gameOver" @click="rollDice">掷骰子</button>
        <span class="dice" :class="{ rolling }">{{ diceFace === 0 ? '—' : diceFace }}</span>
        <span class="turn" :style="{ color: currentPlayerColor }">当前：{{ currentPlayerLabel }}</span>
      </div>
    </header>

    <div class="board-wrapper">
      <div class="board" ref="boardRef">
        <!-- 主环路径 52 个点位 -->
        <div
          v-for="(node, idx) in trackNodes"
          :key="'t'+idx"
          class="cell track"
          :style="styleFromNode(node)"
          :data-idx="idx"
          :class="{ safe: safeIndices.includes(idx) }"
        ></div>

        <!-- 四个入终点路径（每方 6 步） -->
        <template v-for="(player, pIdx) in players" :key="'hp-'+pIdx">
          <div
            v-for="(node, i) in playerHomePaths[pIdx]"
            :key="'hp-'+pIdx+'-'+i"
            class="cell home-path"
            :style="styleFromNode(node)"
            :class="'p-'+player.id"
          ></div>
        </template>

        <!-- 棋子：渲染四方各四枚 -->
        <template v-for="(player, pIdx) in players" :key="'pp-'+pIdx">
          <div
            v-for="(piece, k) in pieces[pIdx]"
            :key="'piece-'+pIdx+'-'+k"
            class="piece"
            :class="['p-'+player.id, { selectable: selectablePiece(pIdx, k) }]"
            :style="pieceStyle(pIdx, k)"
            @click="trySelectAndMove(pIdx, k)"
            :title="pieceTitle(pIdx, k)"
          >
            <span>{{ player.symbol }}</span>
          </div>
        </template>

        <!-- 高亮可达目标点 -->
        <div
          v-for="(hint, i) in moveHints"
          :key="'mh-'+i"
          class="move-hint"
          :style="styleFromNode(hint.node)"
          @click="applyMove(hint)"
        ></div>

        <!-- 四个营地（停放未出营棋子） -->
        <template v-for="(camp, i) in camps" :key="'camp-'+i">
          <div class="camp" :class="'p-'+players[i].id" :style="styleFromCamp(camp)">
            <div class="camp-label">{{ players[i].label }} 营地</div>
          </div>
        </template>

        <!-- 终点（胜利）徽标 -->
        <div class="center">
          <div class="star">★</div>
        </div>
      </div>
    </div>

    <footer class="bottombar">
      <div class="status">
        <div>提示：掷到 6 可出营并获得一次额外行动；落到对手非安全点将其打回营地；需精确步数进入终点。</div>
        <div v-if="gameOver" class="over">胜者：
          <span :style="{ color: currentPlayerColor }">{{ currentPlayerLabel }}</span>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'

// 四位玩家设定（顺时针）：红、蓝、黄、绿
const players = [
  { id: 'r', label: '红方', color: '#e63946', symbol: 'R', startIndex: 0 },
  { id: 'b', label: '蓝方', color: '#277da1', symbol: 'B', startIndex: 13 },
  { id: 'y', label: '黄方', color: '#f4a261', symbol: 'Y', startIndex: 26 },
  { id: 'g', label: '绿方', color: '#2a9d8f', symbol: 'G', startIndex: 39 }
]

// 安全点（不可被吃子）：常见为 8 个特定点位
const safeIndices = [0, 8, 13, 21, 26, 34, 39, 47]

// 棋子位置编码：
// -1: 营地
// 0..51: 主环轨道绝对索引
// 100..106: 玩家入终点路径（100 + 阶段 1..6）
// 200: 已到达终点（完成）
const initialPieces = () => ([
  Array(4).fill(-1),
  Array(4).fill(-1),
  Array(4).fill(-1),
  Array(4).fill(-1),
])

const pieces = reactive(initialPieces())

// 轮次与骰子
const currentPlayer = ref(0)
const diceFace = ref(0)
const rolling = ref(false)
const gameOver = ref(false)

// 预计算：52 个主环节点的屏幕坐标（极坐标布点）
const boardRef = ref(null)
const trackNodes = ref([]) // { x, y } 百分比
const playerHomePaths = ref([[], [], [], []]) // 每方 6 个 {x,y}

// 营地区域（用于视觉背景与棋子停放参考）
const camps = [
  { x: 10, y: 10, w: 22, h: 22 }, // 左上 红
  { x: 68, y: 10, w: 22, h: 22 }, // 右上 蓝
  { x: 68, y: 68, w: 22, h: 22 }, // 右下 黄
  { x: 10, y: 68, w: 22, h: 22 }, // 左下 绿
]

// 计算几何：根据索引生成圆环坐标
function buildTrackNodes() {
  const nodes = []
  const center = { x: 50, y: 50 }
  const radius = 42
  const n = 52
  for (let i = 0; i < n; i++) {
    const angle = ((-90 + (360 / n) * i) * Math.PI) / 180
    const x = center.x + radius * Math.cos(angle)
    const y = center.y + radius * Math.sin(angle)
    nodes.push({ x, y })
  }
  trackNodes.value = nodes
}

// 为每个玩家从其入终点口朝中心生成 6 格路径
function buildHomePaths() {
  const paths = []
  const center = { x: 50, y: 50 }
  const n = 52
  for (let p = 0; p < players.length; p++) {
    const entryIdx = (players[p].startIndex + 51) % n // 入终点口：起点前一格
    const entry = trackNodes.value[entryIdx]
    const path = []
    for (let s = 1; s <= 6; s++) {
      const t = s / 7 // 渐近中心
      const x = entry.x * (1 - t) + center.x * t
      const y = entry.y * (1 - t) + center.y * t
      path.push({ x, y })
    }
    paths.push(path)
  }
  playerHomePaths.value = paths
}

onMounted(() => {
  buildTrackNodes()
  buildHomePaths()
})

// 工具：将 node -> style
function styleFromNode(node) {
  return {
    left: node.x + '%',
    top: node.y + '%',
  }
}

function styleFromCamp(c) {
  return {
    left: c.x + '%',
    top: c.y + '%',
    width: c.w + '%',
    height: c.h + '%',
  }
}

// 当前玩家颜色/标签
const currentPlayerColor = computed(() => players[currentPlayer.value].color)
const currentPlayerLabel = computed(() => players[currentPlayer.value].label)

// 掷骰子
async function rollDice() {
  if (rolling.value || gameOver.value) return
  rolling.value = true
  diceFace.value = 0
  // 简单动画
  for (let i = 0; i < 10; i++) {
    diceFace.value = Math.floor(Math.random() * 6) + 1
    // 轻微延时
    // eslint-disable-next-line no-await-in-loop
    await new Promise(r => setTimeout(r, 50 + i * 15))
  }
  rolling.value = false
  computeMoveHints()
}

// 可走步提示
const moveHints = ref([]) // { pIdx, pieceIdx, node, to } to: 新位置编码

function selectablePiece(pIdx, k) {
  return moveHints.value.some(h => h.pIdx === pIdx && h.pieceIdx === k)
}

function pieceTitle(pIdx, k) {
  const val = pieces[pIdx][k]
  if (val === -1) return `${players[pIdx].label} 棋${k + 1}: 营地`
  if (val === 200) return `${players[pIdx].label} 棋${k + 1}: 已完成`
  if (val >= 100) return `${players[pIdx].label} 棋${k + 1}: 终点路径 ${val - 99}/6`
  return `${players[pIdx].label} 棋${k + 1}: 轨道 ${val}`
}

function isOccupiedByOwn(pIdx, pos) {
  return pieces[pIdx].some(v => v === pos)
}

function findPieceAt(pos) {
  for (let p = 0; p < 4; p++) {
    for (let k = 0; k < 4; k++) {
      if (pieces[p][k] === pos) return { p, k }
    }
  }
  return null
}

function canCaptureAt(pos) {
  // 安全点不可被吃
  if (typeof pos === 'number' && pos >= 0 && pos < 52 && safeIndices.includes(pos)) return false
  return true
}

function normalizeTrack(pos) {
  return ((pos % 52) + 52) % 52
}

function stepsToEntry(pIdx, absPos) {
  // 计算从 absPos 到达该玩家入终点口（entryIdx）的剩余步数（沿顺时针）
  const n = 52
  const entryIdx = normalizeTrack(players[pIdx].startIndex + 51)
  if (absPos <= entryIdx) return entryIdx - absPos
  return n - (absPos - entryIdx)
}

function computeMoveHints() {
  moveHints.value = []
  const pIdx = currentPlayer.value
  const d = diceFace.value
  if (!d) return

  // 尝试每颗棋
  for (let k = 0; k < 4; k++) {
    const val = pieces[pIdx][k]
    // 已完成
    if (val === 200) continue

    // 营地：需 6 才能出营
    if (val === -1) {
      if (d !== 6) continue
      const start = players[pIdx].startIndex
      // 起点被己方占据不可叠子（简化）；若敌方占据且非安全则可吃
      const occOwn = isOccupiedByOwn(pIdx, start)
      const occAny = findPieceAt(start)
      if (occOwn) continue
      if (occAny && !canCaptureAt(start)) continue
      // 可出营
      moveHints.value.push({ pIdx, pieceIdx: k, to: start, node: trackNodes.value[start] })
      continue
    }

    // 在轨道
    if (val >= 0 && val < 52) {
      const dist = stepsToEntry(pIdx, val)
      if (d <= dist) {
        // 还在环上前进 d 步
        const to = normalizeTrack(val + d)
        const occOwn = isOccupiedByOwn(pIdx, to)
        if (occOwn) {
          // 同点不可叠
        } else {
          const occAny = findPieceAt(to)
          if (occAny && !canCaptureAt(to)) {
            // 安全点且有子阻挡
          } else {
            moveHints.value.push({ pIdx, pieceIdx: k, to, node: trackNodes.value[to] })
          }
        }
      } else {
        // 将进入终点路径
        const into = d - dist - 1 // 进入后前进的步数，0 表示进入第 1 格
        if (into <= 5) {
          const to = 100 + (into + 1) // 100..106
          const occOwn = isOccupiedByOwn(pIdx, to)
          if (!occOwn) {
            moveHints.value.push({ pIdx, pieceIdx: k, to, node: playerHomePaths.value[pIdx][into] })
          }
        }
      }
      continue
    }

    // 在终点路径 100..106
    if (val >= 100 && val <= 106) {
      const step = val - 100
      const toStep = step + diceFace.value
      if (toStep === 6) {
        // 正好到达终点
        moveHints.value.push({ pIdx, pieceIdx: k, to: 200, node: { x: 50, y: 50 } })
      } else if (toStep < 6) {
        const to = 100 + toStep
        const occOwn = isOccupiedByOwn(pIdx, to)
        if (!occOwn) moveHints.value.push({ pIdx, pieceIdx: k, to, node: playerHomePaths.value[pIdx][toStep - 1] })
      }
      continue
    }
  }
}

function applyMove(hint) {
  if (gameOver.value) return
  const { pIdx, pieceIdx, to } = hint
  if (pIdx !== currentPlayer.value) return

  // 处理吃子
  if (typeof to === 'number' && to >= 0 && to < 52) {
    const occ = findPieceAt(to)
    if (occ && occ.p !== pIdx) {
      // 非安全点允许吃
      if (canCaptureAt(to)) {
        pieces[occ.p][occ.k] = -1
      } else {
        return // 安全点不能移动到此
      }
    }
  }

  // 落子
  pieces[pIdx][pieceIdx] = to

  // 胜负：该玩家四子均 200
  if (pieces[pIdx].every(v => v === 200)) {
    gameOver.value = true
    moveHints.value = []
    return
  }

  // 掷到 6 再行动，否则轮转
  const extra = diceFace.value === 6
  diceFace.value = 0
  moveHints.value = []
  if (!extra) {
    nextTurn()
  } else {
    // 同一玩家继续，等待再次掷骰
  }
}

function trySelectAndMove(pIdx, k) {
  // 点击棋子直接在可行时应用（若只有一条可行走法）
  const opts = moveHints.value.filter(h => h.pIdx === pIdx && h.pieceIdx === k)
  if (opts.length === 1) applyMove(opts[0])
}

function nextTurn() {
  currentPlayer.value = (currentPlayer.value + 1) % 4
}

function resetGame() {
  for (let p = 0; p < 4; p++) {
    for (let k = 0; k < 4; k++) pieces[p][k] = -1
  }
  currentPlayer.value = 0
  diceFace.value = 0
  moveHints.value = []
  gameOver.value = false
}

// 计算棋子样式位置
function pieceStyle(pIdx, k) {
  const v = pieces[pIdx][k]
  // 营地内按 2x2 网格排列
  if (v === -1) {
    const camp = camps[pIdx]
    const grid = [
      { dx: 25, dy: 25 },
      { dx: 75, dy: 25 },
      { dx: 25, dy: 75 },
      { dx: 75, dy: 75 },
    ]
    const { dx, dy } = grid[k]
    return {
      left: `calc(${camp.x}% + ${camp.w * dx / 100}% - 12px)`,
      top: `calc(${camp.y}% + ${camp.h * dy / 100}% - 12px)`
    }
  }
  if (v === 200) {
    return { left: 'calc(50% - 12px)', top: 'calc(50% - 12px)' }
  }
  if (v >= 100) {
    const step = v - 100 // 1..6
    const node = playerHomePaths.value[pIdx][step - 1]
    if (!node) return {}
    return { left: node.x + '%', top: node.y + '%' }
  }
  // 环上
  const node = trackNodes.value[v]
  if (!node) return {}
  return { left: node.x + '%', top: node.y + '%' }
}
</script>

<style scoped>
.ludo-root {
  font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial;
  color: #222;
  user-select: none;
}
.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  background: #f7f7fb;
  border-bottom: 1px solid #e6e6ef;
}
.brand {
  font-weight: 700;
}
.controls {
  display: flex;
  gap: 10px;
  align-items: center;
}
.btn {
  padding: 6px 12px;
  border: 1px solid #ddd;
  background: #fff;
  border-radius: 6px;
  cursor: pointer;
}
.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.dice {
  display: inline-block;
  width: 34px;
  text-align: center;
  font-weight: 700;
  font-size: 16px;
}
.dice.rolling { opacity: 0.7; }
.turn { font-weight: 600; }

.board-wrapper {
  display: grid;
  place-items: center;
  padding: 16px;
}
.board {
  position: relative;
  width: min(86vmin, 760px);
  height: min(86vmin, 760px);
  background: radial-gradient(circle at 50% 50%, #f6f7fb 0%, #f1f3f9 40%, #e9ecf6 100%);
  border: 10px solid #f0f2f8;
  border-radius: 16px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.08) inset, 0 8px 20px rgba(0,0,0,0.04);
}

.cell {
  position: absolute;
  width: 22px;
  height: 22px;
  margin-left: -11px;
  margin-top: -11px;
  border-radius: 6px;
  box-shadow: 0 1px 0 rgba(0,0,0,0.06);
}
.track {
  background: #dfe6f7;
  border: 1px solid #c7d2f3;
}
.track.safe {
  background: #cfe9ff;
  border-color: #a7cffa;
}

.home-path { border: 1px solid #ccd; background: #fff; }
.home-path.p-r { background: #fde5e7; border-color: #f6c2c6; }
.home-path.p-b { background: #e2f1f7; border-color: #c4e3ef; }
.home-path.p-y { background: #fff1df; border-color: #ffe2b9; }
.home-path.p-g { background: #e2f5f1; border-color: #c2eae2; }

.piece {
  position: absolute;
  width: 24px;
  height: 24px;
  line-height: 24px;
  margin-left: -12px;
  margin-top: -12px;
  border-radius: 50%;
  color: #fff;
  text-align: center;
  font-weight: 800;
  font-size: 12px;
  border: 2px solid rgba(255,255,255,0.9);
  box-shadow: 0 4px 10px rgba(0,0,0,0.18);
  transition: transform 0.15s ease;
}
.piece.selectable { cursor: pointer; transform: scale(1.06); }
.piece.p-r { background: #e63946; }
.piece.p-b { background: #277da1; }
.piece.p-y { background: #f4a261; }
.piece.p-g { background: #2a9d8f; }

.move-hint {
  position: absolute;
  width: 16px;
  height: 16px;
  margin-left: -8px;
  margin-top: -8px;
  border-radius: 50%;
  border: 2px solid #667;
  background: rgba(255,255,255,0.9);
  cursor: pointer;
  animation: ping 1.2s infinite ease-in-out;
}
@keyframes ping {
  0% { box-shadow: 0 0 0 0 rgba(100,100,160,0.4); }
  70% { box-shadow: 0 0 0 10px rgba(100,100,160,0.0); }
  100% { box-shadow: 0 0 0 0 rgba(100,100,160,0.0); }
}

.camp {
  position: absolute;
  border-radius: 12px;
  background: #fafbff;
  border: 2px dashed #d9def2;
  display: flex;
  align-items: center;
  justify-content: center;
}
.camp-label { font-size: 12px; opacity: 0.8; }
.camp.p-r { border-color: #f2b9be; background: #fff6f7; }
.camp.p-b { border-color: #b7d8ea; background: #f2fbff; }
.camp.p-y { border-color: #f8d7a0; background: #fffaf1; }
.camp.p-g { border-color: #b9ecdd; background: #f5fffb; }

.center {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 120px;
  height: 120px;
  margin-left: -60px;
  margin-top: -60px;
  background: radial-gradient(circle at 50% 50%, #fff 0%, #f3f4f8 80%);
  border: 2px solid #e5e8f3;
  border-radius: 18px;
  display: grid;
  place-items: center;
}
.star { font-size: 44px; color: #ffcc00; text-shadow: 0 2px 0 rgba(0,0,0,0.1); }

.bottombar {
  padding: 10px 14px 20px;
  color: #444;
}
.over { margin-top: 6px; font-weight: 700; }
</style>
