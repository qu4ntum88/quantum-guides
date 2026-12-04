import { DAMAGE, HEAL, KitTagger, splitClauses, type KitScope, type KitTags } from '@/src/qgg/kit-filters'

// DC: Dark Legion kit tags for the champion tier list filters (src/qgg/kit-filters.ts). DCDL has
// no structured effect data on the site, so this reads each champion's Ultimate and skills text
// (heros.json, refreshed from the game by scripts/sync-dcdl-kits.mjs) clause by clause. The game
// words its kits consistently ("dealing physical damage … to enemies within range", "stunning
// them for 2s", "restores HP to the ally with the lowest HP"), so a fixed vocabulary covers it.
// Global Skills and Force talents are account-wide stat bonuses, so they're left out.

type Skill = { name?: string; description?: string | null } | null | undefined
type Champ = { id: string; name: string; ultimate?: Skill; skills?: Skill[] }

const CONTROL: [RegExp, string][] = [
  [/\bstun/i, 'Stun'],
  [/\bfr(?:ee|o)z/i, 'Freeze'],
  [/\bfear/i, 'Fear'],
  [/\bsilenc/i, 'Silence'],
  [/\btaunt/i, 'Taunt'],
  [/\bknock(?:s|ing|ed)?\b[^.]{0,20}\b(?:back|away)\b|\bknockback/i, 'Knockback'],
  [/\bairborne|\blaunch(?:es|ing)?\b|\bknock(?:s|ing|ed)? (?:\w+ )?up\b/i, 'Airborne'],
  [/\bpull(?:s|ing)?\b/i, 'Pull'],
  [/\bimmobili|\broot(?:s|ed|ing)?\b/i, 'Root'],
  [/\bpetrif/i, 'Petrify'],
  [/\bsleep|\basleep/i, 'Sleep'],
]
const DEBUFF: [RegExp, string][] = [
  [/\bpoison/i, 'Poison'],
  [/\bburn(?!ing desire)/i, 'Burn'],
  [/\bbleed/i, 'Bleed'],
  [/\bslow(?:s|ing|ed)?\b/i, 'Slow'],
  [/\bvulnerab|\bincreas\w* (?:the )?damage (?:they|it|the target|enemies) (?:take|receive)|\btakes? (?:\d+% )?(?:more|increased) damage/i, 'Damage taken up'],
  [/\bheal(?:ing)? reduction|\breduc\w* [^.]{0,30}\bheal(?:ing)? (?:received|effects?)/i, 'Healing reduction'],
]
const UTIL: [RegExp, string][] = [
  [/\breviv|\bresurrect/i, 'Revive'],
  [/\bsummon/i, 'Summon'],
  [/% of (?:the |their |its |the target's |the enemy's |enemies' )?(?:target's )?max(?:imum)? hp/i, '% Max HP damage'],
  [/\b(?:below|less than|under) \d+% (?:hp|health)\b/i, 'Bonus vs low HP'],
  [/\bignor\w* [^.]{0,30}\b(?:defense|def|shield)/i, 'Ignores DEF'],
]

const ENEMY_WORDS = /\benem(?:y|ies)\b|\btargets?\b|\bthem\b|\btheir\b|\bopponents?\b/i
const ALLY_WORDS = /\ball(?:y|ies)\b/i

const AOE_WORDS = /\benemies\b|\barea\b|\bwithin range\b|\bnearby\b|\bsurrounding\b|\btargets\b|\bahead\b|\bin (?:a )?(?:line|path)\b/i
const SINGLE_WORDS = /\ban enemy\b|\bthe enemy\b|\bone enemy\b|\b1 enemy\b|\ba single\b|\bthe (?:current )?target\b(?!'s)/i
// "them" / "the target" right after an AoE hit means the enemies just hit.
const ANAPHORA = /\bthem\b|\btheir\b|\bthe target\b/i

/** Single / AoE for a clause, using the last damage clause of the same skill for "them". */
function enemyScope(c: string, last: KitScope | null): KitScope {
  if (AOE_WORDS.test(c)) return 'aoe'
  if (/\ban enemy\b|\bthe enemy\b|\bone enemy\b|\b1 enemy\b|\ba single\b/i.test(c)) return 'single'
  if (last && ANAPHORA.test(c)) return last
  return SINGLE_WORDS.test(c) ? 'single' : last ?? 'single'
}
function allyScope(c: string): KitScope {
  if (/\ball (?:\[[^\]]+\] )?allies\b|\ballies\b/i.test(c)) return 'allies'
  if (/\b(?:an|the|1|one|another) ally\b|\bally with\b/i.test(c)) return 'ally'
  return 'self'
}

const DMG = /\b(?:damage|dmg)\b/i
const ATK_UP = /\bincreas\w*\b[^.]{0,50}\b(?:attack|atk)\b(?! speed)|\b(?:atk|attack)\b(?! speed)[^.]{0,12}\bincreas|\batk up\b/i
const DEF_UP = /\bincreas\w*\b[^.]{0,50}\b(?:defense|def)\b|\b(?:def|defense)\b[^.]{0,12}\bincreas|\bdef up\b/i
const ATK_DOWN = /\b(?:reduc|decreas|lower)\w*\b[^.]{0,50}\b(?:attack|atk)\b(?! speed)|\b(?:atk|attack)\b(?! speed)[^.]{0,12}\b(?:reduc|decreas)/i
const DEF_DOWN = /\b(?:reduc|decreas|lower)\w*\b[^.]{0,50}\b(?:defense|def)\b|\b(?:def|defense)\b[^.]{0,12}\b(?:reduc|decreas)/i
const TAKEN_UP = /\bvulnerab|\bincreas\w*\b[^.]{0,40}\b(?:damage|dmg) (?:taken|received)\b|\b(?:damage|dmg) (?:taken|received)\b[^.]{0,12}\bincreas|\btakes? (?:\d+% )?(?:more|increased) (?:damage|dmg)/i
const HEAL_CUT = /\bheal(?:ing)? reduction|\b(?:reduc|decreas)\w*\b[^.]{0,30}\bheal(?:ing)? (?:received|effects?|taken)/i

function tagChamp(c: Champ): KitTags {
  const t = new KitTagger()
  for (const s of [c.ultimate, ...(c.skills ?? [])]) {
    const text = (s?.description ?? '').replace(/\[([A-Za-z][^\]/]*)\]/g, '$1')
    let lastEnemy: KitScope | null = null
    let lastAlly: KitScope | null = null
    let inDef = false
    for (const raw of splitClauses(text)) {
      // "Frostbite: Increases the target's Physical DMG taken by 20%." explains a term used
      // just before, so it applies to whoever that clause hit. A numbered list ("1. Reduces
      // Attack…") right after a definition is still part of it.
      const def = raw.match(/^([A-Z][\w'’ .-]{1,30}):\s+(.*)$/)
      inDef = !!def || (inDef && /^(?:\d+\.(?:\s|$)|(?:reduc|increas|decreas|deal|absorb|incapacit|prevent|lower)\w*\b)/i.test(raw))
      const clause = def ? def[2] : raw.replace(/^\d+\.\s+/, '')
      if (inDef) {
        const reduce = ATK_DOWN.test(clause) || DEF_DOWN.test(clause) || TAKEN_UP.test(clause) || HEAL_CUT.test(clause)
        const dot = DMG.test(clause) && /\bper second\b|\bevery \d+(?:\.\d+)?s\b/i.test(clause)
        if ((reduce || dot) && (lastEnemy || ENEMY_WORDS.test(clause))) {
          const sc = lastEnemy ?? enemyScope(clause, null)
          if (ATK_DOWN.test(clause)) t.effect('debuff', 'ATK Down', sc)
          if (DEF_DOWN.test(clause)) t.effect('debuff', 'DEF Down', sc)
          if (TAKEN_UP.test(clause)) t.effect('debuff', 'Damage taken up', sc)
          if (HEAL_CUT.test(clause)) t.effect('debuff', 'Healing reduction', sc)
          if (dot) t.effect('debuff', 'Damage over time', sc)
        } else {
          const sc = lastAlly ?? 'self'
          if (ATK_UP.test(clause)) t.effect('buff', 'ATK Up', sc)
          if (DEF_UP.test(clause)) t.effect('buff', 'DEF Up', sc)
          if (/\bcrit/i.test(clause) && /\bincreas/i.test(clause)) t.effect('buff', 'Crit Up', sc)
          if (/\babsorb/i.test(clause)) t.effect('buff', 'Shield', sc)
        }
        continue
      }

      const toEnemies = ENEMY_WORDS.test(clause)
      const dealsDamage =
        /\b\d+ (?:consecutive )?attacks\b|\battacks? (?:to|on|against) /i.test(clause) ||
        (DMG.test(clause) && /\bdeal|\bstrik|\bhit|\bslash|\bfir(?:e|es|ing)\b|\blaunch|\bsweep|\bblast|\bsmash|\battack/i.test(clause))
      // "Deals physical damage equal to 300% of Attack" with no target named hits the current
      // target; "deal 20% more damage" is a passive bonus, not a hit.
      const hit = toEnemies || /\b(?:damage|dmg) equal to\b/i.test(clause)
      if (dealsDamage && hit && !/\breflect|\bwhen (?:she|he|it|\w+) (?:takes|receives)|\b(?:damage|dmg) (?:taken|received)\b/i.test(clause)) {
        lastEnemy = enemyScope(clause, lastEnemy)
        t.add('damage', lastEnemy === 'aoe' ? DAMAGE.aoe : DAMAGE.single)
      }

      // Effects done to enemies.
      if (toEnemies) {
        const sc = enemyScope(clause, lastEnemy)
        lastEnemy = sc
        for (const [re, name] of CONTROL) if (re.test(clause) && !/\bimmun|\bresist/i.test(clause)) t.effect('control', name, sc)
        for (const [re, name] of DEBUFF) if (re.test(clause)) t.effect('debuff', name, sc)
        if (!ALLY_WORDS.test(clause)) {
          if (ATK_DOWN.test(clause)) t.effect('debuff', 'ATK Down', sc)
          if (DEF_DOWN.test(clause)) t.effect('debuff', 'DEF Down', sc)
          if (TAKEN_UP.test(clause)) t.effect('debuff', 'Damage taken up', sc)
          if (HEAL_CUT.test(clause)) t.effect('debuff', 'Healing reduction', sc)
        }
        if (/\b(?:remov|dispel|strip)\w*\b[^.]{0,30}\bbuffs?\b/i.test(clause)) t.add('utility', 'Removes enemy buffs')
      }

      // Things done for the team (or themselves).
      const forAllies = !toEnemies || ALLY_WORDS.test(clause)
      if (forAllies) lastAlly = allyScope(clause)
      if (/\bheal|\brestor\w*\b[^.]{0,30}\bhp\b/i.test(clause) && !HEAL_CUT.test(clause) && !/\bheal(?:ing)? (?:amount|effect|done|bonus|received|power)/i.test(clause)) {
        const sc = allyScope(clause)
        t.add('heal', sc === 'allies' ? HEAL.allies : sc === 'ally' ? HEAL.ally : HEAL.self)
      }
      if (forAllies) {
        const sc = allyScope(clause)
        if (/\bshield/i.test(clause)) t.effect('buff', 'Shield', sc)
        if (/\b(?:immune|immunity)\b[^.]{0,40}\b(?:control|crowd|stun|debuff)/i.test(clause)) t.effect('buff', 'Control immunity', sc)
        if (/\binvincib|\binvulnerab|\bcannot be (?:defeated|killed)|\bunkillable/i.test(clause)) t.effect('buff', 'Invincible', sc)
        if (ATK_UP.test(clause)) t.effect('buff', 'ATK Up', sc)
        if (DEF_UP.test(clause)) t.effect('buff', 'DEF Up', sc)
        if (/\bcrit/i.test(clause) && /\bincreas/i.test(clause)) t.effect('buff', 'Crit Up', sc)
        if (/\bincreas\w*\b[^.]{0,50}\battack speed\b/i.test(clause)) t.effect('buff', 'Attack Speed Up', sc)
        if (/\breduc\w*\b[^.]{0,30}\b(?:damage|dmg) (?:taken|received)\b|\bdamage reduction\b/i.test(clause)) t.effect('buff', 'Damage reduction', sc)
        if (/\b(?:gain|restor|grant|recover)\w*\b[^.]{0,30}\benergy\b/i.test(clause)) t.add('utility', 'Energy gain')
        if (/\b(?:remov|dispel|cleans)\w*\b[^.]{0,40}\b(?:debuffs?|negative|control)/i.test(clause)) t.add('utility', 'Removes ally debuffs')
      }
      for (const [re, name] of UTIL) if (re.test(clause)) t.add('utility', name)
    }
  }
  return t.done()
}

/** champion id → kit tags. */
export function dcdlKitTags(champs: Champ[]): Record<string, KitTags> {
  return Object.fromEntries(champs.map((c) => [c.id, tagChamp(c)]))
}
