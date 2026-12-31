import type { ConsentBlock } from './types'

/** [자세히 보기]의 글. 서버가 준 것을 글자로만 그린다. 표는 좁은 화면에 맞게 항목별 목록으로 보인다 (화면설계 3-10) */
export function ConsentDetail({ blocks }: { blocks: ConsentBlock[] }) {
  return (
    <details className="text-small">
      <summary className="flex min-h-touch cursor-pointer items-center text-primary">자세히 보기</summary>
      <div className="flex flex-col gap-3 rounded-lg bg-background p-3">
        {blocks.map((block, index) => {
          if (block.kind === 'TEXT') return <p key={index}>{block.text}</p>
          if (block.kind === 'LIST') {
            return (
              <ul key={index} className="flex list-disc flex-col gap-2 pl-4">
                {block.items.map((item) => (
                  <li key={item.text}>
                    {item.text}
                    {item.items.length > 0 && (
                      <ul className="list-disc pl-4">
                        {item.items.map((text) => (
                          <li key={text}>{text}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )
          }
          return (
            <ul key={index} className="flex flex-col gap-3">
              {block.rows.map((row) => (
                <li key={row[0]}>
                  <dl>
                    {row.map((cell, column) => (
                      <div key={column}>
                        <dt className="inline text-muted">{block.headers[column]}: </dt>
                        <dd className="inline">{cell}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          )
        })}
      </div>
    </details>
  )
}
