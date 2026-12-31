#!/usr/bin/env bash
# shellcheck disable=SC2034  # ok()가 eval로 쓰는 변수들이다
# 배포 스크립트 검사. 가짜 aws를 쓴다. AWS에는 접속하지 않는다. (bash, git, node 필요)
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd)
root=$(dirname "$here")
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
failed=0
ok() { if eval "$2"; then echo "ok   $1"; else echo "FAIL $1"; failed=1; fi; }

echo "# upload.sh"
mkdir -p "$tmp/bin" "$tmp/dist/assets"
echo html >"$tmp/dist/index.html"; echo js >"$tmp/dist/assets/index-abc.js"
# FAIL_ON에 적힌 글이 명령에 있으면 실패하는 가짜 aws. 성공해도 진짜처럼 자원 이름을 출력한다
cat >"$tmp/bin/aws" <<'SH'
#!/usr/bin/env bash
echo "$*" >>"$FAKE/aws.log"
if [ -n "${FAIL_ON:-}" ] && [[ "$*" == *"$FAIL_ON"* ]]; then
  echo "${FAIL_WITH:-upload failed: s3://secret-bucket An error occurred (AccessDenied): User: arn:aws:iam::1:user/secret-user}" >&2; exit 1
fi
echo "secret-bucket secret-user"
SH
chmod +x "$tmp/bin/aws"
up() { : >"$tmp/aws.log"; FAKE="$tmp" FAIL_ON=${1:-} FAIL_WITH=${FAIL_WITH:-} PATH="$tmp/bin:$PATH" DIST="$tmp/dist" WEB_BUCKET=${BUCKET-secret-bucket} CLOUDFRONT_DISTRIBUTION_ID=${DIST_ID-D1} bash "$here/upload.sh" >"$tmp/out" 2>&1; }
line() { sed -n "$1p" "$tmp/aws.log"; }
up; rc=$?
ok "assets, 나머지, index.html, 캐시 비우기 순서로 한다" '[ $rc -eq 0 ] && [ "$(wc -l <"$tmp/aws.log")" -eq 4 ] && [[ "$(line 1)" == *"/assets s3://secret-bucket/assets --recursive"* && "$(line 2)" == *"--exclude assets/* --exclude index.html"* && "$(line 3)" == *"s3://secret-bucket/index.html"* && "$(line 4)" == *"create-invalidation --distribution-id D1 --paths /*"* ]]'
ok "성공했을 때도 자원 이름을 출력하지 않는다" '! grep -qE "secret-(bucket|user)" "$tmp/out"'
ok "해시가 있는 파일만 오래 캐시한다" '[[ "$(line 1)" == *"max-age=31536000,immutable"* && "$(line 2)" != *immutable* ]]'
ok "index.html은 캐시하지 않고 html로 올린다" '[[ "$(line 3)" == *"dist/index.html s3://"*"--cache-control no-cache --content-type text/html"* ]]'
ok "옛 파일을 지우는 명령이 없다" '! grep -qE -- "--delete|s3 rm|s3 sync" "$tmp/aws.log"'
up immutable; rc=$?
ok "assets를 올리지 못하면 index.html을 바꾸지 않는다" '[ $rc -ne 0 ] && ! grep -q "/index.html" "$tmp/aws.log"'
ok "오류는 코드만 보이고 버킷과 사용자 이름은 보이지 않는다" 'grep -q "(AccessDenied)" "$tmp/out" && ! grep -qE "secret-(bucket|user)" "$tmp/out"'
up max-age=3600; rc=$?
ok "나머지를 올리지 못해도 index.html을 바꾸지 않는다" '[ $rc -ne 0 ] && ! grep -q "s3://secret-bucket/index.html" "$tmp/aws.log"'
up s3://secret-bucket/index.html; rc=$?
ok "index.html을 올리지 못하면 캐시를 비우지 않고 실패로 알린다" '[ $rc -ne 0 ] && ! grep -q create-invalidation "$tmp/aws.log" && grep -q "앞의 버전" "$tmp/out"'
FAIL_WITH="Could not connect to secret-bucket" up immutable; rc=$?
ok "코드가 없는 오류도 알리고 원문은 보이지 않는다" '[ $rc -ne 0 ] && grep -q "코드 없음" "$tmp/out" && ! grep -q secret-bucket "$tmp/out"'
up create-invalidation; rc=$?
ok "캐시를 비우지 못하면 실패로 알린다" '[ $rc -ne 0 ] && grep -q "캐시를 비우지 못했습니다" "$tmp/out"'
BUCKET='' up; rc=$?
ok "버킷 이름이 비면 아무것도 하지 않는다" '[ $rc -ne 0 ] && [ ! -s "$tmp/aws.log" ]'
DIST_ID='' up; rc=$?
ok "CloudFront 배포 번호가 비면 아무것도 하지 않는다" '[ $rc -ne 0 ] && [ ! -s "$tmp/aws.log" ]'
mv "$tmp/dist/index.html" "$tmp/x"; up; rc=$?; mv "$tmp/x" "$tmp/dist/index.html"
ok "index.html이 없으면 아무것도 하지 않는다" '[ $rc -ne 0 ] && [ ! -s "$tmp/aws.log" ]'

echo "# check-dist.sh"
mkdir -p "$tmp/app/dist/assets" "$tmp/app/src"
cp -r "$root/src/mocks" "$tmp/app/src/mocks"
echo '<div id="root"></div>' >"$tmp/app/dist/index.html"
put() { printf '%s\n' "$1" >"$tmp/app/dist/assets/index-abc.js"; }
dist() { bash "$here/check-dist.sh" "$tmp/app" >"$tmp/out" 2>&1; }
put 'console.log(1)'
ok "실서버 빌드는 통과한다" dist
for name in questions wordList; do
  put "$(grep -ohP "(explanation|example): '\K[^'\\\\]{10,}(?=')" "$root/src/mocks/$name.ts" | tail -n 1)"
  ok "가짜 데이터($name)가 한 줄이라도 있으면 막는다" '! dist && grep -q "가짜 데이터" "$tmp/out"'
done
put "AKIA$(printf 'A%.0s' {1..16})"
ok "키 모양의 값이 있으면 막는다" '! dist'
rm "$tmp/app/dist/assets/index-abc.js"
ok "js 파일이 없으면 막는다" '! dist'
put 'console.log(1)'; echo 'export {}' >"$tmp/app/src/mocks/questions.ts"
ok "견줄 가짜 데이터를 찾지 못하면 통과시키지 않는다" '! dist'

echo "# cloudfront-function.js"
route() { node -e 'const h = new Function(require("fs").readFileSync(process.argv[1], "utf8") + "; return handler")(); console.log(h({ request: { uri: process.argv[2] } }).uri)' "$here/cloudfront-function.js" "$1"; }
export MSYS_NO_PATHCONV=1   # Windows의 Git Bash가 /words를 PC의 경로로 바꾸지 않게
[ -n "${MSYSTEM:-}" ] && here=$(cd "$here" && pwd -W)
for c in /:/index.html /words:/index.html /study/12/result:/index.html /admin/questions/:/index.html \
  /assets/index-abc.js:/assets/index-abc.js /favicon.ico:/favicon.ico /api/me:/api/me /api:/api /apple:/index.html /v1.2/words:/index.html; do
  ok "${c%%:*} → ${c#*:}" '[ "$(route "'"${c%%:*}"'")" = "'"${c#*:}"'" ]'
done

echo "# check-commit.sh"
unset MSYS_NO_PATHCONV
git init -q "$tmp/git"; cd "$tmp/git" || exit 1
g() { git -c user.name=t -c user.email=t@example.com "$@"; }
c() { g commit -q --allow-empty -m "$1"; git rev-parse HEAD; }
m=$(c main); git update-ref refs/remotes/origin/main "$m"
d=$(c develop); git update-ref refs/remotes/origin/develop "$d"
x=$(c other)
cc() { bash "$here/check-commit.sh" "$@" 2>/dev/null; }
ok "운영: main의 커밋은 된다 (짧은 번호도)" '[ "$(cc production "${m:0:7}")" = "$m" ]'
ok "운영: develop에만 있는 커밋은 막는다" '! cc production "$d"'
ok "시연: develop의 커밋은 된다" '[ "$(cc demo "$d")" = "$d" ]'
ok "시연: 머지하지 않은 커밋은 막는다" '! cc demo "$x"'
git checkout -q "$m"; g merge -q --no-ff -m release "$d"; rel=$(git rev-parse HEAD); git update-ref refs/remotes/origin/main "$rel"
ok "운영: 릴리스의 Merge commit은 된다" '[ "$(cc production "$rel")" = "$rel" ]'
ok "운영: 릴리스한 뒤에도 develop의 커밋은 막는다" '! cc production "$d"'
ok "시연: main에만 있는 커밋도 된다" '[ "$(cc demo "$rel")" = "$rel" ]'
ok "커밋을 비우면 지금 커밋을 본다" '[ "$(cc demo "")" = "$rel" ]'
ok "커밋 칸에 명령을 넣으면 막는다" '! cc demo "\$(id)" && ! cc demo "--all" && ! cc demo origin/develop && ! cc demo HEAD~1'

[ $failed -eq 0 ] && echo "배포 스크립트 검사 통과"
exit $failed
