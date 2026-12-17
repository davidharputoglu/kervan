#!/usr/bin/env node
// Construit un installateur autonome Kervan-<version>-linux-x64.sh
// à partir de l'archive tar.gz produite par electron-builder.
// L'utilisateur lance : sh Kervan-1.0.0-linux-x64.sh
// Le script installe le jeu dans ~/.local/share/kervan, crée un lanceur
// ~/.local/bin/kervan, une entrée de menu et un raccourci sur le bureau.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const version = pkg.version;
const releaseDir = path.join(root, 'release');

function findTarball() {
  if (!fs.existsSync(releaseDir)) return null;
  const files = fs.readdirSync(releaseDir).filter((f) => f.endsWith('.tar.gz'));
  const preferred = files.find((f) => f.includes(version) && f.includes('linux'));
  return preferred || files[0] || null;
}

const tarName = findTarball();
if (!tarName) {
  console.error('Archive tar.gz introuvable dans release/. Lancez d’abord : npm run dist:linux');
  process.exit(1);
}
const tarPath = path.join(releaseDir, tarName);
// Dossier racine à l'intérieur de l'archive (ex. kervan-1.0.0)
let topDir = '';
try {
  topDir = execFileSync('tar', ['-tzf', tarPath], { encoding: 'utf8' }).split('\n')[0].split('/')[0];
} catch {
  topDir = '';
}

const iconB64 = fs.readFileSync(path.join(root, 'build', 'icon.png')).toString('base64');

const header = `#!/usr/bin/env bash
# ============================================================================
#  Kervan ${version} — Installateur Linux (Debian/Ubuntu, Fedora/RHEL, Arch…)
#  Archive autonome : ce fichier contient l'application complète (Electron).
#
#  Usage :
#    bash ${'Kervan-' + version + '-linux-x64.sh'}              installe le jeu
#    bash ${'Kervan-' + version + '-linux-x64.sh'} --uninstall  désinstalle le jeu
#    bash ${'Kervan-' + version + '-linux-x64.sh'} --no-shortcut installe sans raccourci bureau
#
#  Installation : ~/.local/share/kervan + lanceur ~/.local/bin/kervan
#  Aucun droit administrateur n'est nécessaire.
# ============================================================================
set -euo pipefail

APP_NAME="Kervan"
VERSION="${version}"
ICON_B64="${iconB64}"
INSTALL_DIR="\${KERVAN_HOME:-$HOME/.local/share/kervan}"
BIN_DIR="$HOME/.local/bin"
APPS_DIR="$HOME/.local/share/applications"
DESKTOP_DIR="$(command -v xdg-user-dir >/dev/null 2>&1 && xdg-user-dir DESKTOP 2>/dev/null || echo "$HOME/Desktop")"
NO_SHORTCUT=0

for arg in "$@"; do
  case "$arg" in
    --uninstall)
      rm -rf "$INSTALL_DIR"
      rm -f "$BIN_DIR/kervan" "$APPS_DIR/kervan.desktop" "$DESKTOP_DIR/Kervan.desktop"
      echo "Kervan a été désinstallé."
      exit 0
      ;;
    --no-shortcut) NO_SHORTCUT=1 ;;
    --help|-h)
      sed -n '2,16p' "$0" | sed 's/^# \\{0,1\\}//'
      exit 0
      ;;
    *)
      echo "Option inconnue : $arg (utilisez --help)" >&2
      exit 1
      ;;
  esac
done

if [ "$(uname -s)" != "Linux" ]; then
  echo "Cet installateur est prévu pour Linux." >&2
  exit 1
fi

TMP_DIR="$(mktemp -d "\${TMPDIR:-/tmp}/kervan-install.XXXXXX")"
cleanup() { rm -rf "$TMP_DIR"; }
trap cleanup EXIT

echo "Installation de Kervan \${VERSION}…"
ARCHIVE_LINE=$(awk '/^__KERVAN_ARCHIVE_BELOW__$/ { print NR + 1; exit 0 }' "$0")
tail -n +"\${ARCHIVE_LINE}" "$0" | tar -xzf - -C "$TMP_DIR"

SRC_DIR="$TMP_DIR"
if [ -n "${topDir}" ] && [ -d "$TMP_DIR/${topDir}" ]; then
  SRC_DIR="$TMP_DIR/${topDir}"
fi
if [ ! -x "$SRC_DIR/kervan" ]; then
  echo "Archive invalide : binaire kervan introuvable." >&2
  exit 1
fi

rm -rf "$INSTALL_DIR"
mkdir -p "$INSTALL_DIR" "$BIN_DIR" "$APPS_DIR"
cp -a "$SRC_DIR/." "$INSTALL_DIR/"
chmod +x "$INSTALL_DIR/kervan"
# Icône de l'application (PNG 512x512 encodée en base64 dans ce script)
printf '%s' "$ICON_B64" | base64 -d > "$INSTALL_DIR/icon.png" 2>/dev/null || true
chmod 644 "$INSTALL_DIR/icon.png" 2>/dev/null || true
# Autorise le bac à sable Chromium (chrome-sandbox a besoin du bit setuid quand il est présent)
if [ -f "$INSTALL_DIR/chrome-sandbox" ]; then
  chmod 4755 "$INSTALL_DIR/chrome-sandbox" 2>/dev/null || true
fi

cat > "$BIN_DIR/kervan" <<'LAUNCHER'
#!/usr/bin/env bash
# Lanceur Kervan
DIR="$HOME/.local/share/kervan"
if [ -n "\${KERVAN_HOME:-}" ]; then DIR="$KERVAN_HOME"; fi
# Complète les bibliothèques système manquantes signalées par Electron sur certaines distributions
export ELECTRON_DISABLE_SECURITY_WARNINGS=true
exec "$DIR/kervan" --no-sandbox "$@"
LAUNCHER
chmod +x "$BIN_DIR/kervan"

cat > "$APPS_DIR/kervan.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=Kervan
Comment=Simulateur de transport & logistique
Exec=$BIN_DIR/kervan
Icon=$INSTALL_DIR/icon.png
Terminal=false
Categories=Game;Simulation;
StartupWMClass=Kervan
DESKTOP
chmod +x "$APPS_DIR/kervan.desktop"
if [ "$NO_SHORTCUT" -eq 0 ] && [ -d "$DESKTOP_DIR" ]; then
  cp "$APPS_DIR/kervan.desktop" "$DESKTOP_DIR/Kervan.desktop"
  chmod +x "$DESKTOP_DIR/Kervan.desktop"
fi
if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true
fi

echo ""
echo "Kervan \${VERSION} est installé."
echo "  Lancer          : kervan   (ou $BIN_DIR/kervan)"
echo "  Menu applicatif : Kervan"
echo "  Dossier         : $INSTALL_DIR"
echo "  Désinstaller    : bash \\"$0\\" --uninstall"
case ":$PATH:" in
  *":$BIN_DIR:"*) ;;
  *) echo "  Note : $BIN_DIR n'est pas dans votre PATH. Ajoutez-le ou utilisez le lanceur complet." ;;
esac
exit 0
__KERVAN_ARCHIVE_BELOW__
`;

const outName = `Kervan-${version}-linux-x64.sh`;
const outPath = path.join(releaseDir, outName);
const ws = fs.createWriteStream(outPath, { mode: 0o755 });
ws.write(header);
ws.write(fs.readFileSync(tarPath));
ws.end(() => {
  fs.chmodSync(outPath, 0o755);
  console.log(`Installateur créé : release/${outName} (${(fs.statSync(outPath).size / 1024 / 1024).toFixed(1)} Mo, archive ${tarName}, dossier racine « ${topDir || '—'} »)`);
});
ws.on('error', (e) => {
  console.error(e);
  process.exit(1);
});
