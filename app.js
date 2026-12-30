const $ = id => document.getElementById(id);
const BOOK = "TAATGCCATGGGATGTT";
const PRESETS = [
  { name: "Repeats", genome: BOOK, k: 3 },
  { name: "Longer pieces", genome: BOOK, k: 5 },
  { name: "Missing piece", genome: "GATTACAGCTTG", k: 4, drop: "ACAG" },
  { name: "Circle", genome: "ATGCGTACCTGAATG", k: 4 },
  { name: "Same letter in a row", genome: "GCAAAAATC", k: 3 },
];
const MAX = 40, MANY = 100;
let state = null, step = 0, timer = null;

const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const clean = s => s.toUpperCase().replace(/\s/g, "");
function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function fail(message) {
  $("error").textContent = message;
  $("results").classList.add("hide");
}

// Genome or piece length changed: cut again.
function cut(drop) {
  stop();
  const genome = clean($("genome").value), k = +$("k").value;
  $("kOut").textContent = k;
  markPreset(drop);
  $("reads").value = "";
  const bad = genome.match(/[^ACGT]/);
  if (!genome) return fail("Enter a genome, or choose an example.");
  if (bad) return fail(`The genome contains “${bad[0]}”. Use only A, C, G and T.`);
  if (genome.length > MAX) return fail(`The genome has ${genome.length} letters. The limit is ${MAX}.`);
  if (genome.length < k) return fail(`The genome is shorter than one piece. Use at least ${k} letters or a smaller piece length.`);
  const reads = cutIntoReads(genome, k);
  if (drop) reads.splice(reads.indexOf(drop), 1);
  $("reads").value = shuffled(reads).join(" ");
  solve();
}

// Pieces changed: assemble whatever is in the box.
function solve() {
  stop();
  const reads = $("reads").value.toUpperCase().split(/[\s,]+/).filter(Boolean);
  if (!reads.length) return fail("Add at least one piece.");
  const bad = reads.find(r => /[^ACGT]/.test(r));
  if (bad) return fail(`The piece “${bad}” is not valid. Use only A, C, G and T.`);
  if (reads[0].length < 2) return fail("Pieces need at least 2 letters.");
  const odd = reads.find(r => r.length !== reads[0].length);
  if (odd) return fail(`All pieces must have the same length. “${odd}” has ${odd.length} letters, but the first has ${reads[0].length}.`);
  if (reads.length > MAX) return fail(`There are ${reads.length} pieces. The limit is ${MAX}.`);
  $("error").textContent = "";
  $("results").classList.remove("hide");
  state = { reads, ...assemble(reads) };
  const { graph, euler } = state;
  $("cost").textContent = `The puzzle above has ${plural(reads.length, "arrow")} and ${plural(graph.nodes.length, "dot")}.`;
  $("player").classList.toggle("hide", !euler.ok);
  $("broken").classList.toggle("hide", euler.ok);
  $("othersBox").classList.toggle("hide", !euler.ok);
  if (euler.ok) showSolved(); else showBroken();
}

function showSolved() {
  const original = clean($("genome").value), all = allGenomes(state.graph, MANY), n = all.length;
  const same = state.genome === original;
  $("headline").textContent = n === 1 ? "Solved: only one genome fits" : `${n >= MANY ? `At least ${MANY}` : n} genomes fit these pieces`;
  let text = `The method built ${state.genome}. `;
  if (n === 1) text += same ? "That is the original genome." : "It differs from the genome in the box because the pieces were edited.";
  else text += (same ? "That happens to be the original, but the pieces alone can't prove it. " : all.includes(original) ? "That uses every piece correctly, but it isn't the original. " : "") +
    (state.euler.loop ? "The graph is a closed circle, so the pieces don't show where the genome starts." : "Repeats allow more than one route. Longer pieces may settle it.");
  $("verdict").textContent = text;
  $("othersBox").classList.toggle("hide", n === 1);
  $("othersTitle").textContent = "Show every genome that fits";
  $("others").innerHTML = all.map(g => `<li>${g === state.genome ? `<b>${g}</b> (built here)` : g}${g === original ? " (original)" : ""}</li>`).join("");
  draw(state.path);
  // Hierholzer's moves first, then one step per arrow to read the genome.
  state.total = state.steps.length + state.edges.length;
  $("slider").max = state.total;
  go(state.total);
}

function showBroken() {
  const { euler, contigs, graph } = state;
  $("headline").textContent = "These pieces don't form one genome";
  $("verdict").textContent = euler.reason === "disconnected"
    ? `The graph is in separate parts, so no route can use every piece. We can still recover ${plural(contigs.length, "contig")}.`
    : `The arrows in and out don't balance at ${euler.uneven.join(", ")}. A piece is probably missing or extra. We can still recover ${plural(contigs.length, "contig")}.`;
  $("contigs").innerHTML = [...contigs].sort((a, b) => b.length - a.length).map(c => `<li>${c}</li>`).join("");
  const k = state.reads[0].length;
  draw(contigs.flatMap(c => cutIntoReads(c, k - 1)));
  graph.nodes.forEach(v => state.nodeEls.get(v).classList.remove("now"));
}

// Dots sit on a circle in the order the route first reaches them, so repeats show up as chords.
function draw(order) {
  const nodes = [...new Set(order)], N = nodes.length, { graph } = state;
  const cx = 360, cy = 320, R = 235, pos = new Map(), crowded = N > 18;
  nodes.forEach((v, i) => {
    const a = -Math.PI / 2 + 2 * Math.PI * (i + .5) / N;
    pos.set(v, { a, x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) });
  });
  const f = n => n.toFixed(1), seen = new Map();
  const edges = graph.edges.map(e => {
    const p = pos.get(e.from), q = pos.get(e.to), copy = seen.get(e.read) || 0;
    seen.set(e.read, copy + 1);
    let c1, c2;
    if (e.from === e.to) { // loop pointing to the centre
      const d = 85 + copy * 34, w = .42;
      c1 = { x: p.x - d * Math.cos(p.a - w), y: p.y - d * Math.sin(p.a - w) };
      c2 = { x: p.x - d * Math.cos(p.a + w), y: p.y - d * Math.sin(p.a + w) };
    } else { // bend to one side, so A→B and B→A stay apart
      const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy), bend = 16 + copy * 30;
      const m = { x: (p.x + q.x) / 2 - dy / len * bend, y: (p.y + q.y) / 2 + dx / len * bend };
      c1 = c2 = m;
    }
    const trim = (from, to, r) => { const l = Math.hypot(to.x - from.x, to.y - from.y); return { x: from.x + (to.x - from.x) * r / l, y: from.y + (to.y - from.y) * r / l }; };
    const s = trim(p, c1, 10), t = trim(q, c2, 22), h = trim(q, c2, 11);
    const ang = Math.atan2(h.y - t.y, h.x - t.x), side = s => `${f(t.x + 7 * Math.cos(ang + s))},${f(t.y + 7 * Math.sin(ang + s))}`;
    // Point halfway along the cubic curve, for the letter.
    const mid = k => (s[k] + 3 * c1[k] + 3 * c2[k] + t[k]) / 8;
    return { line: `<path class="edge" data-e="${e.id}" d="M${f(s.x)} ${f(s.y)}C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(t.x)} ${f(t.y)}"><title>${e.read}</title></path><polygon class="tip" data-e="${e.id}" points="${f(h.x)},${f(h.y)} ${side(Math.PI / 2)} ${side(-Math.PI / 2)}"/>`,
      letter: `<g class="letter" transform="translate(${f(mid("x"))} ${f(mid("y"))})"><circle r="10"/><text>${e.read.at(-1)}</text></g>` };
  });
  const dots = nodes.map(v => {
    const { a, x, y } = pos.get(v), cos = Math.cos(a), left = cos < -.01;
    const at = `x="${f(cx + (R + 20) * cos)}" y="${f(cy + (R + 20) * Math.sin(a))}"`;
    const anchor = Math.abs(cos) < .25 && !crowded ? "middle" : left ? "end" : "start";
    const dy = crowded ? 5 : 5 + 7 * Math.sin(a);
    const turn = crowded ? ` transform="rotate(${f(a * 180 / Math.PI + (left ? 180 : 0))} ${f(cx + (R + 20) * cos)} ${f(cy + (R + 20) * Math.sin(a))})"` : "";
    return `<g class="node" data-v="${v}"><circle cx="${f(x)}" cy="${f(y)}" r="${crowded ? 7 : 9}"/><text ${at} dy="${f(dy)}" text-anchor="${anchor}"${turn}>${v}</text></g>`;
  });
  $("map").innerHTML = edges.map(e => e.line).join("") + (crowded ? "" : edges.map(e => e.letter).join("")) + dots.join("");
  state.edgeEls = graph.edges.map(e => [...$("map").querySelectorAll(`[data-e="${e.id}"]`)]);
  state.nodeEls = new Map([...$("map").querySelectorAll(".node")].map(g => [g.dataset.v, g]));
}

// Replay the first `to` steps and show the result.
function go(to) {
  step = Math.max(0, Math.min(state.total, to));
  $("slider").value = step;
  $("back").disabled = step === 0;
  $("next").disabled = step === state.total;
  const { steps, edges, path, euler } = state, H = steps.length;
  const walk = [{ node: euler.start, edge: null }], fixed = [], look = new Map();
  for (const s of steps.slice(0, step)) {
    if (s.type === "walk") { walk.push({ node: s.edge.to, edge: s.edge }); look.set(s.edge.id, "walk"); }
    else { fixed.unshift(walk.pop()); if (s.edge) look.set(s.edge.id, "fix"); }
  }
  let nowEdge = null, nowNode, say, strip = "";
  if (step > H) {
    const i = step - H;
    nowEdge = edges[i - 1]; nowNode = path[i]; strip = spell(path.slice(0, i + 1));
    say = step === state.total ? `Finished. Every piece was used once, and the genome is complete.` : `Read the genome: follow ${nowEdge.read} to ${nowNode} and add its last letter, ${nowNode.at(-1)}.`;
  } else if (step === H) {
    nowNode = path[0]; strip = path[0];
    say = `The walk is empty, so the whole path is fixed. Now read it from the start: write ${path[0]} in full.`;
  } else if (step === 0) {
    nowNode = euler.start;
    say = euler.loop ? `Every dot has as many arrows in as out, so any dot can be the start. We use ${euler.start}.` : `Start at ${euler.start}: it has one more arrow out than in. The route must end at ${euler.end}.`;
  } else {
    const s = steps[step - 1], next = steps[step];
    nowEdge = s.edge; nowNode = s.type === "walk" ? s.edge.to : walk[walk.length - 1].node;
    say = s.type === "walk" ? `Follow the unused piece ${s.edge.read} from ${s.edge.from} to ${s.edge.to}.`
      : `${s.node} has no unused arrows left, so fix it at the front of the path and step back to ${nowNode}.`;
    if (next.type === "walk" && s.type === "fix") say += ` ${nowNode} still has an unused arrow, so there is a loop to add here.`;
    if (next.type === "fix" && s.type === "walk") say += ` We are stuck here.`;
  }
  state.edgeEls.forEach((els, id) => els.forEach(el => {
    el.classList.remove("walk", "fix", "now");
    if (look.has(id)) el.classList.add(look.get(id));
    if (nowEdge && nowEdge.id === id) el.classList.add("now");
  }));
  state.nodeEls.forEach((el, v) => el.classList.toggle("now", v === nowNode));
  const chips = list => list.map(x => `<span>${x.node}</span>`).join("");
  $("stack").innerHTML = chips(walk);
  $("fixed").innerHTML = chips(fixed);
  $("say").textContent = say;
  $("strip").textContent = strip || "…";
}

function stop() { clearInterval(timer); timer = null; $("play").textContent = "Play"; }
$("play").onclick = () => {
  if (timer) return stop();
  if (step === state.total) go(0);
  $("play").textContent = "Pause";
  timer = setInterval(() => { go(step + 1); if (step === state.total) stop(); }, 650);
};
$("back").onclick = () => { stop(); go(step - 1); };
$("next").onclick = () => { stop(); go(step + 1); };
$("slider").oninput = e => { stop(); go(+e.target.value); };
$("genome").oninput = $("k").oninput = () => cut();
$("reads").oninput = () => { markPreset(null, true); solve(); };
$("shuffle").onclick = () => { $("reads").value = shuffled($("reads").value.split(/[\s,]+/).filter(Boolean)).join(" "); solve(); };

function markPreset(drop, none) {
  PRESETS.forEach((p, i) => $("presets").children[i].setAttribute("aria-pressed",
    !none && p.genome === clean($("genome").value) && p.k === +$("k").value && p.drop === drop));
}
PRESETS.forEach(p => {
  const b = document.createElement("button");
  b.textContent = p.name;
  b.onclick = () => { $("genome").value = p.genome; $("k").value = p.k; cut(p.drop); };
  $("presets").append(b);
});

// The worked example in the explanation, traced by the real algorithm.
{
  const { steps } = assemble(["ATG", "ATC", "TCA", "CAT"]), walk = ["AT"], fixed = [];
  const row = move => `<tr><td>${move}</td><td><code>${walk.join(" ") || "(empty)"}</code></td><td><code>${fixed.join(" ")}</code></td></tr>`;
  let html = row("Start at AT");
  for (const s of steps) {
    if (s.type === "walk") { walk.push(s.edge.to); html += row(`Follow ${s.edge.read}`); }
    else { fixed.unshift(walk.pop()); html += row(`Stuck: fix ${s.node}`); }
  }
  $("trace").tBodies[0].innerHTML = html;
}
$("presets").children[0].click();
