// Tuile : popup d'état et de raccourcis.
// Dérivé de MintyWM, Copyright (C) 2026 Lee Matthew Jackson.
// SPDX-License-Identifier: GPL-3.0-or-later

const Main = imports.ui.main;
const St = imports.gi.St;
const Clutter = imports.gi.Clutter;

// Méthodes ajoutées à la classe principale. keyGroups : groupes de raccourcis affichés.
var Cheatsheet = {
    _hideCheat() {
        if (this._cheatModal && this._cheat) {
            try { Main.popModal(this._cheat); } catch (e) {}
            this._cheatModal = false;
        }
        if (this._cheatKey) {
            try { global.stage.disconnect(this._cheatKey); } catch (e) {}
            this._cheatKey = 0;
        }
        if (this._cheat) {
            try { this._cheat.destroy(); } catch (e) {}
        }
        this._cheat = null;
        this._cheatStatus = null;
        this._cheatKeys = null;
        this._cheatFocus = null;
        this._cheatScroll = null;
        this._cheatBody = null;
    },

    _toggleCheat() {
        if (this._cheat) { this._hideCheat(); return; }
        try {
            const index = global.display.get_current_monitor();
            const monitor = Main.layoutManager.monitors[index] || Main.layoutManager.primaryMonitor;
            if (!monitor) return;
            this._cheatFocus = global.display.focus_window;
            this._cheatMonitorWidth = monitor.width;
            this._cheatMonitorHeight = monitor.height;
            this._cheatWide = monitor.width >= 1100 * this._scale();
            const layer = new St.Widget({
                reactive: true, can_focus: true, track_hover: true,
                layout_manager: new Clutter.BinLayout(),
            });
            this._cheat = layer;
            layer.set_position(monitor.x, monitor.y);
            layer.set_size(monitor.width, monitor.height);
            layer.set_style("background-color: rgba(0,0,0,0.55);");
            const close = () => { this._hideCheat(); return Clutter.EVENT_STOP; };
            layer.connect("button-press-event", close);

            const scroll = new St.ScrollView({
                reactive: true, x_align: Clutter.ActorAlign.CENTER, y_align: Clutter.ActorAlign.CENTER,
                hscrollbar_policy: St.PolicyType.NEVER, vscrollbar_policy: St.PolicyType.AUTOMATIC,
            });
            scroll.set_style("background-color: rgba(16,20,24,0.98); color: rgb(236,240,241); " +
                "border-radius: 14px; border: 2px solid rgb(0,255,204);");
            scroll.clip_to_allocation = true;
            // Ignore clicks inside the card, but allow the scrollbar to handle its own events.
            scroll.connect("button-press-event", () => Clutter.EVENT_STOP);
            this._cheatScroll = scroll;
            const box = new St.BoxLayout({ vertical: true, reactive: true });
            box.set_style("padding: 22px 26px; spacing: 10px;");
            this._cheatBody = box;
            const title = new St.Label({ text: "Tuile" });
            title.set_style("font-weight: bold; font-size: 20px;");
            box.add_child(title);
            this._cheatStatus = new St.Label();
            this._cheatStatus.set_style("font-size: 13px; color: rgb(186,196,204); padding: 8px 0 12px; " +
                "border-bottom: 1px solid rgba(180,190,196,0.22);");
            this._wrapLabel(this._cheatStatus);
            box.add_child(this._cheatStatus);
            this._cheatKeys = new St.BoxLayout({ vertical: this._cheatWide ? false : true });
            this._cheatKeys.set_style("spacing: 28px;");
            box.add_child(this._cheatKeys);
            const hint = new St.Label({ text: "Échap ou clic à côté pour fermer" });
            hint.set_style("font-size: 12px; color: rgb(170,180,190); padding-top: 8px;");
            box.add_child(hint);
            scroll.add_actor(box);
            layer.add_child(scroll);
            Main.uiGroup.add_child(layer);
            this._refreshStatus();
            this._refreshCheatKeys();
            if (!Main.pushModal(layer)) { this._hideCheat(); return; }
            this._cheatModal = true;
            layer.grab_key_focus();
            this._cheatKey = global.stage.connect("captured-event", (actor, event) => {
                if (event.type() === Clutter.EventType.KEY_PRESS && event.get_key_symbol() === Clutter.KEY_Escape) return close();
                return Clutter.EVENT_PROPAGATE;
            });
        } catch (e) {
            global.logError(e);
            this._hideCheat();
        }
    },

    _wrapLabel(label) {
        const text = label.get_clutter_text();
        text.set_line_wrap(true);
        text.set_ellipsize(imports.gi.Pango.EllipsizeMode.NONE);
        text.set_line_wrap_mode(imports.gi.Pango.WrapMode.WORD_CHAR);
    },

    _resizeCheat() {
        if (!this._cheatScroll || !this._cheatBody) return;
        const scale = this._scale();
        const width = Math.min(Math.round((this._cheatWide ? 960 : 550) * scale),
            Math.max(1, this._cheatMonitorWidth - 48));
        // Reserve a little width for a possible vertical scrollbar and border.
        const [, preferred] = this._cheatBody.get_preferred_height(Math.max(1, width - 20));
        const height = Math.min(Math.ceil(preferred + 8 * scale),
            Math.max(1, this._cheatMonitorHeight - 48));
        this._cheatScroll.set_size(width, Math.max(1, height));
        this._cheat.queue_relayout();
    },

    _refreshStatus() {
        if (!this._cheatStatus) return;
        const s = this._state();
        const mode = !s.globalOn ? "En pause partout" : s.on ? "Tiling actif" : "Tiling coupé sur cet espace";
        this._cheatStatus.set_text(mode + "  ·  Espace " + s.workspace + "\n" +
            s.tiled + " tuilées  ·  " + s.floating + " flottantes" + (s.overflow ? " (" + s.overflow + " sans place)" : "") +
            "  ·  Active : " + s.focused + (s.alwaysFloating ? " (application toujours flottante)" : ""));
        this._resizeCheat();
    },

    _refreshCheatKeys() {
        if (!this._cheatKeys) return;
        this._cheatKeys.destroy_all_children();
        const rows = new Map(this._keyRows().map(row => [row.id, row]));
        const scale = this._scale();
        const column = (sections) => {
            const col = new St.BoxLayout({ vertical: true, x_expand: true });
            // Equal columns in wide view; compact space for alternate bindings and long labels.
            const colWidth = this._cheatWide ? Math.min(420 * scale, (this._cheatMonitorWidth - 160) / 2)
                : Math.min(460 * scale, this._cheatMonitorWidth - 120);
            col.set_width(Math.max(1, Math.round(colWidth)));
            for (const [label, ids] of sections) {
                const head = new St.Label({ text: label.toUpperCase() });
                head.set_style("font-size: 11px; font-weight: bold; color: rgb(0,255,204); padding: 10px 0 5px;");
                col.add_child(head);
                for (const [id] of ids) {
                    const row = rows.get(id);
                    const line = new St.BoxLayout({ vertical: false });
                    line.set_style("spacing: 10px; padding: 4px 0;");
                    const stateHint = !row.active ? " (inactif)" : row.partial ? " (partiel)" : "";
                    const key = new St.Label({ text: row.keys + stateHint });
                    key.set_style("font-family: monospace; font-size: 12px; color: rgb(236,240,241);");
                    key.set_width(Math.round(Math.min(colWidth * 0.56, 206 * scale)));
                    this._wrapLabel(key);
                    const action = new St.Label({ text: row.action, x_expand: true });
                    action.set_style("font-size: 13px; color: rgb(186,196,204);");
                    this._wrapLabel(action);
                    line.add_child(key);
                    line.add_child(action);
                    col.add_child(line);
                }
            }
            return col;
        };
        if (this._cheatWide) {
            this._cheatKeys.add_child(column(this.keyGroups.slice(0, 3)));
            this._cheatKeys.add_child(column(this.keyGroups.slice(3)));
        } else {
            this._cheatKeys.add_child(column(this.keyGroups));
        }
        this._resizeCheat();
    },
};
