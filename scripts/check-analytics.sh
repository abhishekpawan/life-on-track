#!/usr/bin/env bash
# Mechanical checks for the product analytics rules (docs/analytics/analytics-spec.md, "Rules for adding an event").
# No network, a second or two. Run it before committing; the pre-commit hook (.githooks/pre-commit) runs it for you.
# Exit 1 when a rule is broken. What it cannot judge (is the event worth having, is the call outside render) stays a review job.
cd "$(dirname "$0")/.." || exit 1
# python3, or the py launcher on Windows (where python3 can be the Microsoft Store placeholder); UTF-8 file reads (-X utf8, which -I does not ignore).
py3() { if python3 -c "" >/dev/null 2>&1; then python3 -X utf8 "$@"; else py -3 -X utf8 "$@"; fi; }
py3 -I - <<'PY'
import os, re, subprocess, sys
fail = 0
def bad(msg):
    global fail; fail = 1; print("  FAIL:", msg)

types_src = open('src/constants/analyticsEvents.ts').read()
body = types_src.split('export type AnalyticsEvents = {')[1].split('export type AnalyticsEvent =')[0]
events = {m.group(1): m.group(2) for m in re.finditer(r"^    ([a-z_]+): (\{.*?\}|undefined);", body, re.M | re.S)}
screens = set(re.findall(r"'([a-z_]+)'", types_src.split('export type AnalyticsScreen =')[1].split(';')[0]))
spec = open('docs/analytics/analytics-spec.md').read()
cat = spec.split('## Event catalogue')[1].split('## Never tracked')[0]
rows = {}
for line in cat.split('\n'):
    m = re.match(r"^\| `([a-z_]+)`(?: / `([a-z_]+)`)? \|", line)
    if m:
        for n in (m.group(1), m.group(2)):
            if n: rows[n] = line

print("1. Events and screens: the types file and the spec catalogue list the same ones:")
for e in sorted(set(events) - set(rows)): bad(f"event '{e}' is in analyticsEvents.ts but not in the spec catalogue")
for e in sorted(set(rows) - set(events)):
    if re.match(r"^[a-z]+(_[a-z]+)+$", e) and e not in ('object_action',): bad(f"event '{e}' is in the spec catalogue but not in analyticsEvents.ts")
sline = [l for l in spec.split('\n') if l.startswith('**Screens**')][0]
sspec = set(re.findall(r"`([a-z_]+)`", sline.split('(one')[0] + sline.split('from `App.tsx`')[-1]))
for s in sorted(screens - sspec): bad(f"screen '{s}' is in the types but not in the spec's screen list")
for s in sorted(sspec - screens): bad(f"screen '{s}' is in the spec's screen list but not in the types")

print("2. Every property in the types is described in its spec row:")
for ev, blk in events.items():
    if blk == 'undefined': continue
    for k in re.findall(r"(?:^|[{;,]\s*)([a-z_]+)\??:", blk):
        if f"`{k}`" not in rows.get(ev, ''): bad(f"{ev}.{k} is not described in the spec row")

print("3. Every event is sent somewhere, and event names are literals:")
files = [f for f in subprocess.check_output(['git', 'ls-files', 'src', 'app'], text=True).split() if re.search(r'\.(ts|tsx)$', f)]
called, dynamic = set(), []
for f in files:
    s = open(f).read()
    for m in re.finditer(r"\btrack\(\s*(['\"`])([a-z_]+)\1", s): called.add(m.group(2))
    for m in re.finditer(r"\btrack\(\s*(?!['\"`])([^,)\s][^,)]*)", s):
        if not f.endswith('lib/analytics.ts'): dynamic.append(f"{f}: track({m.group(1)[:40]})")
called.add('analytics_capped')  # sent inside lib/analytics.ts through the SDK's capture()
for e in sorted(set(events) - called): bad(f"event '{e}' is in the types but no track('{e}') call sends it")
for d in dynamic: bad(f"event name must be a string literal: {d}")

print("4. Properties that are free strings were reviewed (fixed values only, never typed text):")
REVIEWED = set("""offline_blocked.action""".split())  # the label of a requireOnline() call: always one of the app's own fixed phrases
BANNED = {"email", "name", "text", "query", "title", "note", "notes", "message", "body", "token", "phone", "address", "food", "ingredient", "ingredients", "recipe", "search", "term", "input", "meal", "exercise", "workout"}
for ev, blk in events.items():
    if blk == 'undefined': continue
    for k, t in re.findall(r"([a-z_]+)\??: ([^;}]+)", blk):
        if BANNED & set(k.split('_')): bad(f"{ev}.{k}: a property with this name suggests personal or typed data; use a count, a bucket or a fixed value")
        if re.search(r"\bstring\b", t) and f"{ev}.{k}" not in REVIEWED:
            bad(f"{ev}.{k} is typed 'string'. Use a union of fixed values; if it truly must be a string, check every call site passes only the app's own fixed values, then add it to REVIEWED in scripts/check-analytics.sh")

print("Advisory (not a failure): files that change data through runBusy but never track anything:")
for f in sorted(os.path.join(d, n).replace(os.sep, '/') for d, _, names in os.walk('src') for n in names):
    s = open(f, errors='ignore').read()
    if 'runBusy(' not in s: continue
    if not re.search(r"\btrack\w*\(|Tracking|track[A-Z]", s) and 'useBusy' not in f:
        print("   ", f, "(is the action tracked elsewhere, or should it be?)")
print("All good." if not fail else "Problems found (see above). Rules: docs/analytics/analytics-spec.md, \"Rules for adding an event\".")
sys.exit(fail)
PY
