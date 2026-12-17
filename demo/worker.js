import { aStar, HEURISTICS } from './search.js'

// Misplaced tiles can run past a million nodes on a 15 puzzle and take most of a gigabyte
// with it, so each search stops here and reports that it gave up
const LIMIT = 250_000

self.onmessage = ({ data: { board, n } }) => {
  for (const key of Object.keys(HEURISTICS)) {
    const started = performance.now()
    const result = aStar(board, n, HEURISTICS[key].score, LIMIT)
    self.postMessage({ key, ...result, ms: performance.now() - started, limit: LIMIT })
  }
}
