const assert = require("assert");
const R = require("../tuile@shanjeev/tuileRules.js");
const schema = require("../tuile@shanjeev/settings-schema.json");

const exempt = schema.exemptRules.default;
const float = schema.floatRules.default;
const of = (cls, inst, title) => R.classify(exempt, float, { cls, inst, title });

// L'émulateur Android (classe relevée avec xprop) n'est jamais touché.
assert.strictEqual(of("Emulator", "qemu-system-x86_64", "Android Emulator - Pixel_10a:5554"), "untouchable");
assert.strictEqual(of("Emulator", "qemu-system-x86_64", ""), "untouchable");
// Android Studio et un onglet qui parle de l'émulateur restent tuilés.
assert.strictEqual(of("jetbrains-studio", "jetbrains-studio", "projet – MainActivity.kt"), "tile");
assert.strictEqual(of("Google-chrome", "google-chrome", "Android Emulator - documentation"), "tile");
assert.strictEqual(of("jetbrains-studio", "jetbrains-studio", "win0"), "float");
assert.strictEqual(of("Cinnamon-settings.py", "cinnamon-settings", "Réglages"), "float");
assert.strictEqual(of("", "", ""), null);

assert.deepStrictEqual([...R.parseWorkspaceList("4, 7-9, x")], [4, 7, 8, 9]);
assert.strictEqual(R.formatWorkspaceList(new Set([9, 7, 8, 2])), "2, 7-9");
assert.deepStrictEqual([...R.shiftWorkspaceList(new Set([2, 3]), 1, 3)], [1, 2]);
assert.strictEqual(R.keyLabel("<Super><Control><Shift>Left"), "Super+Ctrl+Maj+Gauche");

console.log("rules : OK");
