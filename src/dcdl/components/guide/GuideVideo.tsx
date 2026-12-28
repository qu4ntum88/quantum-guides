'use client'

import { useState } from 'react'

/**
 * The video a guide was written from. Shows YouTube's thumbnail with a play button and only loads the
 * player when it's clicked, so a guide page doesn't pull in YouTube's scripts for every visitor.
 */
export default function GuideVideo({ id, title, date }: { id: string; title: string; date?: string | null }) {
  const [play, setPlay] = useState(false)
  return (
    <figure className="guide-video">
      <div className="guide-video__frame">
        {play ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <button type="button" onClick={() => setPlay(true)} aria-label={`Play the video: ${title}`}>
            {/* YouTube thumbnail: external, small, loaded lazily; next/image would route it through our image optimizer for nothing. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
            <span className="guide-video__play" aria-hidden="true">▶</span>
          </button>
        )}
      </div>
      <figcaption>
        Prefer to watch? This guide is written from my video
        {date ? <> of <time dateTime={date}>{fmt(date)}</time></> : null}.{' '}
        <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">
          Watch it on YouTube
        </a>
      </figcaption>
    </figure>
  )
}

function fmt(d: string) {
  const date = new Date(d.length === 10 ? `${d}T00:00:00Z` : d)
  return Number.isNaN(date.getTime())
    ? d
    : date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}
