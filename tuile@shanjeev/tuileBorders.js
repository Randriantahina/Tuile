// Tuile : bordures colorées.
// Dérivé de MintyWM, Copyright (C) 2026 Lee Matthew Jackson.
// SPDX-License-Identifier: GPL-3.0-or-later

const St = imports.gi.St;

// Méthodes ajoutées à la classe principale.
var Borders = {
    _scale() {
        const s = global.ui_scale;
        return (typeof s === "number" && s > 0) ? s : 1;
    },

    _borderState(win) {
        if (!this._config.borders) return { focus: false, float: false };
        const ws = global.workspace_manager.get_active_workspace();
        if (!this._tilingHere(ws)) return { focus: false, float: false };
        if (!this._navigable(win, ws) || win.is_fullscreen()) return { focus: false, float: false };
        const floating = this._floating.has(win) || this._overflow.has(win);
        const focused = win === global.display.focus_window;
        return { float: floating, focus: focused && (floating || this._eligible(win, ws)) };
    },

    // Cheap test before the full refresh: could this window show a border at all?
    _mayHaveBorder(win) {
        const e = this._borders.get(win);
        return (e && e.shown) || win === global.display.focus_window ||
            this._floating.has(win) || this._overflow.has(win);
    },

    _makeBorder(win, parent) {
        const box = new St.Widget({ reactive: false, can_focus: false, track_hover: false });
        box.hide();
        parent.add_child(box);
        const e = { box, parent, sig: "", style: "", shown: false };
        this._borders.set(win, e);
        return e;
    },

    _dropBorder(win) {
        const e = this._borders.get(win);
        if (!e) return;
        try { e.box.destroy(); } catch (err) {}
        this._borders.delete(win);
    },

    // Each corner of the border, in CSS order (top-left, top-right, bottom-right,
    // bottom-left). The border sits one border width outside the window, so its curve is
    // the window's corner plus that width. A 0 corner stays square.
    _cornerRadii(bw, sc) {
        const r = (v) => {
            const c = Math.max(0, Number(v) || 0);
            return c > 0 ? Math.round(c * sc) + bw : 0;
        };
        if (!this._config.cornerEach) {
            const all = r(this._config.cornerRadius);
            return [all, all, all, all];
        }
        return [r(this._config.radiusTopLeft), r(this._config.radiusTopRight),
                r(this._config.radiusBottomRight), r(this._config.radiusBottomLeft)];
    },

    // Focused (tiled or floating): focus colour. Floating but not focused: float colour.
    _borderStyle(st, bw, sc) {
        const line = st.focus ? this._config.focusColor : this._config.floatColor;
        const radius = this._cornerRadii(bw, sc).map((v) => v + "px").join(" ");
        return "border: " + bw + "px solid " + line + "; border-radius: " + radius +
            "; background-color: transparent;";
    },

    _refreshBorders() {
        for (const win of this._order) this._refreshBorder(win);
    },

    _refreshBorder(win) {
        if (!this._known.has(win)) return;
        try {
            const st = this._borderState(win);
            let e = this._borders.get(win);
            if (!st.focus && !st.float) {
                if (e && e.shown) {
                    e.box.hide();
                    e.shown = false;
                    e.sig = "";
                }
                return;
            }
            const wa = win.get_compositor_private();
            if (!wa) return;
            if (e && e.parent !== wa) {
                this._dropBorder(win);
                e = null;
            }
            if (!e) e = this._makeBorder(win, wa);

            const f = win.get_frame_rect();
            let ox, oy;
            try {
                const b = win.get_buffer_rect();
                ox = f.x - b.x;
                oy = f.y - b.y;
            } catch (err) {
                ox = f.x - wa.x;
                oy = f.y - wa.y;
            }
            const sc = this._scale();
            const sig = [st.focus ? 1 : 0, st.float ? 1 : 0, f.width, f.height, ox, oy, sc].join(",");
            if (e.shown && e.sig === sig) return;   // nothing changed; leave the actor alone
            e.sig = sig;
            e.shown = true;

            const bw = Math.max(1, Math.round(this._config.borderWidth * sc));
            const style = this._borderStyle(st, bw, sc);
            if (style !== e.style) {
                e.style = style;
                e.box.set_style(style);
            }
            // The box is bigger than the window by one border width all round, so the
            // line sits outside the window and the window's own pixels stay untouched.
            e.box.set_size(f.width + 2 * bw, f.height + 2 * bw);
            e.box.set_position(ox - bw, oy - bw);
            e.box.show();
        } catch (e) {
            global.logError(e);
        }
    },
};
