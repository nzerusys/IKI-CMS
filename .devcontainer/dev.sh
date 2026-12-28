#!/usr/bin/env bash
set -u

WORKSPACE="${WORKSPACE_FOLDER:-/workspaces/IKI-CMS}"
BACKEND="$WORKSPACE/backend"
FRONTEND="$WORKSPACE/frontend"

# ─────────────────────────────────────────────────────────────
# Django
# ─────────────────────────────────────────────────────────────
if curl -sf -o /dev/null http://localhost:8000/admin/login/; then
    echo "→ Django already running on :8000"
else
    echo "→ Applying migrations and starting Django…"
    cd "$BACKEND" || { echo "✗ backend/ not found"; exit 1; }
    python manage.py migrate --noinput 2>&1 | tail -3
    nohup python manage.py runserver 0.0.0.0:8000 > /tmp/django.log 2>&1 &
fi

# ─────────────────────────────────────────────────────────────
# Next.js
# ─────────────────────────────────────────────────────────────
if [ ! -f "$FRONTEND/package.json" ]; then
    echo "→ Frontend not yet created — skipping Next.js startup."
    exit 0
fi

if [ ! -d "$FRONTEND/node_modules" ]; then
    echo "→ Installing Next.js dependencies…"
    ( cd "$FRONTEND" && npm install --no-audit --no-fund )
fi

if curl -sf -o /dev/null http://localhost:3000/; then
    echo "→ Next.js already running on :3000"
else
    echo "→ Starting Next.js…"
    ( cd "$FRONTEND" && nohup npm run dev > /tmp/next.log 2>&1 & )
fi