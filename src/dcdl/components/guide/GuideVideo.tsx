'use client'

import { useState } from 'react'

/**
 * The video that goes with a guide. Shows YouTube's thumbnail with a play button and only loads the
 * player when it's clicked, so a guide page doesn't pull in YouTube's scripts for every visitor.
 */
export default function GuideVideo({ id, title }: { id: string; title: string }) {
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
        Prefer to watch?{' '}
        <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">
          Watch it on YouTube
        </a>
      </figcaption>
    </figure>
  )
}
