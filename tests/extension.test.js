// Charge extension.js avec un faux Cinnamon et compte les déplacements demandés.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const dir = path.join(__dirname, "../tuile@shanjeev");
let timers = new Map(), nextTimer = 1;
const errors = [];
const signals = () => ({ connect: () => 1, disconnect() {} });
const workspace = { index: () => 0, get_work_area_for_monitor: () => ({ x: 0, y: 0, width: 2560, height: 1560 }) };
const display = Object.assign(signals(), { focus_window: null,
    get_monitor_geometry: () => ({ x: 0, y: 0, width: 2560, height: 1600 }) });
const noop = () => {};

const context = vm.createContext({
    global: { display, window_manager: signals(), log: noop, logWarning: noop, logError: (e) => errors.push(e),
        workspace_manager: Object.assign(signals(), { get_active_workspace: () => workspace, get_n_workspaces: () => 1 }),
        get_window_actors: () => [] },
    imports: {
        searchPath: [],
        ui: {
            main: { layoutManager: signals(), keybindingManager: { addHotKey: () => true, removeHotKey: noop } },
            settings: { BindingDirection: { IN: 1 }, ExtensionSettings: function () {
                return { bindProperty: noop, setValue: noop, finalize: noop }; } },
        },
        gi: { Meta: { WindowType: { NORMAL: 0 }, MaximizeFlags: { BOTH: 3 } }, Gio: {} },
        mainloop: {
            timeout_add: (ms, fn) => { timers.set(nextTimer, fn); return nextTimer++; },
            source_remove: (id) => timers.delete(id),
        },
        tuileLayout: require(path.join(dir, "tuileLayout.js")),
        tuileRules: require(path.join(dir, "tuileRules.js")),
        tuileBorders: { Borders: { _refreshBorders: noop, _refreshBorder: noop, _dropBorder: noop, _mayHaveBorder: () => false } },
        tuileCheatsheet: { Cheatsheet: { _refreshStatus: noop, _refreshCheatKeys: noop, _hideCheat: noop } },
    },
});
vm.runInContext(fs.readFileSync(path.join(dir, "extension.js"), "utf8"), context);

function flush() {
    for (let round = 0; round < 20 && timers.size; round++) {
        const due = timers; timers = new Map();
        for (const fn of due.values()) fn();
    }
}

function makeWindow(cls, inst, title) {
    const w = {
        cls, inst, title, moves: 0, window_type: 0, minimized: false, resizeable: true, above: false,
        frame: { x: 100, y: 100, width: 464, height: 973 }, handlers: {},
        get_wm_class() { return this.cls; }, get_wm_class_instance() { return this.inst; }, get_title() { return this.title; },
        get_frame_rect() { return { ...this.frame }; }, get_buffer_rect() { return { ...this.frame }; },
        move_resize_frame(u, x, y, width, height) { this.moves++; this.frame = { x, y, width, height }; },
        move_frame(u, x, y) { this.moves++; this.frame.x = x; this.frame.y = y; },
        is_override_redirect: () => false, is_skip_taskbar: () => false, is_on_all_workspaces: () => false,
        is_fullscreen: () => false, get_transient_for: () => null, allows_move: () => true,
        located_on_workspace: () => true, get_workspace: () => workspace, get_monitor: () => 0,
        get_compositor_private: () => null, get_maximized: () => 0, unmaximize: noop,
        is_above() { return this.above; }, make_above() { this.above = true; }, unmake_above() { this.above = false; },
        connect(sig, cb) { this.handlers[sig] = cb; return 1; }, disconnect: noop,
    };
    return w;
}

vm.runInContext("init({ path: '' }); enable();", context);
const app = vm.runInContext("app", context);
const open = (w) => { app._consider(w); display.focus_window = w; app._retile(); flush(); return w; };

const emulator = open(makeWindow("Emulator", "qemu-system-x86_64", "Android Emulator - Pixel_10a:5554"));
const chrome = open(makeWindow("Google-chrome", "google-chrome", "Page"));
const studio = open(makeWindow("jetbrains-studio", "jetbrains-studio", "Projet"));

// Les autres fenêtres se partagent tout l'écran ; l'émulateur n'est pas dans la disposition.
assert.strictEqual(app._cells.has(emulator), false);
assert.strictEqual(app._cells.size, 2);
assert(chrome.moves > 0 && studio.moves > 0);

// Aucun raccourci ne le déplace ni ne le redimensionne.
display.focus_window = emulator;
for (const action of ["toggleFloat", "alwaysFloat", "toggleSplit", "retile", "toggleTiling", "toggleTiling"]) {
    app[action](); flush();
}
for (const dirName of ["left", "right", "up", "down"]) app.swapDir(dirName);
app._restoreFloat(emulator); app._nudge(emulator); app._snapPicture(emulator);
app._floatDidNotFit(emulator, workspace.get_work_area_for_monitor(0));
flush();
assert.strictEqual(emulator.moves, 0, "l'émulateur a été déplacé ou redimensionné");
assert.deepStrictEqual(emulator.frame, { x: 100, y: 100, width: 464, height: 973 });
assert.strictEqual(emulator.above, true);

// Une fenêtre sans classe n'est pas tuilée tant qu'on ne sait pas ce que c'est.
const late = makeWindow("", "", "");
app._consider(late); app._retile();
assert.strictEqual(late.moves, 0);
late.cls = "Emulator"; late.inst = "qemu-system-x86_64";
late.handlers["notify::wm-class"](); flush();
assert.strictEqual(late.moves, 0);

// Sans classe du tout, elle finit tuilée.
const anonymous = open(makeWindow("", "", ""));
assert(anonymous.moves > 0);

assert.deepStrictEqual(errors, []);
vm.runInContext("disable();", context);
console.log("extension : OK");
