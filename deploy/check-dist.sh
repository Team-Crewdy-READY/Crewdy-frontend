#!/usr/bin/env bash
# 올리기 전에 빌드 결과를 확인한다. 가짜 데이터(정답이 들어 있다)로 만든 빌드와 비밀값이 든 빌드를 막는다 (개발규칙 1-1, 1-10).
# 사용: check-dist.sh <앱 폴더>. 앱 폴더의 dist와 src/mocks를 견준다.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
app=$1
fail() { echo "::error::$1"; exit 1; }

[[ -f $app/dist/index.html ]] || fail "dist/index.html이 없습니다."
compgen -G "$app/dist/assets/*.js" >/dev/null || fail "dist/assets에 js 파일이 없습니다."

samples=$(mktemp)
trap 'rm -f "$samples"' EXIT
for name in questions wordList; do
  grep -ohP "(explanation|example): '\K[^'\\\\]{10,}(?=')" "$app/src/mocks/$name.ts" >"$samples" || true
  (($(wc -l <"$samples") >= 10)) || fail "$name.ts에서 견줄 가짜 데이터를 찾지 못했습니다. 검사를 고쳐야 합니다."
  if grep -rqFf "$samples" "$app/dist"; then fail "가짜 데이터($name.ts)가 들어 있습니다. build:mock이 아니라 build로 만드세요."; fi
done
bash "$here/../.github/scripts/bundle-secret-check.sh" "$app/dist"
