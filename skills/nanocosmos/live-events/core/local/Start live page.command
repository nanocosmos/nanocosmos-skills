#!/bin/bash
# Double-click (Mac) or run with bash to start the live page server.
cd "$(dirname "$0")"
export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh" >/dev/null 2>&1
if ! command -v node >/dev/null; then echo "Node.js is not installed. Get it from https://nodejs.org (LTS), then double-click this again."; read -r; exit 1; fi
v=$(node -p 'const [a,b]=process.versions.node.split(".").map(Number); a>22||(a===22&&b>=13)?1:0')
if [ "$v" != "1" ]; then echo "Node.js $(node -v) is too old; this needs 22.13 or newer. Install the LTS from https://nodejs.org"; read -r; exit 1; fi
node --no-warnings server.mjs || { echo; echo "The live page server stopped (see the message above). Press Enter to close."; read -r; }
