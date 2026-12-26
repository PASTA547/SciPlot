#!/bin/sh
# Run in a Python 3.11 build environment with packaging/requirements.txt installed.
set -eu
cd "$(dirname "$0")/.."
case "$(uname -s)" in
  Darwin) tools="codesign hdiutil" ;;
  Linux) tools="dpkg-deb" ;;
  *) echo "Build on macOS or Linux." >&2; exit 1 ;;
esac
for tool in cargo npm python $tools; do
  command -v "$tool" >/dev/null || { echo "Missing: $tool" >&2; exit 1; }
done
npm ci --omit=dev --ignore-scripts
python packaging/models.py --download
python -m PyInstaller --clean --distpath .build/frozen --workpath .build/temp \
  --specpath .build --noconfirm --noupx --onedir -n SciPlotEngine --collect-all ctranslate2 \
  --collect-all sentencepiece --exclude-module pytest desktop_engine.py
python packaging/preview.py ui
cargo test --release --locked --manifest-path src-tauri/Cargo.toml
PYTHONPATH="$PWD" python tests/prepare_desktop.py
cargo build --release --locked --manifest-path src-tauri/Cargo.toml --features native-qa
python packaging/preview.py stage
if [ "$(uname -s)" = Linux ] && [ -z "${DISPLAY:-}" ]; then
  dbus-run-session -- xvfb-run -a -s "-screen 0 1920x1080x24" python tests/preview-smoke.py
else
  python tests/preview-smoke.py
fi
cargo build --release --locked --manifest-path src-tauri/Cargo.toml
SCIPLOT_RELEASE_BUILD=1 python packaging/preview.py stage
python packaging/preview_unix.py
