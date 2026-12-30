# Genome jigsaw: project report

**Live page:** https://ahmed-saber-mohammed.github.io/algo_bif_chehab/

1. [What it does](#1-what-it-does)
2. [How it works](#2-how-it-works)
3. [Every button and control](#3-every-button-and-control)
4. [Reading the results](#4-reading-the-results)
5. [Messages you may see](#5-messages-you-may-see)
6. [The code](#6-the-code)
7. [Testing](#7-testing)
8. [Limits and next steps](#8-limits-and-next-steps)

## 1. What it does

Sequencing machines can't read a whole genome at once. They produce short overlapping pieces, called reads, in no useful order. This project cuts a genome into pieces, shuffles them, and rebuilds the genome **using only the pieces**.

It also shows when the pieces are not enough to know the answer.

![The page partway through rebuilding a genome](images/setup.png)

## 2. How it works

It uses a **de Bruijn graph** and **Hierholzer's algorithm** (BIF 413, Lecture 6).

### Step 1: cut the genome
Every stretch of k letters becomes a piece. `TAATGTT` with k = 3 gives `TAA, AAT, ATG, TGT, GTT`.

### Step 2: build the graph
Each piece becomes an **arrow** from its first k−1 letters to its last k−1 letters. `ATG` becomes `AT → TG`. Dots with the same letters are merged.

A genome that uses every piece once is now a route that uses **every arrow once**: an Eulerian path. This is much easier than treating the pieces as dots and visiting each dot once, which is an NP-complete problem.

### Step 3: check that a route exists (Euler's rule)
The graph must be connected, and one of these must be true:
- every dot has as many arrows out as in (a circle), or
- one dot has one extra arrow out (the start) and one has one extra arrow in (the end).

### Step 4: find the route (Hierholzer's algorithm)
1. From the start, follow unused arrows.
2. When stuck, move the last dot of the walk to the front of the fixed path and step back.
3. If the dot you stepped back to has an unused arrow, walk on from there.
4. Stop when the walk is empty.

### Step 5: read the genome
Write the first dot in full, then add the last letter of each dot that follows.

### Worked example with a wrong turn
Pieces: `ATG, ATC, TCA, CAT`. The start is AT, which has two arrows out and one in.

| Move | Current walk | Fixed path |
|---|---|---|
| Start at AT | AT | |
| Follow ATG | AT TG | |
| Stuck: fix TG | AT | TG |
| Follow ATC | AT TC | TG |
| Follow TCA | AT TC CA | TG |
| Follow CAT | AT TC CA AT | TG |
| Stuck: fix AT | AT TC CA | AT TG |
| Stuck: fix CA | AT TC | CA AT TG |
| Stuck: fix TC | AT | TC CA AT TG |
| Stuck: fix AT | (empty) | AT TC CA AT TG |

The route spells **ATCATG**. The early wrong turn was repaired without starting again.

### If no route exists
The page shows **contigs**: stretches with no branch, where there is only one way to continue.

### Cost
Each arrow is walked once and fixed once, so time and memory are O(n) for n pieces, treating k as a small constant. Listing every genome that fits can take much longer, so the page stops at 100.

## 3. Every button and control

### Example buttons
Each one fills in a genome and piece length, cuts it, and solves it at once. The active example is dark.

| Button | What it shows | Result |
|---|---|---|
| **Repeats** | ATG appears three times, with pieces of 3 | 2 genomes fit |
| **Longer pieces** | The same genome with pieces of 5 | Only 1 genome fits |
| **Missing piece** | `GATTACAGCTTG` without the piece `ACAG` | No full genome; contigs `GATTACA` and `CAGCTTG` |
| **Circle** | A genome that starts and ends with the same letters | 12 genomes fit, one for each starting dot |
| **Same letter in a row** | `GCAAAAATC`, which makes arrows that loop back to the same dot | Only 1 genome fits |

### Inputs

| Control | What it does |
|---|---|
| **Genome to cut up** | Type any genome up to 40 letters. It is cut again as you type |
| **Piece length** (slider) | Sets k, from 2 to 8, and cuts again. Longer pieces reach across repeats |
| **Pieces (reads)** | The shuffled pieces. Delete, add or change them, separated by spaces or commas. The puzzle is solved again as you type |
| **Shuffle pieces** | Reorders the pieces and solves again. When several genomes fit, the one built may change |

Changing the genome or the piece length replaces any edits you made to the pieces.

### Playback controls

| Control | What it does |
|---|---|
| **Play** | Shows the algorithm one move at a time, then reads out the genome. If already finished, it starts again |
| **Pause** | Play becomes Pause while running. It stops at the current step |
| **Back** | One step back. Greyed out at the first step |
| **Next** | One step forward. Greyed out at the last step |
| **Slider** | Drag to any step |

These appear only when a full route exists.

### Other controls

| Control | What it does |
|---|---|
| **Show every genome that fits** | Opens the list of all possible genomes (up to 100). Appears only when more than one fits. The built one and the original are marked |
| **An arrow on the map** | Hold the mouse over it to see its piece |
| **How it works** (link at the top) | Goes to the full explanation |

## 4. Reading the results

- **Headline:** whether one, several or no genomes fit.
- **Summary:** the genome that was built, and whether it is the original.

**The map:** each dot is a group of k−1 letters and each arrow is a piece. The small letter on an arrow is the one it adds to the genome; these are hidden when there are more than 18 dots. Dots are placed in the order the route first reaches them, so arrows crossing the circle point to repeats.

| Colour | Meaning |
|---|---|
| Grey arrow | Unused piece |
| Orange arrow | Walked, not fixed yet |
| Teal arrow | Fixed in place |
| Thick arrow | The piece used in this step |
| Yellow dot | The current position |

**The side panel** explains the current step and shows the current walk (orange), the fixed path (teal) and the genome as it is read.

When a piece is missing, the panel lists the contigs instead:

![Contigs from the missing piece example](images/broken.png)

## 5. Messages you may see

| Message | What to do |
|---|---|
| Enter a genome, or choose an example | Fill in the genome box |
| The genome contains "N"… / The piece "AXG" is not valid… | Use only A, C, G and T |
| The genome has 41 letters. The limit is 40 | Shorten it |
| The genome is shorter than one piece… | Add letters or reduce the piece length |
| All pieces must have the same length… | Fix the piece named in the message |
| Add at least one piece / Pieces need at least 2 letters | Add or lengthen the pieces |
| There are 41 pieces. The limit is 40 | Remove some pieces |
| These pieces don't form one genome | Not an input error: the graph is split or unbalanced, so contigs are shown |

## 6. The code

| File | Contents |
|---|---|
| `assemble.js` | The algorithm |
| `app.js` | The controls, map and playback |
| `index.html`, `style.css` | The page, the explanation and the look |
| `test.js` | The tests |

| Function in `assemble.js` | Job |
|---|---|
| `cutIntoReads` | Step 1: cuts the genome into pieces |
| `buildGraph` | Step 2: builds the de Bruijn graph |
| `isConnected`, `checkEuler` | Step 3: check whether a route exists, and where it starts |
| `eulerPath` | Step 4: Hierholzer's algorithm, recording each move for playback |
| `spell` | Step 5: turns the route into a genome |
| `findContigs` | Finds stretches with no branch |
| `allGenomes` | Lists every genome that fits, up to a limit |
| `assemble` | Runs steps 2 to 5 on a set of pieces |

## 7. Testing

Run `node test.js`. It checks:
- the lecture example, a case with a wrong turn, and two broken inputs
- 3,000 random genomes, where the result must use exactly the given pieces, and contigs must use every piece once
- 600 small cases, compared with trying every possible genome

## 8. Limits and next steps

- It assumes every piece is correct. Real reads contain errors.
- Each position is read exactly once. Real data covers some places many times and misses others.
- It uses one DNA strand; real reads come from both.
- Genomes are limited to 40 letters so the map stays readable.

Possible next steps: handle reading errors, support both strands, and use pairs of reads a known distance apart to get across repeats.
