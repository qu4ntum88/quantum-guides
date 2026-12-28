import Link from 'next/link'
import { tagAttr } from '@/src/dcdl/components/guide/tag-attr'
import { guidePath } from '@/src/lib/guide-games'
import type { GuideMeta } from '@/src/dcdl/lib/content-db'

/**
 * The newest guide on a game hub. Text sits beside the cover (above it on
 * phones) and the cover keeps its own 16:9 shape, so the art is never cut down
 * to a thin strip.
 */
export default function FeaturedGuide({ guide }: { guide: GuideMeta }) {
  return (
    <div className="fg-wrap" data-guide-tags={tagAttr(guide.tags)}>
      <Link prefetch={false} href={guidePath(guide.game, guide.id)} className="fg">
        <div className="fg-text">
          <span className="fg-over">Featured Guide</span>
          <strong className="fg-title">{guide.title}</strong>
          <small>{[guide.pubDate, guide.author && `by ${guide.author}`].filter(Boolean).join(' · ')}</small>
          {guide.description && <p>{guide.description}</p>}
          <span className="fg-read">Read Guide →</span>
        </div>
        {guide.coverImage && (
          <div className="fg-art">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={guide.coverImage} alt="" />
          </div>
        )}
      </Link>
    </div>
  )
}
