#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ ! -d ios/App ]]; then
  npx cap add ios
fi

npx cap sync ios
node scripts/wire-native.mjs
if command -v bundle >/dev/null 2>&1 && [[ -f Gemfile ]]; then
  bundle exec ruby scripts/configure-ios.rb
else
  ruby scripts/configure-ios.rb
fi
