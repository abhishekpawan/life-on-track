#!/usr/bin/env bash
# Icons come from src/components/ui/icons.ts, one file each. An import from the root of 'lucide-react-native' bundles and
# runs all ~3,400 icon modules at start (Metro does not tree-shake). Runs from .githooks/pre-commit.
root="$(git rev-parse --show-toplevel)"
cd "$root" || exit 1
hits="$(git ls-files src app | grep -E '\.(ts|tsx)$' | grep -v '^src/components/ui/icons\.ts$' \
    | xargs grep -nE "from ['\"]lucide-react-native(/icons)?['\"]" 2>/dev/null \
    | grep -vE "import type|export type" || true)"
if [ -n "$hits" ]; then
    echo "check-icons: import icons from src/components/ui/icons.ts, not from lucide-react-native (add new ones there):"
    echo "$hits"
    exit 1
fi
exit 0
