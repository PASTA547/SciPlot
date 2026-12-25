#!/bin/sh
# Local macOS/Linux build. No sudo, system package installation or publishing.
set -eu
cd "$(dirname "$0")/.."
case "$(uname -s)" in
  Darwin) tools="codesign hdiutil" ;;
  Linux) tools="dpkg-deb objdump" ;;
  *) echo "Run this script on macOS or Linux." >&2; exit 1 ;;
esac
for tool in node npm $tools; do
  command -v "$tool" >/dev/null || { echo "Missing tool: $tool" >&2; exit 1; }
done
node -e 'const [major, minor] = process.versions.node.split(".").map(Number); if(major < 22 || (major === 22 && minor < 12)) throw Error("Node.js 22.12+ required")'
if [ ! -x .venv/bin/python ]; then
  if command -v python3.11 >/dev/null; then py=python3.11; else py=python3; fi
  "$py" -c 'import sys; assert sys.version_info[:2] == (3, 11), "Install Python 3.11 first"'
  "$py" -m venv .venv
fi
.venv/bin/python -m pip install -r packaging/requirements.txt
.venv/bin/python packaging/models.py --download
npm ci
npm run build
echo "Packages are in dist/. To run tests in a desktop session: npm run test:desktop"
