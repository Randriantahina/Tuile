const assert = require("assert");
const L = require("../tuile@shanjeev/tuileLayout.js").TuileLayout;

const area = { x: 0, y: 0, width: 2560, height: 1560 };
const opt = { area, inner: 8, outer: 8 };
const build = (ids) => L.reconcile(null, ids, opt);
const rects = (tree) => L.layoutTree(tree, area, 8, 8).map((c) => c.rect);

// Une seule fenêtre remplit la zone de travail, moins la marge.
assert.deepStrictEqual(rects(build(["a"])), [{ x: 8, y: 8, width: 2544, height: 1544 }]);

// Les tuiles ne se chevauchent pas et restent à l'écran.
const cells = rects(build(["a", "b", "c", "d"]));
assert.strictEqual(cells.length, 4);
for (const [i, r] of cells.entries()) {
    assert(r.x >= 0 && r.y >= 0 && r.x + r.width <= area.width && r.y + r.height <= area.height);
    for (const s of cells.slice(i + 1)) {
        assert(r.x + r.width <= s.x || s.x + s.width <= r.x || r.y + r.height <= s.y || s.y + s.height <= r.y);
    }
}

// Fermer une fenêtre la retire de l'arbre.
assert.deepStrictEqual(L.inOrder(L.reconcile(build(["a", "b", "c"]), ["a", "c"], opt)), ["a", "c"]);
assert.deepStrictEqual(L.inOrder(L.swapLeaves(build(["a", "b"]), "a", "b")), ["b", "a"]);

// Quand la place manque, la plus récente déborde au lieu de devenir minuscule.
const solved = L.solve(build(["a", "b", "c"]), { x: 0, y: 0, width: 500, height: 200 }, 8, 8, 200, 120, {}, ["a", "b", "c"]);
assert.deepStrictEqual(solved.overflow, ["c"]);

// Un arbre sauvegardé retrouve ses ratios.
const tree = L.setRatioAt(build(["a", "b"]), [], 0.7);
assert.strictEqual(L.assignLeaves(L.serialize(tree), ["x", "y"]).ratio, 0.7);

console.log("layout : OK");
