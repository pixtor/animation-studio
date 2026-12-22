import { memo, useMemo, useState } from 'react'
import { Check, ChevronDown, ChevronRight, Layers3, MessageCircleMore, Plus, Search, UserRoundCog, X } from 'lucide-react'
import { motions } from '../rig/choreo/motions.mjs'
import { characters, directions, neutral, setFace } from '../rig'
import type { CharacterId } from '../rig'
import {
  actorName,
  castReport,
  carryWardrobe,
  enableJoints,
  replaceActor,
  replaceRole,
  restRole,
  turnBody,
} from '../core/puppets'
import { shelf, selectPose, poseMatches } from '../core/poseShelf'
import type { ShelfPose } from '../core/poseShelf'
import { castActor } from '../core/model'
import type { Actor } from '../core/model'
import {
  addActor,
  addLayer,
  change,
  editActor,
  modal,
  openPane,
  read,
  selectedActor,
  toast,
  ui,
  useEditor,
} from '../core/store'
import { jointMotions } from '../core/animation'
import type { Motion } from '../core/animation'
import { Icon, Pop, Search as Query, Segment } from './Atoms'
import { MotionImport } from './MotionImport'
import { PuppetArt } from './PuppetArt'
import './Cast.css'

function normalized(s: string) {
  return s.trim().toLowerCase().replaceAll('ё', 'е')
}

function searchText(name: string) {
  const match = normalized(name)
  if (match.includes('вод')) return match + ' вода бутылка пьет пить глоток'
  if (match.includes('телефон')) return match + ' смартфон экран'
  if (match.includes('гантел')) return match + ' гантель бицепс'
  return match
}

function choose(id: CharacterId, item: ShelfPose) {
  const s = read(),
    layer = selectedActor(s)
  if (layer?.locked) {
    toast('Слой заблокирован')
    return
  }
  if (item.group === 'turn' && layer?.rig?.u.pair) {
    toast('Отпустите снаряд перед поворотом')
    return
  }
  if (!layer) {
    const next = castActor(s.doc.format, id)
    selectPose(next, item)
    addLayer(next)
  } else
    editActor((a) => {
      if (a.character !== id || !a.rig) replaceActor(a, id)
      if (item.group === 'turn') turnBody(a, item.pose.view)
      else selectPose(a, item)
    })
  ui({ sheet: null, tool: 'select', showInspector: true })
}

const Portrait = memo(function Portrait({ id }: { id: CharacterId }) {
  const pose = useMemo(() => setFace(neutral(id, 7), 'emo', 5), [id])
  return (
    <span className="portrait">
      <PuppetArt id={id} pose={pose} mode="portrait" pad={0} />
    </span>
  )
})

const CastPicker = memo(function CastPicker({
  id,
  hasActor,
  fallback,
  locked,
  shortcut,
}: {
  id: CharacterId
  hasActor: boolean
  fallback?: Actor
  locked: boolean
  shortcut?: 'properties' | 'quick'
}) {
  // A cutaway (including the first watch shot) has no selectable actor.
  const [whole, setWhole] = useState(false)
  const movie = !!fallback || whole
  const replacing = hasActor || !!fallback
  const scene = useEditor(s => s.scope === 'scene')
  const shown = id
  const menu = (add: boolean, close: () => void) => (
    <>
      <h4>{add ? 'Добавить персонажа' : 'Замена · ' + actorName(shown)}</h4>
      {!add && fallback && <div className="menu-note">Все сцены</div>}
      {!add && hasActor && (
        <Segment
          small
          label="Где заменить персонажа"
          value={movie ? 'movie' : 'selection'}
          options={[
            ['selection', scene ? 'Вся сцена' : 'Выделение'],
            ['movie', 'Все сцены'],
          ]}
          onChange={(mode) => setWhole(mode === 'movie')}
        />
      )}
      <div className="picker-grid cast-grid">
        {characters.map((person) => (
          <button
            type="button"
            className={!add && shown === person.id ? 'picked' : ''}
            key={person.id}
            onClick={() => {
              try {
                if (add) addActor(person.id)
                else if (movie) {
                  const role = fallback ?? selectedActor(read())
                  if (!role || role.character !== shown) return close()
                  if (role.character !== person.id) {
                    const report = castReport()
                    let frames = 0
                    change((d) => {
                      frames = replaceRole(d, role, person.id, report)
                    })
                    const result = frames
                      ? person.name + ' · сцен ' + report.scenes + ', кадров ' + frames
                      : 'Нет замен'
                    toast([
                      result,
                      report.locked && 'Заблокировано кадров ' + report.locked,
                      report.ambiguous && 'Сцен с дублями пропущено ' + report.ambiguous,
                      report.occupied && 'Сцен с занятой ролью пропущено ' + report.occupied,
                    ].filter(Boolean).join(' · '))
                  }
                } else editActor((a) => replaceActor(a, person.id))
                close()
              } catch (error) {
                toast(error instanceof Error ? error.message : 'Не удалось заменить персонажа')
              }
            }}
          >
            <Portrait id={person.id} />
            <small>{person.name}</small>
          </button>
        ))}
      </div>
      {!add && (
        <p className="hint muted">
          {movie
            ? 'Во всех сценах сохранятся движения и звук. Заблокированные слои останутся без изменений.'
            : scene ? 'Заменить слой во всех кадрах текущей сцены.' : 'Поза и положение сохранятся во всех выбранных кадрах.'}
        </p>
      )}
    </>
  )
  if (shortcut) {
    const quick = shortcut === 'quick'
    return (
      <Pop
        width={288}
        align={quick ? 'left' : 'right'}
        className={'cast-shortcut ' + shortcut}
        button={(toggle, open) => (
          <button
            type="button"
            className={quick ? 'more-poses' : 'wide-btn'}
            aria-label={quick ? 'Выбрать замену во всех сценах' : 'Заменить во всех сценах'}
            aria-expanded={open}
            disabled={locked}
            onClick={() => {
              if (!open) setWhole(true)
              toggle()
            }}
          >
            <UserRoundCog size={quick ? 22 : 16} />
            <span>{quick ? 'Заменить' : 'Заменить во всех сценах'}</span>
          </button>
        )}
      >
        {(close) => menu(false, close)}
      </Pop>
    )
  }
  const current = (
    <>
      <Portrait id={shown} />
      <span>
        <strong>{actorName(shown)}</strong>
        <small>
          {characters.length === 1
            ? 'Персонаж'
            : fallback
              ? 'Все сцены'
              : hasActor
                ? 'Заменить'
                : 'Выбрать'}
        </small>
      </span>
    </>
  )
  return (
    <div className={'emil-title cast-title' + (characters.length === 1 ? '' : ' multiple')}>
      {characters.length === 1 ? (
        <div className="cast-current">{current}</div>
      ) : (
        <Pop
          width={288}
          button={(toggle, opened) => (
            <button
              className="cast-current"
              disabled={locked}
              onClick={() => {
                if (!opened)
                  setWhole(
                    selectedActor(read())?.id === 'emil' &&
                      restRole(read().doc)?.character === id &&
                      read().anchor === null,
                  )
                toggle()
              }}
              aria-expanded={opened}
              aria-label={replacing ? 'Заменить персонажа' : 'Выбрать персонажа'}
            >
              {current}
              <ChevronDown size={16} />
            </button>
          )}
        >
          {(close) => menu(!replacing, close)}
        </Pop>
      )}
      {characters.length === 1 ? (
        <Icon icon={Plus} size={18} label="Добавить Эмиля на сцену" onClick={() => addActor(id)} />
      ) : (
        <Pop
          width={288}
          align="right"
          button={(toggle, opened) => (
            <Icon
              icon={Plus}
              size={18}
              label="Добавить персонажа"
              onClick={toggle}
              aria-expanded={opened}
            />
          )}
        >
          {(close) => menu(true, close)}
        </Pop>
      )}
    </div>
  )
})

export function ReplaceCast({ actor, quick = false }: { actor: Actor; quick?: boolean }) {
  return <CastPicker id={actor.character} hasActor locked={actor.locked} shortcut={quick ? 'quick' : 'properties'} />
}

// Cache only styling inputs, so moving a joint never rebuilds an entire shelf.
function useCostume(actor?: Actor) {
  const id = actor?.character ?? 'emil'
  const outfit = actor?.rig?.outfit
  const right = actor?.rig?.u.feet?.rl?.model,
    left = actor?.rig?.u.feet?.ll?.model
  return useMemo(() => {
    const base = neutral(id)
    if (outfit) base.outfit = outfit
    base.u.feet = {}
    if (right) base.u.feet.rl = { model: right, rock: 0, tip: 0, flex: 0, guide: false }
    if (left) base.u.feet.ll = { model: left, rock: 0, tip: 0, flex: 0, guide: false }
    return (item: ShelfPose) =>
      outfit || left || right ? carryWardrobe(id, base, item.pose) : item.pose
  }, [id, outfit, right, left])
}
const PoseTile = memo(function PoseTile({
  id,
  item,
  on,
  dress,
}: {
  id: CharacterId
  item: ShelfPose
  on: boolean
  dress: ReturnType<typeof useCostume>
}) {
  const preview = useMemo(() => dress(item), [item, dress])
  const title = item.group === 'turn' ? directions[item.pose.view] : item.name
  return (
    <button
      className={'visual-tile' + (on ? ' chosen' : '')}
      onClick={() => choose(id, item)}
      title={title}
      aria-label={title}
      aria-pressed={on}
    >
      <div className="pose-art">
        <PuppetArt id={id} pose={preview} pad={0.075} />
      </div>
      <span>{title}</span>
      {on && (
        <b className="choice">
          <Check size={11} />
        </b>
      )}
    </button>
  )
})

export function QuickCast({ actor }: { actor?: Actor }) {
  const fallback = useEditor((s) => (!actor ? restRole(s.doc) : undefined))
  const id = actor?.character ?? fallback?.character ?? 'emil'
  const dress = useCostume(actor ?? fallback)
  return (
    <div className="mobile-poses">
      {actor && <ReplaceCast actor={actor} quick />}
      {shelf(id)
        .filter((item) => item.group === 'pose')
        .slice(0, 12)
        .map((item) => (
          <PoseTile key={item.id} id={id} item={item} dress={dress} on={poseMatches(actor, item)} />
        ))}
      <button className="more-poses" onClick={() => openPane('actor')}>
        <Plus size={21} />
        <span>Все позы</span>
      </button>
    </div>
  )
}

export function CastLibrary({
  openClassic,
  motionTile,
}: {
  openClassic: () => void
  motionTile: (actor: Actor, name: Motion) => React.ReactNode
}) {
  const actor = useEditor(selectedActor),
    tab = useEditor((s) => s.tab)
  const format = useEditor((s) => s.doc.format)
  const fallback = useEditor((s) => (!actor ? restRole(s.doc) : undefined))
  const id = actor?.character ?? fallback?.character ?? 'emil'
  const dress = useCostume(actor ?? fallback)
  const subject = useMemo(() => {
    if (!actor) return castActor(format, id)
    if (actor.rig) return actor
    const next = { ...actor }
    enableJoints(next)
    return next
  }, [actor, format, id])
  const [query, search] = useState('')
  const [group, select] = useState<'pose' | 'turn'>('pose')
  const filter = normalized(query)
  const poses = shelf(id).filter((item) =>
    filter
      ? (searchText(item.name) + ' ' + normalized(directions[item.pose.view])).includes(filter)
      : item.group === group,
  )
  const names = jointMotions.filter((name) => searchText(name).includes(filter))
  const line = normalized('Реплика речь диалог рот мимика').includes(filter)
  const showTracks = normalized('Дорожки движений жесты кисти пальцы').includes(filter) ||
    motions.some((m) => normalized(m.name).includes(filter))
  const placeholder = tab === 'poses' ? 'Поиск поз' : 'Поиск движений'
  return (
    <>
      <div className="lib-top">
        <CastPicker id={id} hasActor={!!actor} fallback={fallback} locked={!!actor?.locked} />
        <Segment
          value={tab}
          label="Библиотека персонажа"
          options={[
            ['poses', 'Позы'],
            ['motion', 'Движения'],
          ]}
          onChange={(v) => {
            ui({ tab: v })
            search('')
          }}
        />
        {tab === 'motion' && <MotionImport />}
        <div className="searchbox">
          <Search size={16} />
          <Query label={placeholder} value={query} onChange={(e) => search(e.currentTarget.value)} />
          {query && <Icon icon={X} size={14} onClick={() => search('')} label="Сбросить поиск" />}
        </div>
      </div>
      <div
        className={'scroll-content cast-scroll' + (tab === 'motion' ? ' motions' : '')}
        key={query + group + tab}
      >
        {tab === 'poses' ? (
          <>
            {!filter && (
              <div className="cast-groups" role="group" aria-label="Набор поз">
                <button aria-pressed={group === 'pose'} onClick={() => select('pose')}>
                  Основные
                </button>
                <button aria-pressed={group === 'turn'} onClick={() => select('turn')}>
                  Ракурсы
                </button>
              </div>
            )}
            <div className="visual-grid">
              {poses.map((item) => (
                <PoseTile
                  key={item.id}
                  id={id}
                  item={item}
                  dress={dress}
                  on={poseMatches(actor, item)}
                />
              ))}
            </div>
            {!poses.length && <p className="empty">Таких поз пока нет</p>}
          </>
        ) : (
          <>
            {showTracks && (
              <button className="motion-tile line-tile" aria-label="Собрать движение из дорожек" onClick={() => modal('motions')}>
                <span className="motion-icon"><Layers3 size={23} /></span>
                <span>
                  <strong>Дорожки движений</strong>
                  <small>{motions.length} движений для сочетания</small>
                </span>
                <ChevronRight size={16} />
              </button>
            )}
            {line && (
              <button className="motion-tile line-tile" onClick={() => modal('speech')}>
                <span className="motion-icon">
                  <MessageCircleMore size={25} />
                </span>
                <span>
                  <strong>Реплика</strong>
                  <small>Мимика по тексту</small>
                </span>
                <Plus size={16} />
              </button>
            )}
            {names.map((name) => motionTile(subject, name))}
            {!names.length && !line && !showTracks && <p className="empty">Попробуйте другое название</p>}
          </>
        )}
        {id === 'emil' && (
          <button className="wide-btn classic-link" onClick={openClassic}>
            Готовые позы Эмиля <ChevronRight size={15} />
          </button>
        )}
      </div>
    </>
  )
}
