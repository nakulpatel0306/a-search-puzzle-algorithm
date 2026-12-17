import { goal, neighbours, shuffled, scrambled } from './search.js'

const boardEl = document.getElementById('board')
const statusEl = document.getElementById('status')
const shuffleBtn = document.getElementById('shuffle')
const solveBtn = document.getElementById('solve')
const sizeBtns = [...document.querySelectorAll('[data-size]')]
const rows = Object.fromEntries([...document.querySelectorAll('#heuristics li')].map((li) => [li.dataset.key, li]))
const STEP_MS = 230

let n = 3
let board = []
let tiles = []
let results = {}
let worker = null
let playing = 0

const fmt = (x) => x.toLocaleString('en-US')
const solved = () => board.join() === goal(n).join()

function say(text) { statusEl.textContent = text }

function buildTiles() {
  boardEl.style.setProperty('--n', n)
  boardEl.replaceChildren()
  tiles = []
  for (let value = 1; value < n * n; value++) {
    const tile = document.createElement('button')
    tile.type = 'button'
    tile.className = 'tile'
    tile.textContent = value
    tile.addEventListener('click', () => slide(value))
    boardEl.append(tile)
    tiles[value] = tile
  }
}

function draw() {
  board.forEach((value, i) => {
    if (!value) return
    const tile = tiles[value]
    tile.style.setProperty('--row', Math.floor(i / n))
    tile.style.setProperty('--col', i % n)
    tile.classList.toggle('is-home', value === goal(n)[i])
    tile.setAttribute('aria-label', `Tile ${value}`)
  })
  boardEl.classList.toggle('is-solved', solved())
}

function clearResults() {
  results = {}
  for (const li of Object.values(rows)) {
    li.className = ''
    li.querySelector('.bar span').style.width = '0'
    li.querySelector('.result').textContent = 'Not run yet'
    li.querySelector('.play').disabled = true
  }
}

function setBoard(next, message) {
  stopPlaying()
  stopSearch()
  board = next
  clearResults()
  draw()
  say(message ?? (solved() ? 'Solved. Shuffle it, or slide a tile to mess it up.' : 'Ready to solve.'))
}

function slide(value) {
  if (playing || worker) return
  const from = board.indexOf(value)
  const next = neighbours(board, n).find((b) => b[from] === 0)
  if (next) setBoard(next)
}

function setSize(size) {
  n = size
  sizeBtns.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.size) === n)))
  buildTiles()
  shuffle()
}

function shuffle() {
  // The 8 puzzle is fully shuffled, as in the coursework. A fully shuffled 15 puzzle is often
  // 50+ moves from solved, which plain A* can't finish in a browser, so it gets a random walk:
  // 50 steps leaves boards that Manhattan distance always solves and misplaced tiles sometimes can't.
  setBoard(n === 3 ? shuffled(3) : scrambled(4, 50))
}

function stopSearch() {
  if (!worker) return
  worker.terminate()
  worker = null
  solveBtn.textContent = 'Solve'
}

function solve() {
  if (worker) {
    stopSearch()
    clearResults()
    say('Search stopped.')
    return
  }
  if (solved()) { say('Already solved. Shuffle first.'); return }
  stopPlaying()
  clearResults()
  for (const li of Object.values(rows)) li.querySelector('.result').textContent = 'Waiting'
  rows.misplaced.querySelector('.result').textContent = 'Searching…'
  solveBtn.textContent = 'Stop'
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
  const order = Object.keys(rows)
  rows[order[0]].className = 'is-running'
  say('Searching with misplaced tiles…')
  worker.onmessage = ({ data }) => {
    results[data.key] = data
    showResult(data)
    const next = order[order.indexOf(data.key) + 1]
    if (next) {
      rows[next].className = 'is-running'
      rows[next].querySelector('.result').textContent = 'Searching…'
      say(`Searching with ${rows[next].querySelector('h2').textContent.toLowerCase()}…`)
      return
    }
    stopSearch()
    const anySolved = order.some((k) => !results[k].gaveUp)
    say(anySolved ? 'Done. Press Play on a row to watch its solution.' : 'All three gave up. Shuffle for an easier board.')
  }
  worker.postMessage({ board, n })
}

function showResult(r) {
  const li = rows[r.key]
  li.className = r.gaveUp ? 'is-done gave-up' : 'is-done'
  li.querySelector('.result').textContent = r.gaveUp
    ? `Gave up after ${fmt(r.limit)} nodes`
    : `${r.moves} moves, ${fmt(r.expanded)} nodes expanded, ${r.ms < 10 ? '<10' : fmt(Math.round(r.ms))} ms`
  li.querySelector('.play').disabled = r.gaveUp
  // Every bar is scaled against the biggest count so far, so the gap between them stays honest
  const max = Math.max(...Object.values(results).map((x) => (x.gaveUp ? x.limit : x.expanded)))
  for (const k of Object.keys(results)) {
    const x = results[k]
    rows[k].querySelector('.bar span').style.width = `${Math.max(0.6, ((x.gaveUp ? x.limit : x.expanded) / max) * 100)}%`
  }
}

function stopPlaying() {
  if (!playing) return
  playing = 0
  document.body.classList.remove('is-playing')
}

async function play(key) {
  const { path, moves } = results[key]
  const name = rows[key].querySelector('h2').textContent.toLowerCase()
  const token = ++playing
  document.body.classList.add('is-playing')
  board = path[0].slice()
  draw()
  for (let i = 1; i < path.length; i++) {
    await new Promise((done) => setTimeout(done, STEP_MS))
    if (playing !== token) return
    board = path[i].slice()
    draw()
    say(`Playing ${name}'s solution: move ${i} of ${moves}.`)
  }
  playing = 0
  document.body.classList.remove('is-playing')
  say(`Solved in ${moves} moves. Play another row to compare, or shuffle.`)
}

for (const li of Object.values(rows)) li.querySelector('.play').addEventListener('click', () => play(li.dataset.key))
sizeBtns.forEach((b) => b.addEventListener('click', () => setSize(Number(b.dataset.size))))
shuffleBtn.addEventListener('click', shuffle)
solveBtn.addEventListener('click', solve)

setSize(3)
