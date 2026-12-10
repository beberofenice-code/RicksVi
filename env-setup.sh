#!/usr/bin/env bash
set -euo pipefail

echo "=== RicksVi 3D Shorts Environment Setup ==="
node -v
python3 --version
ffmpeg -version | head -n 1

echo "Installing Node.js / Remotion / Three.js dependencies..."
npm install --no-audit --no-fund

echo "Building articulated SVG cast rigs for all 10 RicksVi characters..."
python3 scripts/build_cast_rigs.py

echo "Verifying Python audio/QA libraries (numpy, scipy, pillow)..."
python3 -c "import numpy, scipy, PIL; print('Python libs OK')"

echo "Running TypeScript strict typecheck..."
npm run typecheck

echo "=== Setup complete! Run 'npm run stills:verify' to render 3D verification stills. ==="
