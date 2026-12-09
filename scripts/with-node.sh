#!/usr/bin/env bash
# Runs a command with the Node version the player app needs (app/.node-version).
#   scripts/with-node.sh npm run web
#
# Uses the `node` of the PATH when it has that major version. Otherwise switches with nvm or fnm,
# whichever is installed, installing that Node version through it when missing. With neither,
# installs nvm (https://github.com/nvm-sh/nvm) in ~/.nvm first: no sudo. Windows' Node, reachable
# from WSL under /mnt/c, is never used: too slow and unreliable for Expo on the Linux filesystem.
set -eo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
required="$(tr -d '[:space:]v' <"$root/app/.node-version")"
nvm_version="v0.40.3"

has_required_node() {
  local node
  node="$(command -v node 2>/dev/null)" || return 1
  case "$node" in /mnt/*) return 1 ;; esac
  [ "$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null)" = "$required" ]
}

if ! has_required_node; then
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  if [ ! -s "$NVM_DIR/nvm.sh" ] && ! command -v fnm >/dev/null 2>&1; then
    echo "Neither nvm nor fnm found: installing nvm $nvm_version (in ~/.nvm, once)." >&2
    curl -fsSL "https://raw.githubusercontent.com/nvm-sh/nvm/$nvm_version/install.sh" | bash >&2
  fi
  # nvm's and fnm's functions use unset variables and non-zero statuses: relax the shell options.
  set +eo pipefail
  if [ -s "$NVM_DIR/nvm.sh" ]; then
    # shellcheck disable=SC1091
    source "$NVM_DIR/nvm.sh" --no-use
    nvm install "$required" >&2 || exit 1
  else
    eval "$(fnm env)"
    fnm use --install-if-missing "$required" >&2 || exit 1
  fi
  set -eo pipefail
  has_required_node || { echo "Node $required still not found after the install." >&2; exit 1; }
fi

exec "$@"
