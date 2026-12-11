// Godforge game text (from the memory snapshot) → the site's text. Shared by the dungeon and Chronos syncs.
//   {[DMG_n]}                       → that hit's damage ("300% ATK"), unknown {[…]} placeholders dropped
//   <style="Buff|Debuff|Disable">X  → [X] when X is a site status effect (drawn as an icon), else X
//   every other <style>/<size> tag  → dropped
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const EFFECT_NAMES = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'src/gf/data/status-effects.json'), 'utf8')).map((e) => e.name))

export const fmtDamage = (d) => d.replace(/%(?=[A-Z])/g, '% ').split('+').join(' + ')

export const gameText = (markup, damageParts) => {
  if (!markup) return null
  return markup
    .replace(/\{\[DMG_(\d+)\]\}/g, (_, i) => (damageParts?.[Number(i)] ? fmtDamage(damageParts[Number(i)]) : 'damage'))
    .replace(/(?:<style="[^"]*">)?\{\[[^\]]+\]\}(?:<\/style>)?\s?/g, '')
    .replace(/<style="(?:Buff|Debuff|Disable)">([^<]+)<\/style>/g, (_, n) => (EFFECT_NAMES.has(n) ? `[${n}]` : n))
    .replace(/<\/?(?:style|size)[^>]*>/g, '')
    .replace(/\\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .trim()
}

// Dev placeholders in the game text ("tbD", "RemovesDebuffs", a description that only repeats the name)
export const realText = (t, name) => (!t || t.length < 8 || !/\s/.test(t) || t.trim() === name ? null : t)
