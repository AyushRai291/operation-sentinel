#!/usr/bin/env bash
set -e

echo "==========================================="
echo "🚀 OPERATION SENTINEL: STARTING"
echo "==========================================="

# 1. Check if node_modules exists (safety check)
if [ ! -d "node_modules" ]; then
    echo "⚠️  node_modules not found. Running setup first..."
    ./setup.sh
fi

# 2. Start the application
# For a standard React app, this uses react-scripts
echo "🌐 Launching Dashboard..."
echo "📍 Access URL: http://localhost:3000"
echo "-------------------------------------------"

npm start