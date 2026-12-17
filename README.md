# A* Puzzle Solver - Sliding Puzzle Search

Solves 8, 15 and 24 sliding puzzles with A* search, and compares three heuristics on how many nodes each one expands. Try it on **[GitHub Pages](https://nakulpatel0306.github.io/a-search-puzzle-algorithm/)**: shuffle an 8 or 15 puzzle, or slide the tiles yourself, then watch all three heuristics solve it.

![The browser demo: a shuffled 8 puzzle in a blue frame on the left, and on the right three bars comparing nodes expanded: misplaced tiles 79,235, Manhattan distance 5,195 and linear conflict 2,814, all finding the same 26-move solution](docs/demo.png)

## At a Glance

- **Stack:** Python, pandas; the browser demo is plain JavaScript
- **Context:** CP 468 Artificial Intelligence, Wilfrid Laurier University (Assignment 1, Group 8)
- **State:** Complete

## Features

- A* search over 8, 15 and 24 puzzle boards
- Three heuristics: misplaced tiles, Manhattan distance, and linear conflict
- Runs 100 random puzzles per size: fully shuffled 8 and 24 puzzles, and 15 puzzles scrambled 30 moves from the goal
- Logs steps and nodes expanded per heuristic for side-by-side comparison
- A browser demo running the 8 puzzle's search, ported to JavaScript and checked against the Python for identical move and node counts, on 8 and 15 puzzles you can shuffle, slide by hand and replay move by move

## How It Works

Each state is scored with `f(n) = g(n) + h(n)`, where `g` is moves so far and `h` is the heuristic. Linear conflict builds on Manhattan distance by adding a penalty when two tiles in the same row or column block each other, so it usually expands the fewest nodes of the three.

## Project Structure

```
├── a-search-algorithm-puzzle-solver/
│   ├── a1q1.py                  # 8 puzzle
│   ├── a1q2.py                  # 15 puzzle
│   ├── a1q3.py                  # 24 puzzle
│   └── a-search-overview.pdf    # Write-up and heuristic performance analysis
├── demo/                        # Browser demo, published to GitHub Pages
│   ├── search.js                # a1q1.py's A* and heuristics, for any board size
│   ├── worker.js                # Runs the searches off the page's main thread
│   ├── app.js                   # The puzzle, controls and results
│   └── fonts/                   # Archivo, under the SIL Open Font License
└── docs/                        # README screenshot
```

## Running Locally

1. Clone the repo and move into the solver folder:
   ```bash
   git clone https://github.com/nakulpatel0306/a-search-puzzle-algorithm.git
   cd a-search-puzzle-algorithm/a-search-algorithm-puzzle-solver
   ```
2. Install pandas (used by the 8 and 24 puzzle scripts) and run a puzzle size:
   ```bash
   pip install pandas
   python3 a1q1.py
   ```

The 8 puzzle run finishes in about a minute. The 15 puzzle run (`a1q2.py`) takes much longer. The 24 puzzle run (`a1q3.py`) fully shuffles each board, which plain A* can't solve in practical time, and its solvability check is wrong for odd-width boards, so treat it as reference code rather than something to run to completion.

To run the browser demo, serve the `demo` folder (its search runs in a module worker, which browsers won't load from a `file://` page) and open http://localhost:8000:

```bash
python3 -m http.server -d demo
```

The demo runs `a1q1.py`'s search for both sizes, so its 15 puzzle node counts differ from `a1q2.py`, which counts nodes its own way. Each search stops after 250,000 nodes, and 15 puzzles are scrambled 50 random moves from solved: misplaced tiles sometimes gives up on those, while the other two heuristics finish.

## Team

Romin Gandhi, Jenish Bharucha, Nakul Patel, Arsh Patel, Dhairya Patel, Paarth Bagga, Devarth Trivedi, Gleb Silin, Emmet Currie, Parker Riches

Built as coursework for CP 468 at Wilfrid Laurier University. Please do not copy for academic submissions.
