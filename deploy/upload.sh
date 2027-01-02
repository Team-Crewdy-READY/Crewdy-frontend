#!/usr/bin/env bash
# GitHub Actions에서 실행: 빌드한 화면을 S3에 올리고 CloudFront 캐시를 비운다.
# 쓰는 값: DIST(올릴 폴더), WEB_BUCKET, CLOUDFRONT_DISTRIBUTION_ID
set -euo pipefail
fail() { echo "::error::$1"; exit 1; }

[[ -n ${WEB_BUCKET:-} && -n ${CLOUDFRONT_DISTRIBUTION_ID:-} ]] ||
  fail "WEB_BUCKET이나 CLOUDFRONT_DISTRIBUTION_ID가 비었습니다. GitHub 환경의 Secrets를 확인하세요."
[[ -f $DIST/index.html && -d $DIST/assets ]] || fail "올릴 화면이 없습니다."

# AWS의 오류에는 계정과 버킷 이름이 들어 있다. 로그가 공개라서 오류 코드만 보인다
errors=$(mktemp)
trap 'rm -f "$errors"' EXIT
aws_quiet() {
  aws "$@" >/dev/null 2>"$errors" && return 0
  local code
  code=$(grep -oE '\([A-Za-z.]+\)' "$errors" | head -n 1) || true
  echo "AWS 오류 ${code:-(코드 없음. 연결을 확인하세요)}" >&2
  return 1
}
target="s3://$WEB_BUCKET"

# 1. 이름에 해시가 있는 파일. 내용이 바뀌면 이름도 바뀌므로 오래 캐시한다.
#    옛 파일은 지우지 않는다. 앞의 화면을 열어 둔 사람이 계속 쓴다
aws_quiet s3 cp "$DIST/assets" "$target/assets" --recursive --only-show-errors \
  --cache-control "public,max-age=31536000,immutable" ||
  fail "파일을 올리지 못했습니다. 화면은 아직 앞의 버전입니다."

# 2. 이름이 그대로인 나머지 (favicon 등)
aws_quiet s3 cp "$DIST" "$target" --recursive --only-show-errors \
  --exclude "assets/*" --exclude index.html --cache-control "public,max-age=3600" ||
  fail "파일을 올리지 못했습니다. 화면은 아직 앞의 버전입니다."

# 3. index.html은 마지막이다. 이것이 바뀌는 순간 새 버전이 된다
aws_quiet s3 cp "$DIST/index.html" "$target/index.html" --only-show-errors \
  --cache-control no-cache --content-type "text/html; charset=utf-8" ||
  fail "index.html을 올리지 못했습니다. 화면은 아직 앞의 버전입니다."

aws_quiet cloudfront create-invalidation --distribution-id "$CLOUDFRONT_DISTRIBUTION_ID" --paths "/*" ||
  fail "새 화면은 올렸지만 캐시를 비우지 못했습니다. 배포 키의 cloudfront:CreateInvalidation 권한을 확인하고 다시 실행하세요."
echo "배포 완료. 캐시가 비워지는 데 몇 분 걸릴 수 있습니다."
