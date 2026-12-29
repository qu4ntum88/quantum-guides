// Which champion pages may appear in search. A page with a published review guide
// qualifies, and so does one whose Quantum's Take has been filled out. The archived
// pre-ascension versions replaced by a Mythic+ version stay out.
const MIN_TAKE_WORDS = 60
const SUNSET_STUB = /effectively sunset|archived pre-ascension version/i

export function isSunsetChampion(take?: string | null): boolean {
  return !!take && SUNSET_STUB.test(take)
}

export function hasFilledTake(take?: string | null): boolean {
  if (!take || isSunsetChampion(take)) return false
  return take.trim().split(/\s+/).length >= MIN_TAKE_WORDS
}
