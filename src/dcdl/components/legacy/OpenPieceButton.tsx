'use client'

// A piece name that opens the legacy tier list's pop-up, for server-rendered lists.

import { useLegacyPopup } from './LegacyPopup'

export default function OpenPieceButton({ id, name }: { id: string; name: string }) {
  const popup = useLegacyPopup()
  return <button type="button" className="ltk-name" onClick={() => popup?.open(id)}>{name}</button>
}
