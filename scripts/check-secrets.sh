#!/usr/bin/env bash
# Secrets stay out of git. Checks the tracked files only and prints NAMES and paths, never values:
#   1. no env file (.env, .env.local ...) other than .env.example, no keystore or key file, no Firebase service account is tracked;
#   2. .env.example holds only empty or placeholder values;
#   3. no tracked source file contains a Supabase secret or service-role key, a private key block or a PostHog personal key.
# The app has no server functions, so there is no function-secret list to compare (FridgeOwl's script did that). Run it before
# a commit or a push. Exit 1 when something is found.
cd "$(dirname "$0")/.." || exit 1
status=0
fail() { echo "  FAIL: $1"; status=1; }

echo "1. No secret files tracked:"
hits=$(git ls-files | grep -E '(^|/)\.env($|\.)|\.(jks|keystore|p8|p12|pem|key|mobileprovision)$|google-services\.json$|GoogleService-Info\.plist$|firebase-adminsdk|firebase-service-account' | grep -vE '(^|/)\.env\.example$')
[ -z "$hits" ] || { echo "$hits" | sed 's/^/    /'; fail "secret files are tracked (add them to .gitignore and run git rm --cached)"; }

echo "2. .env.example has only placeholders:"
if [ -f .env.example ]; then
  # A value counts as real when it is long and not an obvious your-... placeholder.
  hits=$(grep -nE '^[A-Z_]+=.{20,}' .env.example | grep -viE 'your|placeholder|example|xxxx' | sed -E 's/=.*/=<value hidden>/')
  [ -z "$hits" ] || { echo "$hits" | sed 's/^/    /'; fail ".env.example holds what looks like a real value"; }
else
  fail ".env.example is missing"
fi

echo "3. No secret patterns in tracked files:"
files=$(git ls-files | grep -vE '^(package-lock\.json)$|\.(png|jpg|jpeg|ttf|ico|webp)$')
hits=$(echo "$files" | xargs grep -lIE 'sb_secret_[A-Za-z0-9_-]{10,}|SUPABASE_SERVICE_ROLE_KEY *[=:] *["'"'"']?eyJ|BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY|phx_[A-Za-z0-9]{20,}' 2>/dev/null)
[ -z "$hits" ] || { echo "$hits" | sed 's/^/    /'; fail "a file contains what looks like a secret (the value is not shown)"; }

[ "$status" -eq 0 ] && echo "All good." || echo "Problems found (see above)."
exit "$status"
