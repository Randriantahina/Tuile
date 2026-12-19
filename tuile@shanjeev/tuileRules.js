// Tuile : règles sur les fenêtres et texte des réglages (sans dépendance GJS).
// Dérivé de MintyWM, Copyright (C) 2026 Lee Matthew Jackson.
// SPDX-License-Identifier: GPL-3.0-or-later

// Comparaison sans casse où * remplace n'importe quel texte. Un motif vide ne correspond à rien.
var GLOB_CACHE = new Map();

function clearGlobCache() {
    GLOB_CACHE.clear();
}

function globMatch(pattern, text) {
    const p = String(pattern || "").trim().toLowerCase();
    if (!p) return false;
    let re = GLOB_CACHE.get(p);
    if (!re) {
        if (GLOB_CACHE.size > 200) GLOB_CACHE.clear();
        re = new RegExp("^" + p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
        GLOB_CACHE.set(p, re);
    }
    return re.test(String(text || "").toLowerCase());
}

// Une règle active correspond-elle à cette classe / instance / titre ?
//   true = oui, false = non, null = impossible à dire pour l'instant
function ruleDecision(rules, cls, inst, title) {
    if (!cls && !inst) return null;
    let waiting = false;
    for (const r of (rules || [])) {
        if (!r || r.enabled === false) continue;
        if (!(globMatch(r.wmclass, cls) || globMatch(r.wmclass, inst))) continue;
        const want = String(r.title || "").trim().toLowerCase();
        if (!want) return true;
        if (!title) { waiting = true; continue; }
        if (String(title).toLowerCase().includes(want)) return true;
    }
    return waiting ? null : false;
}

// Que faire d'une fenêtre ? "untouchable" passe avant "float".
//   "untouchable" = flottante, jamais déplacée ni redimensionnée
//   "float" = flottante   "tile" = tuilée   null = pas encore identifiable
function classify(exemptRules, floatRules, id) {
    const exempt = ruleDecision(exemptRules, id.cls, id.inst, id.title);
    if (exempt) return "untouchable";
    const float = ruleDecision(floatRules, id.cls, id.inst, id.title);
    if (exempt === null || float === null) return null;
    return float ? "float" : "tile";
}

// "4, 9" ou "7-9" ou "2 4-6" -> ensemble de numéros d'espaces (à partir de 1).
function parseWorkspaceList(text) {
    const out = new Set();
    const clean = String(text || "").replace(/\s*-\s*/g, "-");
    for (const part of clean.split(/[\s,;]+/)) {
        const m = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(part);
        if (!m) continue;
        let a = parseInt(m[1], 10);
        let b = m[2] === undefined ? a : parseInt(m[2], 10);
        if (a > b) { const t = a; a = b; b = t; }
        for (let i = Math.max(a, 1); i <= Math.min(b, 99); i++) out.add(i);
    }
    return out;
}

// L'inverse, avec les suites de trois ou plus regroupées ("7-9").
function formatWorkspaceList(set) {
    const nums = [...set].filter((n) => n >= 1).sort((x, y) => x - y);
    const parts = [];
    let i = 0;
    while (i < nums.length) {
        let j = i;
        while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
        if (j - i >= 2) parts.push(nums[i] + "-" + nums[j]);
        else for (let k = i; k <= j; k++) parts.push(String(nums[k]));
        i = j + 1;
    }
    return parts.join(", ");
}

// L'espace `removed` a été supprimé et il en reste `count` : les suivants descendent d'un cran.
// Renvoie null quand rien ne change.
function shiftWorkspaceList(set, removed, count) {
    if (removed > count) return null;
    const out = new Set();
    for (const k of set) {
        if (k === removed) continue;
        out.add(k > removed && k <= count + 1 ? k - 1 : k);
    }
    return out;
}

// "<Super><Control>t::<Alt>t" -> "Super+Ctrl+T ou Alt+T"
function keyLabel(binding) {
    return String(binding || "").split("::").map((part) => oneKeyLabel(part.trim())).filter(Boolean).join(" ou ");
}

function oneKeyLabel(accel) {
    if (!accel) return "";
    const mods = (accel.match(/<([^>]*)>/g) || []).map((raw) => {
        const name = raw.slice(1, -1);
        if (name === "Primary" || name === "Control") return "Ctrl";
        if (name === "Shift") return "Maj";
        return name;
    });
    const key = accel.replace(/<[^>]*>/g, "");
    const names = { equal: "=", minus: "-", plus: "+", slash: "/", space: "Espace",
        Left: "Gauche", Right: "Droite", Up: "Haut", Down: "Bas" };
    const shown = key.length === 1 ? key.toUpperCase() : (names[key] || key);
    return mods.concat(shown).filter(Boolean).join("+");
}

if (typeof module === "object" && module.exports) {
    module.exports = { clearGlobCache, globMatch, ruleDecision, classify, parseWorkspaceList,
        formatWorkspaceList, shiftWorkspaceList, keyLabel };
}
