import dictionary from '../plan.json' with { type: 'json' }

// Only bind an unambiguous subject in the clause asking for the gesture.
// Match compound names as one token so Альфа-Андрей never selects Андрей.
function namedPerformer(request, cast) {
  const names = new Set()
  for (const clause of request.split(/[.,;!?]/u)) {
    if (!clause.includes('распальцов')) continue
    const words = clause.replace(/альфа\s+андрей/gu, 'альфа-андрей').match(/\p{L}+(?:-\p{L}+)*/gu) ?? []
    for (const id of cast) {
      if (words.includes(dictionary.actors[id]?.toLowerCase())) names.add(id)
    }
  }
  return names.size === 1 ? [...names][0] : undefined
}

// Only explicit acting instructions create targets. Dialogue, small isolated
// edits and preserved channels should never make a still drawing "too quiet".
export function motionIntent(brief) {
  const raw = (brief.prompt ?? '').toLowerCase().replace(/«[^»]*»|"[^"]*"|“[^”]*”/gu, ' ')
  const request = raw
    .replace(
      /(?<!\p{L})(?:не\s+(?:двиг|трог|меня|шевел|поворач|смотр|гляд)|оставь|без\s+движ|сохрани)[^,;.!?]*(?=[,;.!?]|$)/gu,
      ' ',
    )
    .replace(/(?:не|без)\s+(?:распальцов\S*|лицом)/gu, ' ')
  const still =
    brief.mode === 'pose' ||
    /стоп[- ]кадр|статичн|замер(?:ли)?(?!\p{L})|неподвижн\p{L}*\s+поз/iu.test(raw)
  const gentle = /едва|чуть[- ]чуть|незаметн|слегка|микро(?:жест|движен)/iu.test(raw)
  const onlyDigits =
    /(?:только|лишь|одними)\s+(?:пальц|кист|фаланг)|(?<!\p{L})(?:не\s+(?:двиг|трог|меня|шевел)|без\s+движ|оставь|сохрани)[^,;.!?]{0,28}(?:рук|локт|плеч|предплеч)|(?:рук|локт|плеч|предплеч)[^,;.!?]{0,25}(?:неподвиж|на месте|зафиксирован|не\s+двиг)/iu.test(
      raw,
    )
  const signs =
    !still &&
    /распальцов/iu.test(request) &&
    !/распальцовку(?!\p{L})|одн[уа]\s+распальцов/iu.test(request)
  // Avoid assigning a solo performance to the spectator in a two-shot.
  const together =
    signs &&
    request
      .split(/[.,;!?]/u)
      .some(
        (s) =>
          /распальцов/u.test(s) &&
          /делают|показывают|исполняют|обмениваются|оба(?!\p{L})|вместе|по очереди/u.test(s),
      )
  const face =
    /лиц(?:ом|ами)\s+(?:к\s+)?(?:друг\s+(?:к\s+)?другу|лицу)|face[ -]to[ -]face|fac(?:e|ing)\s+each other/iu.test(
      request,
    )
  const gaze = /(?:смотрят|глядят)\s+друг\s+на\s+друга|look(?:ing)?\s+at\s+each other/iu.test(request)
  const facing =
    brief.cast.length === 2 && brief.mode !== 'pose' ? (face ? 'face' : gaze ? 'gaze' : null) : null
  const performer = signs && !together ? namedPerformer(request, brief.cast) : undefined
  return { request, signs, together, performer, onlyDigits, gentle, facing }
}
