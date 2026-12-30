// Run with: node test.js
const assert = require("node:assert");
const { cutIntoReads, buildGraph, findContigs, allGenomes, assemble } = require("./assemble.js");
const key = list => [...list].sort().join();

// 1. Lecture 6 example
assert.strictEqual(assemble(["AAT", "ATG", "GTT", "TAA", "TGT"]).genome, "TAATGTT");

// 2. A walk that gets stuck early and must be repaired
assert.strictEqual(assemble(["ATG", "ATC", "TCA", "CAT"]).genome, "ATCATG");

// 3. Broken inputs
assert.strictEqual(assemble(["AAT", "GGC"]).euler.reason, "disconnected");
assert.strictEqual(assemble(["AAT", "ATG", "ATC"]).euler.reason, "unbalanced");

let seed = 11;
const rnd = n => (seed = (seed * 48271) % 2147483647) % n;
const dna = (n, letters) => Array.from({ length: n }, () => letters[rnd(letters.length)]).join("");
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 4. Random genomes: the result must use exactly the given reads.
for (let t = 0; t < 3000; t++) {
  const k = 2 + rnd(5), genome = dna(k + rnd(35), "ACGT"), reads = shuffle(cutIntoReads(genome, k));
  const r = assemble(reads);
  assert.strictEqual(key(cutIntoReads(r.genome, k)), key(reads), genome);
  // Contigs must be real pieces of the genome and use every read once.
  const contigs = findContigs(r.graph);
  assert.strictEqual(key(contigs.flatMap(c => cutIntoReads(c, k))), key(reads), genome);
  if (!r.euler.loop) for (const c of contigs) assert.ok(genome.includes(c), `${c} in ${genome}`);
}

// 5. Small cases against brute force: try every possible string over A, C.
const everyString = n => n ? everyString(n - 1).flatMap(s => [s + "A", s + "C"]) : [""];
const strings = Array.from({ length: 10 }, (_, n) => everyString(n));
for (let t = 0; t < 600; t++) {
  const k = 2 + rnd(2), count = 1 + rnd(7);
  const reads = t % 2 ? shuffle(cutIntoReads(dna(count + k - 1, "AC"), k)) : Array.from({ length: count }, () => dna(k, "AC"));
  const expected = strings[count + k - 1].filter(s => key(cutIntoReads(s, k)) === key(reads));
  assert.strictEqual(key(allGenomes(buildGraph(reads), 1000)), key(expected), reads.join());
  assert.strictEqual(assemble(reads).euler.ok, expected.length > 0, reads.join());
}
console.log("All tests passed: lecture example, 3000 random genomes, 600 brute-force comparisons.");
