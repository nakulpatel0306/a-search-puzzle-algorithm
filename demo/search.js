// A port of a1q1.py's A* search, generalised from 3x3 to n x n so the same search runs the
// 8 and 15 puzzles. Boards are flat arrays read row by row, with 0 for the blank.

export const goal = (n) => Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n))

// Where each tile sits in the goal, so the heuristics don't search for it every time
const goalSpots = (n) => {
  const spots = []
  goal(n).forEach((tile, i) => { spots[tile] = [Math.floor(i / n), i % n] })
  return spots
}

export function misplacedTiles(board, n) {
  const target = goal(n)
  return board.reduce((count, tile, i) => count + (tile !== 0 && tile !== target[i] ? 1 : 0), 0)
}

export function manhattan(board, n) {
  const spots = goalSpots(n)
  let distance = 0
  board.forEach((tile, i) => {
    if (tile === 0) return
    const [row, col] = spots[tile]
    distance += Math.abs(Math.floor(i / n) - row) + Math.abs((i % n) - col)
  })
  return distance
}

// Manhattan distance plus 2 for every pair of tiles that sit in their goal row (or column)
// in the wrong order, exactly as a1q1.py counts them
export function linearConflict(board, n) {
  const spots = goalSpots(n)
  let total = manhattan(board, n)
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const tile = board[i * n + j]
      if (tile === 0) continue
      if (spots[tile][0] === i) {
        for (let k = j + 1; k < n; k++) {
          const other = board[i * n + k]
          if (other !== 0 && spots[other][0] === i && other < tile) total += 2
        }
      }
      if (spots[tile][1] === j) {
        for (let k = i + 1; k < n; k++) {
          const other = board[k * n + j]
          if (other !== 0 && spots[other][1] === j && other < tile) total += 2
        }
      }
    }
  }
  return total
}

export const HEURISTICS = {
  misplaced: { name: 'Misplaced tiles', score: misplacedTiles },
  manhattan: { name: 'Manhattan distance', score: manhattan },
  conflict: { name: 'Linear conflict', score: linearConflict },
}

export function neighbours(board, n) {
  const blank = board.indexOf(0)
  const row = Math.floor(blank / n), col = blank % n
  const out = []
  // Up, down, left, right, the order a1q1.py tries them in
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const r = row + dr, c = col + dc
    if (r < 0 || r >= n || c < 0 || c >= n) continue
    const next = board.slice()
    next[blank] = next[r * n + c]
    next[r * n + c] = 0
    out.push(next)
  }
  return out
}

// Python's heapq compares (f, g, board) tuples, so ties fall to g and then to the boards
// themselves, compared like lists. Matching that keeps the node counts the same.
function before(a, b) {
  if (a.f !== b.f) return a.f < b.f
  if (a.g !== b.g) return a.g < b.g
  for (let i = 0; i < a.board.length; i++) {
    if (a.board[i] !== b.board[i]) return a.board[i] < b.board[i]
  }
  return false
}

class Heap {
  items = []
  get size() { return this.items.length }
  push(item) {
    const items = this.items
    items.push(item)
    let i = items.length - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (!before(items[i], items[parent])) break
      ;[items[i], items[parent]] = [items[parent], items[i]]
      i = parent
    }
  }
  pop() {
    const items = this.items
    const top = items[0]
    const last = items.pop()
    if (items.length) {
      items[0] = last
      let i = 0
      for (;;) {
        const l = 2 * i + 1, r = l + 1
        let best = i
        if (l < items.length && before(items[l], items[best])) best = l
        if (r < items.length && before(items[r], items[best])) best = r
        if (best === i) break
        ;[items[i], items[best]] = [items[best], items[i]]
        i = best
      }
    }
    return top
  }
}

// Returns the moves in the solution, nodes expanded (every board pushed onto the open list,
// as a1q1.py counts them) and the path of boards, or gives up after `limit` nodes
export function aStar(start, n, heuristic, limit = 2_000_000) {
  const target = goal(n).join(',')
  const open = new Heap()
  const visited = new Set()
  open.push({ board: start, g: 0, f: heuristic(start, n), parent: null })
  let expanded = 0

  while (open.size) {
    const node = open.pop()
    const key = node.board.join(',')
    if (key === target) {
      const path = []
      for (let at = node; at; at = at.parent) path.unshift(at.board)
      return { moves: node.g, expanded, path }
    }
    visited.add(key)
    for (const next of neighbours(node.board, n)) {
      if (visited.has(next.join(','))) continue
      expanded++
      if (expanded > limit) return { moves: -1, expanded, path: null, gaveUp: true }
      open.push({ board: next, g: node.g + 1, f: node.g + 1 + heuristic(next, n), parent: node })
    }
  }
  return { moves: -1, expanded, path: null }
}

export function isSolvable(board, n) {
  const tiles = board.filter((t) => t !== 0)
  let inversions = 0
  for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) if (tiles[i] > tiles[j]) inversions++
  if (n % 2 === 1) return inversions % 2 === 0
  // On even widths the blank's row (counted from the bottom) matters too
  const blankRowFromBottom = n - Math.floor(board.indexOf(0) / n)
  return (inversions + blankRowFromBottom) % 2 === 1
}

// A fully shuffled solvable board, as a1q1.py makes them
export function shuffled(n) {
  const board = goal(n)
  do {
    for (let i = board.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[board[i], board[j]] = [board[j], board[i]]
    }
  } while (!isSolvable(board, n))
  return board
}

// A board a fixed number of random moves from the goal, as a1q2.py makes its 15 puzzles
export function scrambled(n, moves) {
  let board = goal(n)
  for (let i = 0; i < moves; i++) {
    const options = neighbours(board, n)
    board = options[Math.floor(Math.random() * options.length)]
  }
  return board
}
