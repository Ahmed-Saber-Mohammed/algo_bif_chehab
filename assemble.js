// Genome assembly with a de Bruijn graph and an Eulerian path.

// Cut a genome into every piece ("read") of length k.
function cutIntoReads(genome, k) {
  const reads = [];
  for (let i = 0; i + k <= genome.length; i++) reads.push(genome.slice(i, i + k));
  return reads;
}

// Step 1: each read becomes an edge from its first k-1 letters to its last k-1 letters.
function buildGraph(reads) {
  const out = new Map(); // node -> edges leaving it
  const edges = reads.map((read, id) => ({ id, read, from: read.slice(0, -1), to: read.slice(1) }));
  for (const e of edges) {
    if (!out.has(e.from)) out.set(e.from, []);
    if (!out.has(e.to)) out.set(e.to, []);
    out.get(e.from).push(e);
  }
  const balance = new Map([...out.keys()].map(v => [v, 0])); // edges out minus edges in
  for (const e of edges) {
    balance.set(e.from, balance.get(e.from) + 1);
    balance.set(e.to, balance.get(e.to) - 1);
  }
  return { nodes: [...out.keys()], edges, out, balance };
}

function isConnected({ nodes, edges }) {
  const near = new Map(nodes.map(v => [v, []]));
  for (const e of edges) { near.get(e.from).push(e.to); near.get(e.to).push(e.from); }
  const seen = new Set([nodes[0]]);
  for (const v of seen) for (const w of near.get(v)) seen.add(w); // a Set grows while we loop over it
  return seen.size === nodes.length;
}

// Step 2: Euler's rule. Can one path use every edge exactly once, and where must it start?
function checkEuler(graph) {
  if (!isConnected(graph)) return { ok: false, reason: "disconnected" };
  const uneven = graph.nodes.filter(v => graph.balance.get(v) !== 0);
  if (uneven.length === 0) return { ok: true, loop: true, start: graph.edges[0].from, end: graph.edges[0].from };
  const start = uneven.find(v => graph.balance.get(v) === 1);
  const end = uneven.find(v => graph.balance.get(v) === -1);
  if (uneven.length === 2 && start !== undefined && end !== undefined) return { ok: true, loop: false, start, end };
  return { ok: false, reason: "unbalanced", uneven };
}

// Step 3: Hierholzer's algorithm. Walk until stuck; when stuck, move back and fix that part of the path.
// `steps` records each move so the page can replay it.
function eulerPath(graph, start) {
  const used = new Map(graph.nodes.map(v => [v, 0])); // how many edges of v are used
  const stack = [{ node: start, edge: null }];
  const fixed = [], steps = [];
  while (stack.length) {
    const { node } = stack[stack.length - 1];
    const choices = graph.out.get(node);
    if (used.get(node) < choices.length) {
      const edge = choices[used.get(node)];
      used.set(node, used.get(node) + 1);
      stack.push({ node: edge.to, edge });
      steps.push({ type: "walk", edge });
    } else {
      const item = stack.pop();
      fixed.push(item);
      steps.push({ type: "fix", ...item });
    }
  }
  fixed.reverse();
  return { path: fixed.map(x => x.node), edges: fixed.slice(1).map(x => x.edge), steps };
}

// Step 4: first node in full, then one new letter per edge.
function spell(path) {
  return path[0] + path.slice(1).map(v => v[v.length - 1]).join("");
}

// If no full path exists: contigs, the stretches that contain no branch.
function findContigs(graph) {
  const { nodes, edges, out, balance } = graph;
  const simple = v => out.get(v).length === 1 && balance.get(v) === 0; // one in, one out
  const contigs = [], used = new Set();
  const follow = edge => {
    const path = [edge.from, edge.to];
    used.add(edge);
    while (simple(path[path.length - 1])) {
      const next = out.get(path[path.length - 1])[0];
      if (used.has(next)) break;
      used.add(next);
      path.push(next.to);
    }
    contigs.push(spell(path));
  };
  for (const v of nodes) if (!simple(v)) out.get(v).forEach(follow);
  for (const e of edges) if (!used.has(e)) follow(e); // separate loops with no branch
  return contigs;
}

// Every different genome that these reads could come from, up to `limit`.
function allGenomes(graph, limit = 100) {
  const euler = checkEuler(graph), found = [];
  if (!euler.ok) return found;
  const free = new Set(graph.edges);
  // The rest can be finished only if every unused edge is still reachable from here.
  const canFinish = node => {
    const seen = new Set([node]);
    let count = 0;
    for (const v of seen) for (const e of graph.out.get(v)) if (free.has(e)) { count++; seen.add(e.to); }
    return count === free.size;
  };
  const go = path => {
    if (found.length >= limit) return;
    if (!free.size) return void found.push(spell(path));
    const node = path[path.length - 1], tried = new Set();
    for (const e of graph.out.get(node)) {
      if (!free.has(e) || tried.has(e.to)) continue;
      tried.add(e.to); // identical reads would give the same genome again
      free.delete(e);
      if (canFinish(e.to)) go([...path, e.to]);
      free.add(e);
    }
  };
  for (const v of euler.loop ? graph.nodes : [euler.start]) go([v]);
  return found;
}

function assemble(reads) {
  const graph = buildGraph(reads), euler = checkEuler(graph);
  if (!euler.ok) return { graph, euler, contigs: findContigs(graph) };
  const walk = eulerPath(graph, euler.start);
  return { graph, euler, ...walk, genome: spell(walk.path) };
}

// Lets test.js load this file in Node; browsers skip it.
if (typeof module !== "undefined") module.exports = { cutIntoReads, buildGraph, checkEuler, findContigs, allGenomes, assemble };
