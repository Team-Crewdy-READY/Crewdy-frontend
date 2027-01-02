/** index.html이 여는 첫 파일. 이름에 해시가 있어 버전이 바뀌면 달라진다 */
const entryOf = (page: Document) => page.querySelector('script[type="module"][src^="/assets/"]')?.getAttribute('src') ?? null

/** 서버의 화면이 지금 연 것과 다른가. 알 수 없으면 아니라고 본다 */
export async function hasNewVersion() {
  const now = entryOf(document)
  if (now === null) return false
  try {
    const response = await fetch('/index.html', { cache: 'no-store' })
    if (!response.ok) return false
    const latest = entryOf(new DOMParser().parseFromString(await response.text(), 'text/html'))
    return latest !== null && latest !== now
  } catch {
    return false
  }
}
