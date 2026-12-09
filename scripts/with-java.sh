#!/usr/bin/env bash
# Runs a command with the JDK the backend needs (<java.version> of backend/pom.xml).
#   scripts/with-java.sh ./mvnw verify
#
# Looks for that JDK in JAVA_HOME, on the PATH, in SDKMAN and in /usr/lib/jvm. If none is found,
# installs SDKMAN (https://sdkman.io) when it is missing, then Eclipse Temurin through it, in
# ~/.sdkman: no sudo, nothing else on the system changes. The command then runs with JAVA_HOME
# set, whatever the terminal had (a terminal opened before the install doesn't know the JDK).
set -eo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
required="$(sed -n 's:.*<java.version>\(.*\)</java.version>.*:\1:p' "$root/backend/pom.xml" | head -1)"

# Major version of the JDK in $1 ("25" for 25.0.1), empty when it isn't a JDK.
major_of() {
  [ -x "$1/bin/java" ] && [ -x "$1/bin/javac" ] || return 0
  "$1/bin/java" -version 2>&1 | head -1 | sed -nE 's/.*version "([0-9]+).*/\1/p'
}

find_jdk() {
  local candidates=()
  [ -n "${JAVA_HOME:-}" ] && candidates+=("$JAVA_HOME")
  if command -v javac >/dev/null 2>&1; then
    candidates+=("$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")")
  fi
  candidates+=("$HOME"/.sdkman/candidates/java/* /usr/lib/jvm/*)
  for dir in "${candidates[@]}"; do
    if [ "$(major_of "$dir")" = "$required" ]; then
      echo "$dir"
      return 0
    fi
  done
  return 1
}

install_jdk() {
  echo "JDK $required not found: installing it with SDKMAN (in ~/.sdkman, once)." >&2
  if [ ! -s "$HOME/.sdkman/bin/sdkman-init.sh" ]; then
    curl -fsSL "https://get.sdkman.io" | bash >&2
  fi
  # SDKMAN's functions use unset variables and non-zero statuses: relax the shell options.
  set +eo pipefail
  # shellcheck disable=SC1091
  source "$HOME/.sdkman/bin/sdkman-init.sh"
  sdkman_auto_answer=true
  local version
  version="$(sdk list java | grep -oE "\b${required}(\.[0-9]+)*(\+[0-9]+)?-tem\b" | head -1)"
  if [ -z "$version" ]; then
    echo "SDKMAN offers no Temurin $required build. Install a JDK $required yourself, then try again." >&2
    exit 1
  fi
  sdk install java "$version" >&2 </dev/null
  set -eo pipefail
}

if ! jdk="$(find_jdk)"; then
  install_jdk
  jdk="$(find_jdk)" || { echo "JDK $required still not found after the install." >&2; exit 1; }
fi

export JAVA_HOME="$jdk"
export PATH="$JAVA_HOME/bin:$PATH"
exec "$@"
