#!/usr/bin/env bash
set -e

echo "==========================================="
echo "🛠️  OPERATION SENTINEL: SETUP"
echo "==========================================="

if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js is not installed. Please install it to continue."
    exit 1
fi

echo "📦 Installing frontend packages..."
npm install
echo "📦 Installing backend packages..."
npm install --prefix server

if [ ! -f .env ]; then
    echo "📋 Creating environment file..."
    cp .env.example .env
fi

if [ ! -f server/.env ]; then
    echo "📋 Creating backend environment file..."
    cp server/.env.example server/.env
fi

echo "✅ Setup complete. Configure server/.env, then run npm run dev:api and npm run dev in separate terminals."
echo "==========================================="
