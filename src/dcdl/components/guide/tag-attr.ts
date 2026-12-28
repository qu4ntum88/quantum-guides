/** The `data-guide-tags` value for a hub card, read by GuideTagFilter (kept out of that client module so
 * server components can call it). */
export const tagAttr = (tags: string[]) => tags.map((t) => t.toLowerCase().trim()).join('|')
