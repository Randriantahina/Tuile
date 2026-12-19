# Tuile

Tiling automatique pour Linux Mint Cinnamon (X11). Une fenêtre s'ouvre, elle prend sa place ; elle se ferme, les autres récupèrent l'espace. Cinnamon reste votre bureau.

Dérivé de [MintyWM](https://github.com/leematthewjackson/MintyWM) de Lee Matthew Jackson, sous licence GPL-3.0.

## L'émulateur Android

La fenêtre de l'émulateur est **intouchable** : elle flotte au premier plan et Tuile ne la déplace ni ne la redimensionne jamais. La liste « Fenêtres intouchables » des réglages permet d'en ajouter d'autres (`xprop WM_CLASS` puis clic sur la fenêtre donne sa classe).

Si l'émulateur est intégré à Android Studio, détachez-le : **Settings > Tools > Emulator**, décochez « Launch in the Running Devices tool window ».

## Installation

```bash
git clone git@github.com:Randriantahina/Tuile.git
cd Tuile
./install.sh --enable
```

Le script crée un lien vers le dépôt : ne le déplacez pas ensuite. `./install.sh` seul installe sans activer, `--disable` désactive, `--uninstall` retire tout.

Après un `git pull`, redémarrez Cinnamon (Ctrl+Alt+Échap) pour recharger le code.

## Raccourcis

| Raccourci | Action |
|---|---|
| Super+T | Faire flotter ou tuiler la fenêtre |
| Super+Maj+T | Toujours faire flotter cette application, ou arrêter |
| Super+Ctrl+T | Mettre le tiling en pause, ou reprendre |
| Super+Alt+T | Tiling sur cet espace de travail, oui ou non |
| Super+J | Changer le sens de la découpe |
| Super+Maj+R | Réorganiser |
| Super+Ctrl+flèches | Aller à une fenêtre |
| Super+Ctrl+Maj+flèches | Échanger deux tuiles |
| Super+Ctrl+/ | État et raccourcis |

Un raccourci déjà pris par Cinnamon est laissé à Cinnamon. Tout se change dans **Paramètres système > Extensions > Tuile**.

## En cas de problème

- Retour arrière : `./install.sh --disable`, puis Ctrl+Alt+Échap si besoin.
- Diagnostic : Alt+F2, `lg`, puis `global.tuile.dump()`.
- Erreurs : `grep -i tuile ~/.xsession-errors`.

## Tests

```bash
for t in tests/*.test.js; do node "$t"; done
```

Ils simulent Cinnamon ; ils ne remplacent pas un essai sur le bureau.
