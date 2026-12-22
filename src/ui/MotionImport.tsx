import { useRef, useState } from 'react'
import { FileUp } from 'lucide-react'
import { readMotionScene } from '../core/motionFile'
import { addScene, currentFrame, read, selectedActor, stop, toast, ui } from '../core/store'

export function MotionImport() {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function load(file: File) {
    if (busy) return
    stop()
    setBusy(true)
    setError('')
    const before = read()
    try {
      const scene = await readMotionScene(
        file,
        before.doc,
        currentFrame(before).bg,
        selectedActor(before),
      )
      const now = read()
      if (
        now.doc !== before.doc ||
        currentFrame(now) !== currentFrame(before) ||
        now.layer !== before.layer ||
        now.sheet !== before.sheet ||
        now.modal !== before.modal
      ) {
        toast('Проект или выбранный кадр изменился. Откройте движение ещё раз.')
        return
      }
      addScene(scene)
      ui({ pane: 'actor', showInspector: true })
      toast('Движение добавлено в новую сцену')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось добавить движение')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="motion-import">
      <input
        type="file"
        ref={input}
        hidden
        accept=".motion.json,.json,application/json"
        aria-label="Файл движения из Figma"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void load(file)
        }}
      />
      <button
        type="button"
        className="wide-btn"
        onClick={() => input.current?.click()}
        disabled={busy}
        title="Импортировать .motion.json в новую сцену с текущим фоном"
      >
        <FileUp size={16} />
        {busy ? 'Проверяем ключи…' : 'Движение из Figma'}
      </button>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  )
}
