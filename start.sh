#!/bin/bash

echo "==================================="
echo "1 Million Checkboxes - Startup"
echo "==================================="
echo ""

# Check if Redis is running
echo "Checking Redis connection..."
if ! redis-cli ping 2>/dev/null | grep -q PONG; then
    echo "❌ Redis is NOT running on localhost:6379"
    echo ""
    echo "📋 QUICK FIX - Choose ONE option:"
    echo ""
    echo "Option 1 - Windows (Using WSL):"
    echo "  1. Open PowerShell as Admin"
    echo "  2. Run: wsl --install -d Ubuntu"
    echo "  3. In WSL: sudo apt-get update && sudo apt-get install redis-server"
    echo "  4. In WSL: redis-server"
    echo ""
    echo "Option 2 - Direct Windows:"
    echo "  1. Download: https://github.com/microsoftarchive/redis/releases/download/win-3.2.100/Redis-x64-3.2.100.zip"
    echo "  2. Extract to C:\\Redis"
    echo "  3. Run: C:\\Redis\\redis-server.exe"
    echo ""
    echo "Option 3 - Using Docker:"
    echo "  1. Install Docker Desktop"
    echo "  2. Run: docker run -d -p 6379:6379 redis:latest"
    echo ""
    echo "Once Redis is running, come back and run this script again!"
    echo ""
    exit 1
fi

echo "✅ Redis is running!"
echo ""
echo "Starting Node.js server on http://localhost:3000"
echo ""

cd "$(dirname "$0")"
node backend/server.js
