#!/usr/bin/env bash
# 배포할 커밋을 고른다. 비밀값을 쓰지 않는다. 결과는 40자리 커밋 번호다.
# 사용: check-commit.sh <demo|production> [커밋]. 커밋을 비우면 지금 커밋이다.
set -euo pipefail
env_name=$1
input=${2:-HEAD}
[[ $input =~ ^(HEAD|[0-9a-f]{7,40})$ ]] || { echo "::error::커밋 번호는 7~40자리의 0-9, a-f여야 합니다." >&2; exit 1; }
sha=$(git rev-parse --verify --quiet "$input^{commit}") || { echo "::error::없는 커밋입니다." >&2; exit 1; }

on() { git rev-parse --verify --quiet "origin/$1" >/dev/null && git merge-base --is-ancestor "$sha" "origin/$1"; }
# 릴리스는 Merge commit이라 develop의 커밋도 main의 조상이 된다. main에 직접 쌓인 커밋만 main의 것으로 본다
main_itself() { git rev-list --first-parent origin/main 2>/dev/null | grep -xF "$sha" >/dev/null; }
case "$env_name" in
  demo) on develop || on main || { echo "::error::시연에는 develop이나 main에 머지된 커밋만 배포합니다." >&2; exit 1; } ;;
  production) main_itself || { echo "::error::운영에는 main에 머지된 커밋만 배포합니다." >&2; exit 1; } ;;
  *) echo "::error::환경은 demo나 production이어야 합니다." >&2; exit 1 ;;
esac
echo "$sha"
