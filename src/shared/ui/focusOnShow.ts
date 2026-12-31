/** 화면이 바뀌면 화면 읽기 프로그램이 새 제목부터 읽게 한다. 제목의 ref에 넣고 tabIndex를 -1로 둔다 */
export const focusOnShow = (heading: HTMLHeadingElement | null) => heading?.focus()
