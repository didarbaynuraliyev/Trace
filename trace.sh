#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

PORT="${TRACE_PORT:-8080}"
SECRETS="$HOME/.config/prep-auth/secrets.env"

client_secret() {
  if [[ -f "$SECRETS" ]]; then
    local line
    line="$(grep '^TRACE_CLIENT_SECRET=' "$SECRETS" || true)"
    echo "${line#TRACE_CLIENT_SECRET=}"
  else
    echo "Sign-in is not set up yet: run ../Accounts/accounts.sh once. Trace works without it." >&2
  fi
}

java_bin() {
  if [[ -x /usr/libexec/java_home ]] && home="$(/usr/libexec/java_home -v 21 2>/dev/null)"; then
    echo "$home/bin/java"
  else
    echo java
  fi
}

frontend_deps() {
  if [[ ! -d frontend/node_modules ]]; then
    (cd frontend && npm install --no-audit --no-fund)
  fi
}

build() {
  echo "Building the runner and the server…"
  ./gradlew -q :runner:jar :backend:bootJar
  echo "Building the web app…"
  frontend_deps
  (cd frontend && npm run build --silent)
}

stale() {
  [[ ! -f backend/build/libs/trace.jar || ! -f runner/build/libs/runner.jar || ! -f frontend/dist/index.html ]] && return 0
  [[ -n "$(find content frontend/src frontend/index.html runner/src backend/src -type f -newer frontend/dist/index.html -print -quit 2>/dev/null)" ]]
}

start() {
  if stale; then
    echo "Code or content changed since the last build."
    build
  fi
  echo "Trace is starting at http://127.0.0.1:${PORT}/practice/ (in Hone: http://localhost:5190/practice/)"
  TRACE_CLIENT_SECRET="$(client_secret)" TRACE_PORT="$PORT" TRACE_HOME="$PWD" exec "$(java_bin)" -jar backend/build/libs/trace.jar
}

dev() {
  frontend_deps
  ./gradlew -q :runner:jar
  TRACE_CLIENT_SECRET="$(client_secret)" TRACE_PORT="$PORT" ./gradlew -q :backend:bootRun &
  trap 'kill %1 2>/dev/null || true' EXIT
  (cd frontend && TRACE_PORT="$PORT" npm run dev)
}

docker_image() {
  ./gradlew -q :runner:jar
  docker build -t trace-runner runner
  echo "Built the trace-runner image. Restart Trace and it will run code inside Docker."
}

verify() {
  local slug="${1:-}"
  ./gradlew -q :runner:jar
  local dirs=(content/problems/*/)
  [[ -n "$slug" ]] && dirs=("content/problems/$slug/")
  local failed=0
  for dir in "${dirs[@]}"; do
    "$(java_bin)" -jar runner/build/libs/runner.jar verify "${dir%/}" || failed=1
  done
  frontend_deps
  (cd frontend && SLUG="$slug" npx vitest run src/viz/content.test.ts) || failed=1
  return "$failed"
}

case "${1:-start}" in
  start) start ;;
  build) build ;;
  dev) dev ;;
  docker) docker_image ;;
  verify) verify "${2:-}" ;;
  test) ./gradlew test && (frontend_deps && cd frontend && npm test) ;;
  *)
    cat <<'USAGE'
Usage: ./trace.sh [command]

  start          build if needed, then run Trace on http://127.0.0.1:8080/practice/ (default)
  build          rebuild the runner, server and web app (run after adding problems)
  dev            server + Vite dev server with hot reload on http://localhost:5173/practice/
  docker         build the sandbox image so code runs inside Docker instead of the local JDK
  verify [slug]  check problem content: reference solutions, tests and animations
  test           run all unit tests

Set TRACE_PORT to use another port.
USAGE
    ;;
esac
