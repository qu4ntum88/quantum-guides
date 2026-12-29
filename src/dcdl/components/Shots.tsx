import type { Shot } from '@/src/dcdl/lib/screenshots'

/** A row of phone screenshots with captions (styles: .shot-row in app/globals.css). */
export default function Shots({ shots }: { shots: Shot[] }) {
  return (
    <div className="shot-row">
      {shots.map((s) => (
        <figure key={s.src}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.src} alt={s.alt} width={s.width} height={s.height} loading="lazy" />
          <figcaption>{s.caption}</figcaption>
        </figure>
      ))}
    </div>
  )
}
