// Packages the local production image. No push, project export or volume snapshot.
import { spawn, execFileSync } from 'node:child_process'
import { createCipheriv, createHash, randomBytes } from 'node:crypto'
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  statSync,
} from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { parseEnv } from 'node:util'
import { createGzip } from 'node:zlib'
const root = fileURLToPath(new URL('../../', import.meta.url))
const source = join(root, 'deploy/vds')
const out = join(root, 'release/vds')
const locks = join(root, 'release/vds-private')
const stage = join(root, '.studio-checks/vds/pack')
const archive = 'Slonyata-VDS-linux-amd64.tar'
const docker = (...args) => execFileSync('docker', args, { cwd: root, encoding: 'utf8' }).trim()
const text = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const put = (file, data) => writeFileSync(file, data, { mode: 0o600 })
const digest = async (file) => {
  const h = createHash('sha256')
  for await (const b of createReadStream(file)) h.update(b)
  return h.digest('hex')
}
const images = join(out, 'images.tar.gz')
const imageCheck = images + '.sha256'
const imageTags = join(stage, 'images.env')
const config = parseEnv(text(join(root, '.env.local')))
const key = config.DEEPSEEK_API_KEY?.trim(),
  model = config.DEEPSEEK_MODEL?.trim()
if (!key || !/^[\w.-]+$/.test(key) || (model && !/^[\w.-]{1,80}$/.test(model)))
  throw Error('Проверьте параметры DeepSeek в .env.local')
const flags = new Set(process.argv.slice(2))
for (const dir of [out, locks, stage]) mkdirSync(dir, { recursive: true, mode: 0o700 })
async function dockerImages() {
  if (flags.has('--reuse-images')) {
    if (!existsSync(imageTags) || text(imageCheck).slice(0, 64) !== (await digest(images)))
      throw Error('Пересоберите комплект без --reuse-images')
    return
  }
  const tags = {}
  const studio = flags.has('--build') ? 'slonyata-vds/studio:build' : 'slonyata-studio-studio:latest'
  if (flags.has('--build'))
    execFileSync('docker', ['build', '--platform', 'linux/amd64', '-t', studio, '.'], {
      cwd: root,
      stdio: 'inherit',
    })
  for (const [name, base, version] of [
    ['studio', studio, ''],
    ['postgres', 'postgres:17-bookworm', '17'],
    ['caddy', 'caddy:2-alpine', '2'],
  ]) {
    const [os, id, created] = docker(
      'image',
      'inspect',
      base,
      '--format',
      '{{.Os}}/{{.Architecture}} {{.Id}} {{.Created}}',
    ).split(' ')
    if (os !== 'linux/amd64' || !/^sha256:[a-f0-9]{64}$/.test(id))
      throw Error('Ожидался linux/amd64 для ' + base)
    const prefix = version || created.slice(0, 10).replaceAll('-', '')
    const tag = 'slonyata-vds/' + name + ':' + prefix + '-' + id.slice(7, 19)
    docker('image', 'tag', base, tag)
    tags[name.toUpperCase() + '_IMAGE'] = tag
  }
  const file = images + '.part'
  const proc = spawn('docker', ['image', 'save', '--platform', 'linux/amd64', ...Object.values(tags)], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const ended = new Promise((res, rej) => {
    proc.once('error', rej)
    proc.once('close', (code) => (code === 0 ? res() : rej(Error('docker save failed'))))
  })
  // Never copy the local settings into an image or its configuration.
  async function* check(input) {
    let suffix = Buffer.alloc(0)
    for await (const buf of input) {
      const b = Buffer.concat([suffix, buf])
      if (b.includes(key)) throw Error('В образе обнаружен секрет. Сборка прервана.')
      suffix = b.subarray(-key.length)
      yield buf
    }
  }
  await Promise.all([
    ended,
    pipeline(proc.stdout, check, createGzip({ level: 6 }), createWriteStream(file, { mode: 0o600 })),
  ])
  renameSync(file, images)
  put(
    imageTags,
    Object.entries(tags)
      .map(([k, v]) => k + '=' + v + '\n')
      .join(''),
  )
  put(imageCheck, (await digest(images)) + '  images.tar.gz\n')
}
await dockerImages()

// A random unlock key is held outside the distributable folder.
const settings = 'DEEPSEEK_API_KEY=' + key + '\n' + (model ? 'DEEPSEEK_MODEL=' + model + '\n' : '')
const unlock = randomBytes(32)
const iv = randomBytes(12)
const cipher = createCipheriv('aes-256-gcm', unlock, iv)
const encrypted = Buffer.concat([cipher.update(settings, 'utf8'), cipher.final()])
const cipherFile = join(stage, 'settings.enc')
put(
  cipherFile,
  JSON.stringify({
    version: 1,
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: encrypted.toString('base64'),
  }) + '\n',
)
const targets = [
  'compose.yaml',
  'compose.https.yaml',
  'db-init.sh',
  'setup.mjs',
  'Caddyfile.template',
  'studio.sh',
  'README.md',
]
for (const name of targets) put(join(stage, name), text(join(source, name)))
put(join(out, 'README.md'), text(join(source, 'README.md')))
put(join(out, 'Deploy-VDS.ps1'), text(join(source, 'Deploy-VDS.ps1')).replace(/\n/g, '\r\n'))
targets.push('images.env', 'settings.enc')
const checks = [text(imageCheck).trim()]
for (const name of targets) checks.push((await digest(join(stage, name))) + '  ' + name)
put(join(stage, 'SHA256SUMS'), checks.join('\n') + '\n')
targets.push('SHA256SUMS')
const file = join(out, archive)
const relative = (path) =>
  resolve(path)
    .slice(resolve(root).length + 1)
    .replaceAll('\\', '/')
execFileSync(
  'tar',
  [
    '-cf',
    relative(file) + '.part',
    '-C',
    relative(stage),
    ...targets,
    '-C',
    resolve(out),
    'images.tar.gz',
  ],
  { cwd: root, stdio: 'inherit' },
)
const sum = await digest(file + '.part')
const lock = join(locks, sum.slice(0, 16) + '.unlock')
writeFileSync(lock, unlock.toString('hex') + '\n', { mode: 0o600, flag: 'wx' })
renameSync(file + '.part', file)
put(file + '.sha256', sum + '  ' + archive + '\n')
console.log(archive, statSync(file).size, 'bytes', sum)
console.log(
  'Код разблокировки хранится отдельно в release/vds-private. Скрипт найдёт его по контрольной сумме архива.',
)
