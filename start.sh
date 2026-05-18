#!/bin/bash

# Kill any existing uvicorn processes on port 8000/8080 if needed, or just let them run.
# We'll use 8080 for backend as we know 8000 might be auto-running elsewhere in this workspace.

echo "🚀 Starting Backend (Python FastAPI) on port 8000..."
cd "$(dirname "$0")/backend"
./venv/bin/python3 -m uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!

echo "🚀 Starting Frontend (Next.js) on port 3000..."
cd "../frontend"
npm run dev &
FRONTEND_PID=$!

echo "✅ Both servers are running in the background!"
echo "   - Backend: http://localhost:8000"
echo "   - Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop both servers."

# Trap Ctrl+C to kill both background processes
trap "kill $BACKEND_PID $FRONTEND_PID; exit" INT

wait
