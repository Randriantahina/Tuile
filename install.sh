#!/usr/bin/env bash
# Installe Tuile pour l'utilisateur courant (aucun sudo).
#   ./install.sh              crée le lien vers l'extension
#   ./install.sh --enable     installe puis active
#   ./install.sh --disable    désactive
#   ./install.sh --uninstall  désactive et retire le lien
set -euo pipefail

UUID="tuile@shanjeev"
SRC="$(cd -- "$(dirname -- "$(readlink -f -- "${BASH_SOURCE[0]}")")" && pwd)/$UUID"
DEST="${XDG_DATA_HOME:-$HOME/.local/share}/cinnamon/extensions/$UUID"

die() { echo "Erreur : $*" >&2; exit 1; }

# Ajoute ou retire Tuile de la liste, sans toucher aux autres extensions.
set_enabled() {
    local current new
    current="$(gsettings get org.cinnamon enabled-extensions)"
    new="$(python3 -I -c '
import ast, sys
current, uuid, on = sys.argv[1], sys.argv[2], sys.argv[3] == "on"
items = [x for x in ast.literal_eval(current.replace("@as ", "")) if x != uuid]
print(items + [uuid] if on else items)
' "$current" "$UUID" "$1")"
    gsettings set org.cinnamon enabled-extensions "$new"
}

check_session() {
    [[ "${XDG_CURRENT_DESKTOP:-}" == *Cinnamon* ]] || die "cette session n'est pas Cinnamon."
    [[ "${XDG_SESSION_TYPE:-}" == "x11" ]] || die "Tuile nécessite une session X11 (pas Wayland)."
}

link() {
    check_session
    [[ -f "$SRC/metadata.json" ]] || die "dossier introuvable : $SRC"
    if [[ -e "$DEST" && ! -L "$DEST" ]]; then
        die "$DEST existe déjà et n'est pas un lien ; déplacez-le d'abord."
    fi
    mkdir -p "$(dirname "$DEST")"
    ln -sfn "$SRC" "$DEST"
    echo "Tuile installée : $DEST -> $SRC"
}

case "${1:-}" in
    "")
        link
        echo "Pour l'activer : ./install.sh --enable (ou Paramètres système > Extensions)." ;;
    --enable)
        link; set_enabled on
        echo "Tuile activée. Pour revenir en arrière : ./install.sh --disable" ;;
    --disable)
        set_enabled off; echo "Tuile désactivée." ;;
    --uninstall)
        set_enabled off
        if [[ -L "$DEST" ]]; then rm -- "$DEST"; fi
        echo "Tuile désinstallée." ;;
    *)
        die "option inconnue : $1 (--enable, --disable, --uninstall)" ;;
esac
