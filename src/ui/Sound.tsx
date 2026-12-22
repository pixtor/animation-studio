import { useEffect, useMemo, useRef, useState } from 'react'
import { AudioLines, Mic, Play, Plus, Square, Trash2, Upload, Volume2, VolumeX } from 'lucide-react'
import { audioBuffer, listen, makeClip } from '../core/audio'
import { audible, planAudio, removeSounds } from '../core/sceneAudio'
import type { AudioSlice } from '../core/sceneAudio'
import { musicClips, musicSample, suggestTheme, themes, unscoredScenes } from '../core/soundPalette'
import type { Theme } from '../core/soundPalette'
import { change, changeSound, elapsed, read, stop, toast, ui, useEditor } from '../core/store'
import { maxSounds, tickAt, timecode } from '../core/model'
import type { Media, Sound } from '../core/model'
import { Icon, NumberField, Range, Row, Section, Segment, Select, Toggle } from './Atoms'
import './sound.css'

type Scope = 'scene' | 'project'
export function Wave({ media, item, slice }: { media: Media; item: Sound; slice?: AudioSlice }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const offset = slice?.elapsed ?? 0,
    length = slice?.length ?? item.length
  useEffect(() => {
    let dead = false
    const cv = ref.current!
    const paint = async () => {
      const buf = await audioBuffer(media)
      if (dead) return
      const x = buf.getChannelData(0),
        dpr = window.devicePixelRatio || 1
      const w = (cv.width = Math.min(4096, cv.clientWidth * dpr)),
        h = (cv.height = Math.max(1, cv.clientHeight * dpr))
      const ctx = cv.getContext('2d')!
      const trim = Math.round(item.trim * buf.sampleRate),
        period = Math.min(x.length - trim, Math.round(item.length * buf.sampleRate))
      if (period <= 0) return
      const start = offset * buf.sampleRate,
        span = buf.sampleRate * length
      ctx.fillStyle = item.muted ? '#969aa7' : item.sceneId ? '#218375' : '#6d52cd'
      for (let i = 0; i < w; i += 3) {
        const left = Math.round(start + (span * i) / w),
          right = Math.round(start + (span * Math.min(w, i + 3)) / w)
        let peak = 0.04
        for (let j = left; j < right; j += Math.max(1, Math.floor((right - left) / 180))) {
          if (!item.loop && j >= period) break
          peak = Math.max(peak, Math.abs(x[trim + (j % period)]))
        }
        const height = Math.max(1, h * Math.min(1, peak * item.gain * 1.6))
        ctx.fillRect(i, h / 2 - height / 2, 2, height)
      }
    }
    const obs = new ResizeObserver(() => void paint().catch(() => {}))
    obs.observe(cv)
    return () => {
      dead = true
      obs.disconnect()
    }
  }, [item, media, offset, length])
  return <canvas className="waveform" aria-hidden ref={ref} />
}

function insertion(scope: Scope, s = read()) {
  const scene = scope === 'scene' ? s.doc.scenes[s.s] : undefined
  const position = (elapsed(s) - (scene ? tickAt(s.doc, s.s, 0) : 0)) / s.doc.fps
  return { project: s.doc.id, sceneId: scene?.id, position }
}
function canAdd(count: number) {
  if (read().doc.sounds.length + count <= maxSounds) return true
  toast('В проекте может быть до ' + maxSounds + ' звуковых дорожек')
  return false
}
async function insert(file: Blob, name: string, at: ReturnType<typeof insertion>) {
  try {
    const { m, s } = await makeClip(file, name, at.position, at.sceneId)
    const { doc, s: index } = read()
    if (doc.id !== at.project || !canAdd(1)) return
    if (at.sceneId && !doc.scenes.some((x) => x.id === at.sceneId)) return
    change(
      (d) => {
        d.media[m.id] = m
        d.sounds.push(s)
      },
      !at.sceneId || doc.scenes[index].id === at.sceneId ? { activeSound: s.id } : {},
    )
    toast(at.sceneId ? 'Звук добавлен в сцену' : 'Звук добавлен на общую дорожку')
  } catch (e) {
    toast(e instanceof Error ? e.message : 'Не удалось добавить звук')
  }
}

function AudioSettings({
  clip,
  scope,
  position,
  onScope,
}: {
  clip: Sound
  scope: Scope
  position: number
  onScope: (scope: Scope) => void
}) {
  const s = useEditor(),
    doc = s.doc
  const media = doc.media[clip.media]
  const duration = media.duration ?? clip.trim + clip.length
  const local = scope === 'scene'
  const range = useMemo(() => planAudio(doc, local ? s.s : null), [doc, local, s.s])
  const slice = range.slices.find((x) => x.clip.id === clip.id)
  const minimum = Math.min(0.01, duration)
  const update = (patch: Partial<Sound>) =>
    changeSound(clip.id, (c) => Object.assign(c, patch), 'audio-' + clip.id + Object.keys(patch)[0])
  const field = (
    title: string,
    key: 'start' | 'trim' | 'length' | 'fadeIn' | 'fadeOut',
    max: number,
    min = 0,
  ) => (
    <Row label={title}>
      <NumberField
        value={clip[key]}
        label={title}
        suffix="с"
        step={0.1}
        precision={3}
        min={min}
        max={Math.max(min, max)}
        onChange={(v) => {
          if (key === 'trim') update({ trim: v, length: Math.min(duration - v, clip.length) })
          else update({ [key]: v })
        }}
      />
    </Row>
  )
  const fadeLimit = (slice?.duration ?? clip.length) / 2
  return (
    <Section title="Параметры звука" bare>
      <div className={'audio-wave' + (local ? ' scene-track' : '')}>
        <Wave item={clip} media={media} />
      </div>
      {field('Начало', 'start', range.duration)}
      <div className="audio-start">
        <button className="ink-link small" onClick={() => update({ start: 0 })}>
          В начало
        </button>
        <button className="ink-link small" onClick={() => update({ start: position })}>
          С этого кадра
        </button>
      </div>
      {!slice ? (
        <p className="hint muted">
          Звук вне {local ? 'сцены' : 'проекта'}. Перенесите его начало на более ранний кадр.
        </p>
      ) : (
        clip.start + clip.length > range.duration + 0.0001 && (
          <p className="hint muted">
            Прозвучит {timecode(slice.length)} до конца {local ? 'сцены' : 'проекта'}. Весь исходник
            сохранится.
          </p>
        )
      )}
      {field('Обрезать', 'trim', duration - minimum)}
      {field('Длина', 'length', duration - clip.trim, Math.min(minimum, duration - clip.trim))}
      <Row label="Повторять">
        <Toggle label="Повторять до конца" checked={!!clip.loop} onChange={(loop) => update({ loop })} />
      </Row>
      <Row label="Громкость">
        <NumberField
          value={clip.gain * 100}
          label="Громкость"
          onChange={(v) => update({ gain: v / 100 })}
          min={0}
          max={200}
          suffix="%"
        />
      </Row>
      <Range
        value={clip.gain}
        min={0}
        max={2}
        step={0.01}
        onChange={(gain) => update({ gain })}
        label="Уровень звука"
      />
      {field('Нарастание', 'fadeIn', fadeLimit)}
      {field('Затухание', 'fadeOut', fadeLimit)}
      <button
        className="wide-btn"
        onClick={() => {
          const at = insertion('scene')
          changeSound(clip.id, (c) => {
            if (local) {
              delete c.sceneId
              c.start += range.start
            } else {
              c.sceneId = at.sceneId
              c.start = at.position
            }
          })
          onScope(local ? 'project' : 'scene')
          ui({ activeSound: clip.id })
        }}
      >
        {local ? 'Перенести в проект' : 'В сцену с этого кадра'}
      </button>
      <button
        className="wide-btn danger"
        onClick={() => change((d) => removeSounds(d, (x) => x.id === clip.id), { activeSound: null })}
      >
        <Trash2 size={15} />
        Удалить звук
      </button>
    </Section>
  )
}

export function AudioPanel() {
  const s = useEditor(),
    doc = s.doc,
    scene = doc.scenes[s.s]
  const [pref, setPref] = useState<Scope>('scene')
  const selected = doc.sounds.find(
    (x) => x.id === s.activeSound && (!x.sceneId || x.sceneId === scene.id),
  )
  const scope = selected ? (selected.sceneId ? 'scene' : 'project') : pref
  const local = scope === 'scene'
  const here = doc.sounds.filter((x) => x.sceneId === scene.id)
  const global = doc.sounds.filter((x) => !x.sceneId)
  const list = local ? here : global,
    clip = selected ?? list[0]
  const { position, sceneId } = insertion(scope, s)
  const rec = useRef<MediaRecorder | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const [recording, setRecording] = useState(false)
  const session = useRef(0)
  const [choice, choose] = useState<{ scene: string; theme: Theme }>()
  const theme = choice?.scene === scene.id ? choice.theme : suggestTheme(scene, s.s)
  const missing = useMemo(() => unscoredScenes(doc), [doc])
  const sceneMix = useMemo(() => planAudio(doc, s.s).slices.filter(audible), [doc, s.s])
  const [playing, setPlaying] = useState<string>()
  const cancelPreview = useRef<() => void>(() => {})
  function silence() {
    cancelPreview.current()
    setPlaying(undefined)
  }
  useEffect(() => {
    silence()
    return () => cancelPreview.current()
  }, [doc, scene.id, s.modal, scope, theme])
  useEffect(() => {
    if (s.playing) silence()
  }, [s.playing])
  useEffect(
    () => () => {
      session.current++
      if (rec.current?.state === 'recording') rec.current.stop()
    },
    [doc.id],
  )
  function preview(track?: Sound | 'scene') {
    silence()
    const id = track === 'scene' ? 'scene' : (track?.id ?? 'sample')
    if (recording || playing === id) return
    stop()
    let cues: { media: Media; slice: AudioSlice }[]
    if (track === 'scene')
      cues = sceneMix.map((slice) => ({ slice, media: doc.media[slice.clip.media] }))
    else if (track) {
      const slice = planAudio(doc, track.sceneId ? s.s : null).slices.find((a) => a.clip === track)
      if (!slice) {
        toast('Звук за пределами шкалы')
        return
      }
      cues = [{ slice: { ...slice, start: 0 }, media: doc.media[track.media] }]
    } else cues = [musicSample(theme)]
    setPlaying(id)
    cancelPreview.current = listen(cues, (failed) => {
      setPlaying(undefined)
      if (failed) toast('Не удалось воспроизвести звук')
    })
  }
  function addMusic(all = false) {
    silence()
    const picks = all ? missing : [{ theme, sceneId }]
    if (!picks.length || !canAdd(picks.length)) return
    const { sounds, media } = musicClips(doc, picks)
    const first = sounds.find((x) => x.sceneId === sceneId)
    change(
      (d) => {
        for (const m of media) d.media[m.id] ??= m
        d.sounds.push(...sounds)
      },
      first ? { activeSound: first.id } : {},
    )
    toast(
      all
        ? 'Музыка добавлена в сцены · ' + sounds.length
        : 'Музыка начнётся с начала ' + (local ? 'сцены' : 'проекта'),
    )
  }
  const start = async () => {
    if (recording) {
      if (rec.current?.state === 'recording') rec.current.stop()
      return
    }
    if (!canAdd(1)) return
    silence()
    const at = insertion(scope)
    stop()
    const key = ++session.current
    let mic: MediaStream | undefined
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (key !== session.current) {
        mic.getTracks().forEach((t) => t.stop())
        return
      }
      const r = new MediaRecorder(mic),
        v: Blob[] = []
      rec.current = r
      r.ondataavailable = (e) => {
        if (e.data.size) v.push(e.data)
      }
      r.onstop = () => {
        r.stream.getTracks().forEach((t) => t.stop())
        setRecording(false)
        if (v.length)
          void insert(
            new Blob(v, { type: r.mimeType.split(';')[0] }),
            'Запись ' + (doc.sounds.length + 1),
            at,
          )
      }
      r.start(500)
      setRecording(true)
    } catch {
      mic?.getTracks().forEach((t) => t.stop())
      toast('Микрофон недоступен. Проверьте разрешение в браузере.')
    }
  }
  return (
    <div className="scroll-content">
      <div className="stack sound-list">
        <Segment<Scope>
          value={scope}
          label="Привязка звука"
          options={[
            ['scene', 'Сцена · ' + here.length],
            ['project', 'Проект · ' + global.length],
          ]}
          onChange={(v) => {
            setPref(v)
            ui({ activeSound: (v === 'scene' ? here : global)[0]?.id ?? null })
          }}
        />
        <p className="hint muted">
          <b>{local ? scene.name : 'Весь проект'}</b>
          {local
            ? 'Звук следует за сценой и заканчивается вместе с ней.'
            : 'Общие дорожки звучат сквозь смену сцен.'}
        </p>
        {local && !!sceneMix.length && (
          <button className="wide-btn" onClick={() => preview('scene')} disabled={recording}>
            {playing === 'scene' ? (
              <>
                <Square size={14} />
                Остановить звук сцены
              </>
            ) : (
              <>
                <Play size={15} />
                Прослушать сцену
              </>
            )}
          </button>
        )}
        <button className="wide-btn" onClick={() => input.current?.click()} disabled={recording}>
          <Upload size={15} />
          Загрузить звук
        </button>
        <input
          type="file"
          ref={input}
          accept="audio/*,.wav,.mp3,.ogg,.m4a,.aac"
          hidden
          aria-label="Аудиофайл"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file && canAdd(1)) void insert(file, file.name, insertion(scope))
            e.target.value = ''
          }}
        />
        {navigator.mediaDevices && typeof MediaRecorder !== 'undefined' && (
          <button className={'wide-btn ' + (recording ? 'danger' : '')} onClick={start}>
            {recording ? (
              <>
                <Square size={14} fill="currentColor" />
                Остановить запись
              </>
            ) : (
              <>
                <Mic size={16} />
                Записать голос
              </>
            )}
          </button>
        )}
        <p className="hint muted">Начало записи или файла · {timecode(position)}</p>
        <div className="music-box">
          <strong>Музыкальный фон</strong>
          <div className="music-pick">
            <Icon
              label={playing === 'sample' ? 'Остановить музыку' : 'Послушать музыку'}
              icon={playing === 'sample' ? Square : Play}
              size={16}
              onClick={() => preview()}
              disabled={recording}
            />
            <Select
              label="Музыкальный фон"
              value={theme}
              options={Object.entries(themes).map(([id, t]) => [id, t.name])}
              onChange={(v) => choose({ scene: scene.id, theme: v as Theme })}
            />
            <Icon
              label="Добавить музыку"
              icon={Plus}
              size={18}
              onClick={() => addMusic()}
              disabled={recording}
            />
          </div>
          {local && doc.scenes.length > 1 && !!missing.length && (
            <button
              className="ink-link small"
              title="Добавить фон в сцены без собственных дорожек. Общий звук сохранится."
              onClick={() => addMusic(true)}
              disabled={recording}
            >
              Подобрать для сцен без дорожек · {missing.length}
            </button>
          )}
        </div>
        {list.map((c) => (
          <div
            key={c.id}
            role="group"
            aria-label={'Дорожка · ' + c.name}
            className={'sound-item ' + (clip?.id === c.id ? 'picked' : '')}
          >
            <button
              className="layer-label"
              title={c.name}
              aria-pressed={clip?.id === c.id}
              onClick={() => ui({ activeSound: c.id })}
            >
              <AudioLines size={17} />
              <span>{c.name}</span>
            </button>
            <Icon
              icon={playing === c.id ? Square : Play}
              size={15}
              label={playing === c.id ? 'Остановить дорожку' : 'Послушать дорожку'}
              onClick={() => preview(c)}
              disabled={recording || c.muted || !c.gain}
            />
            <Icon
              icon={c.muted ? VolumeX : Volume2}
              size={16}
              label={c.muted ? 'Включить звук' : 'Выключить звук'}
              onClick={() =>
                changeSound(c.id, (x) => {
                  x.muted = !x.muted
                })
              }
            />
          </div>
        ))}
      </div>
      {clip && (
        <AudioSettings key={clip.id} clip={clip} scope={scope} position={position} onScope={setPref} />
      )}
    </div>
  )
}
