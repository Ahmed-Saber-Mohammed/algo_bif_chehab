# Genome jigsaw

Cuts a genome into short overlapping pieces, then puts it back together using only the pieces. It uses a **de Bruijn graph** and **Hierholzer's algorithm** for Eulerian paths (BIF 413, Lecture 6).

**Live page:** https://ahmed-saber-mohammed.github.io/algo_bif_chehab/

**Full report:** [REPORT.md](REPORT.md) explains how it works and what every button does.

**Run it locally:** download the repo and open `index.html` in a browser. Keep all the files together. Nothing to install, and it works offline.

**Test it:** `node test.js`

| File | Contents |
|---|---|
| `assemble.js` | The algorithm: cut into reads, build the graph, check Euler's rule, find the path, spell the genome, find contigs |
| `index.html` | The page and the full explanation ("How it works") |
| `app.js`, `style.css` | The page's behaviour and look |
| `test.js` | Lecture example, 3,000 random genomes, and 600 small cases compared with brute force |

Assembly takes O(n) time and memory for n pieces, treating piece length as a small constant. Listing every genome that fits can grow much faster, so the page stops at 100. The page accepts up to 40 letters to keep the graph readable.
