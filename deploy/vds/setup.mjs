// Runs in a one-off container with no network. Only stdin carries the unlock key.
import { readFileSync, writeFileSync, renameSync, existsSync, chownSync, chmodSync } from 'node:fs'
import { createDecipheriv, randomBytes } from 'node:crypto'

function install() {
  const code = readFileSync(0, 'utf8').trim()
  if (!/^[0-9a-f]{64}$/.test(code)) throw Error()
  const envelope = JSON.parse(readFileSync('/opt/settings.enc', 'utf8'))
  if (envelope.version !== 1) throw Error()
  const decipher = createDecipheriv(
    'aes-256-gcm',
    Buffer.from(code, 'hex'),
    Buffer.from(envelope.iv, 'base64'),
  )
  decipher.setAuthTag(Buffer.from(envelope.tag, 'base64'))
  const data = Buffer.concat([decipher.update(Buffer.from(envelope.data, 'base64')), decipher.final()])
  if (!/^DEEPSEEK_API_KEY=[\w.-]+\n(?:DEEPSEEK_MODEL=[\w.-]{1,80}\n)?$/.test(data.toString('utf8')))
    throw Error()
  // The application role has its own password and cannot read the cluster administrator's volume.
  for (const dir of ['admin', 'db']) {
    const file = '/keys/' + dir + '/password'
    if (!existsSync(file))
      writeFileSync(file, randomBytes(32).toString('hex'), { mode: 0o444, flag: 'wx' })
    if (!/^[0-9a-f]{64}$/.test(readFileSync(file, 'utf8'))) throw Error()
  }
  const dest = '/keys/studio/settings'
  const tmp = dest + '.new-' + randomBytes(8).toString('hex')
  writeFileSync(tmp, data, { mode: 0o400, flag: 'wx' })
  chownSync(tmp, 1000, 1000)
  chmodSync('/keys/studio', 0o711)
  renameSync(tmp, dest)
}
try {
  install()
  console.log('Серверные настройки сохранены.')
} catch {
  console.error('Установка не выполнена. Проверьте код разблокировки, комплект и доступ к томам.')
  process.exitCode = 1
}
