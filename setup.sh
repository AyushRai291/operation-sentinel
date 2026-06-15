#!/usr/bin/env bash
set -e # Exit immediately if a command fails

echo "==========================================="
echo "🛠️  OPERATION SENTINEL: SETUP"
echo "==========================================="

# 1. Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js is not installed. Please install it to continue."
    exit 1
fi

# 2. Install Project Dependencies
echo "📦 Installing npm packages..."
# Using 'npm install' to ensure all packages in package.json are present
npm install

if [ ! -f .env ]; then
    echo "📋 Creating environment file..."
    touch .env
    echo "REACT_APP_VERSION=1.0.0" > .env
    echo "REACT_APP_SUPABASE_URL=https://maddszwyrdnjcdlaieas.supabase.co" >> .env
    echo "REACT_APP_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." >> .env
    echo "⚠️ Note: Fill in your actual ANON key in the .env file!"
fi

# 4. Final Verification
echo "✅ Setup complete. Ready to run the web server."
echo "==========================================="