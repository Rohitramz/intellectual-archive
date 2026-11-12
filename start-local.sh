#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node -e "const [a,b]=process.versions.node.split('.').map(Number); if(a<20 || (a===20 && b<9)){console.error('Node.js 20.9 or later is required. Current version: '+process.version);process.exit(1)}"
if [ ! -d node_modules ]; then npm install; fi
npm run dev
