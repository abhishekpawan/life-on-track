#!/usr/bin/env bash
# Mechanical checks for the failure log rules (docs/logging/logging-spec.md, "Rules for adding a log"). No network, a second or two.
# Run it before committing; the pre-commit hook (.githooks/pre-commit) runs it for you. Exit 1 when a rule is broken.
cd "$(dirname "$0")/.." || exit 1
status=0
# python3, or the py launcher on Windows (where python3 can be the Microsoft Store placeholder); UTF-8 file reads (-X utf8, which -I does not ignore).
py3() { if python3 -c "" >/dev/null 2>&1; then python3 -X utf8 "$@"; else py -3 -X utf8 "$@"; fi; }
fail() { echo "  FAIL: $1"; status=1; }

echo "1. No bare console.warn / console.error (use log.warn / log.error):"
# Only the logger itself (it prints to the dev console). A new file does not belong here: log it instead.
ALLOWED='src/lib/log.ts'
hits=$(grep -rnE "console\.(warn|error)\(" src app --include='*.ts' --include='*.tsx' | grep -vE "^($ALLOWED):")
[ -z "$hits" ] || { echo "$hits" | sed 's/^/    /'; fail "console.warn/error outside the allowed files"; }

echo "2. Old call styles (pass the caught error: log.error(event, message, { error })):"
hits=$(grep -rnE "code: errorCode\(|reason: trimError\(" src app --include='*.ts' --include='*.tsx')
[ -z "$hits" ] || { echo "$hits" | sed 's/^/    /'; fail "use { error } instead of code: errorCode(...) / reason: trimError(...)"; }

echo "3. Event names and messages:"
py3 -I - <<'PY' || status=1
import re, subprocess, sys
files = [f for f in subprocess.check_output(['git', 'ls-files', 'src', 'app'], text=True).split() if re.search(r'\.(ts|tsx)$', f)]
rx = re.compile(r'^[a-z0-9_]+(\.[a-z0-9_]+){1,3}$')
bad = 0
for f in files:
    for i, l in enumerate(open(f).read().split('\n'), 1):
        for m in re.finditer(r"\blog\.(error|warn|info)\(\s*'([^']*)',\s*(['`\"])(.*?)\3", l):
            ev, msg = m.group(2), m.group(4)
            if not rx.match(ev) or len(ev) > 60:
                print(f"    {f}:{i}: event '{ev}' must be area.action.outcome, lower case, 60 characters at most"); bad += 1
            if len(msg) > 200 or '${' in msg:
                print(f"    {f}:{i}: message must be a fixed sentence of 200 characters at most (variable data goes in context)"); bad += 1
sys.exit(1 if bad else 0)
PY
[ $? -eq 0 ] || fail "bad event name or message"

echo "4. The context keys in src/lib/log.ts equal the ones log_event keeps (supabase/migrations):"
py3 -I - <<'PY' || status=1
import glob, re, sys
ts = open('src/lib/log.ts').read()
app = re.search(r"const CONTEXT_KEYS = \[(.*?)\] as const", ts, re.S)
app_keys = set(re.findall(r"'([a-z_]+)'", app.group(1))) if app else set()
sql_keys = None
for path in sorted(glob.glob('supabase/migrations/*.sql')):
    for m in re.finditer(r"WHERE k IN \(([^)]*)\)", open(path, encoding='utf-8').read()):
        sql_keys = set(re.findall(r"'([a-z_]+)'", m.group(1)))   # the newest migration that defines the list wins
if not app_keys or sql_keys is None:
    print("    could not read the key lists (log.ts CONTEXT_KEYS, or the WHERE k IN (...) list in log_event)"); sys.exit(1)
if app_keys != sql_keys:
    print(f"    only in log.ts: {sorted(app_keys - sql_keys)}; only in the database: {sorted(sql_keys - app_keys)}"); sys.exit(1)
PY
[ $? -eq 0 ] || fail "the log context keys differ between the app and the database"

[ "$status" -eq 0 ] && echo "All good." || echo "Problems found (see above). Rules: docs/logging/logging-spec.md, \"Rules for adding a log\"."
exit "$status"
