#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

PORT="${TRACE_PORT:-8081}"
SECRETS="$HOME/.config/prep-auth/secrets.env"
LANGUAGES=(python csharp typescript)
JVM_FLAGS=(-Xmx1g -XX:+UseG1GC -XX:ActiveProcessorCount=2 -XX:-UsePerfData)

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

image_name() {
  if [[ "$1" == java ]]; then echo trace-runner; else echo "trace-runner-$1"; fi
}

build_image() {
  local lang="$1"
  shift
  if [[ "$lang" == java ]]; then
    docker build "$@" -t trace-runner runner
  else
    docker build "$@" -t "$(image_name "$lang")" -f "runner/$lang/Dockerfile" runner
  fi
}

sandbox_image() {
  if ! docker info >/dev/null 2>&1; then
    echo "Docker is not running, so the sandbox images were not rebuilt and code will not run. Start Docker, then run ./trace.sh docker." >&2
    return
  fi
  local lang
  for lang in java "${LANGUAGES[@]}"; do
    if build_image "$lang" -q >/dev/null; then
      echo "Built the $(image_name "$lang") sandbox image."
    else
      echo "Could not build the $(image_name "$lang") sandbox image, so $lang code will not run. Run ./trace.sh docker to see why." >&2
    fi
  done
}

missing_image() {
  docker info >/dev/null 2>&1 || return 1
  local lang
  for lang in java "${LANGUAGES[@]}"; do
    docker image inspect "$(image_name "$lang")" >/dev/null 2>&1 || return 0
  done
  return 1
}

# sandbox_run <language> [docker options] -- <runner arguments>
sandbox_run() {
  local lang="$1" options=()
  shift
  while [[ $# -gt 0 && "$1" != "--" ]]; do
    options+=("$1")
    shift
  done
  shift
  docker run --rm --network none --user 10001:10001 --memory 3g --memory-swap 3g --cpus 2 --pids-limit 256 \
    --read-only --tmpfs /tmp:rw,exec,size=512m,mode=1777 --cap-drop ALL --security-opt no-new-privileges \
    -v "$PWD/content/problems:/content:ro" ${options[@]+"${options[@]}"} --entrypoint java "$(image_name "$lang")" \
    "${JVM_FLAGS[@]}" -jar /opt/trace/runner.jar "$@"
}

build() {
  echo "Building the runner and the server…"
  ./gradlew -q :runner:jar :backend:bootJar
  sandbox_image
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
  elif missing_image; then
    ./gradlew -q :runner:jar
    sandbox_image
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
  local lang
  for lang in java "${LANGUAGES[@]}"; do
    build_image "$lang"
    echo "Built the $(image_name "$lang") sandbox image."
  done
}

reference_file() {
  case "$1" in
    python) echo solution.py ;;
    csharp) echo Solution.cs ;;
    typescript) echo solution.ts ;;
  esac
}

verify_language() {
  local lang="$1" dir found=()
  shift
  for dir in "$@"; do
    [[ -f "$dir$(reference_file "$lang")" || -d "$dir$lang" ]] && found+=("$(basename "$dir")")
  done
  [[ ${#found[@]} -eq 0 ]] && return 0
  if ! docker info >/dev/null 2>&1; then
    echo "Docker is not running, so the $lang versions of ${#found[@]} problems were not verified. Start Docker and run verify again." >&2
    return 1
  fi
  build_image "$lang" -q >/dev/null || { echo "Could not build $(image_name "$lang"). Run ./trace.sh docker to see why." >&2; return 1; }
  local failed=0 name
  for name in "${found[@]}"; do
    sandbox_run "$lang" -- verify "/content/$name" --language "$lang" || failed=1
  done
  return "$failed"
}

verify() {
  local slug="${1:-}"
  ./gradlew -q :runner:jar
  local dirs=(content/problems/*/)
  [[ -n "$slug" ]] && dirs=("content/problems/$slug/")
  local failed=0 lang
  for dir in "${dirs[@]}"; do
    "$(java_bin)" -jar runner/build/libs/runner.jar verify "${dir%/}" || failed=1
  done
  for lang in "${LANGUAGES[@]}"; do
    verify_language "$lang" "${dirs[@]}" || failed=1
  done
  frontend_deps
  (cd frontend && SLUG="$slug" npx vitest run src/viz/content.test.ts) || failed=1
  return "$failed"
}

check() {
  local slug="$1" file="$2" lang=java
  [[ -n "$slug" && -f "$file" ]] || { echo "Usage: ./trace.sh check <slug> <solution file>" >&2; return 2; }
  ./gradlew -q :runner:jar
  case "$file" in
    *.py) lang=python ;;
    *.cs) lang=csharp ;;
    *.ts) lang=typescript ;;
    *.java) "$(java_bin)" -jar runner/build/libs/runner.jar check "content/problems/$slug" "$file"; return ;;
  esac
  build_image "$lang" -q >/dev/null
  local abs
  abs="$(cd "$(dirname "$file")" && pwd)/$(basename "$file")"
  sandbox_run "$lang" -v "$abs:/check/$(basename "$file"):ro" -- check "/content/$slug" "/check/$(basename "$file")"
}

case "${1:-start}" in
  start) start ;;
  build) build ;;
  dev) dev ;;
  docker) docker_image ;;
  verify) verify "${2:-}" ;;
  check) check "${2:-}" "${3:-}" ;;
  test) ./gradlew test && (frontend_deps && cd frontend && npm test) ;;
  *)
    cat <<'USAGE'
Usage: ./trace.sh [command]

  start          build if needed, then run Trace on http://127.0.0.1:8081/practice/ (default)
  build          rebuild the runner, server and web app (run after adding problems)
  dev            server + Vite dev server with hot reload on http://localhost:5173/practice/
  docker         build the sandbox images that submitted code runs in, one per language (build does this too)
  verify [slug]  check problem content: reference solutions in every language, tests and animations
  check <slug> <file>
                 judge one solution file (.java, .py, .cs or .ts) against a problem's full test set
  test           run all unit tests

Set TRACE_PORT to use another port.
USAGE
    ;;
esac
