#!/usr/bin/env bash
# Run with bash. Each invocation uses the images shipped with this release.
set -euo pipefail
umask 077
cd -- "$(dirname -- "$0")"
fail(){ printf '%s\n' "$*" >&2; exit 1; }
project=${COMPOSE_PROJECT_NAME:-slonyata-vds}
[[ $project =~ ^[a-z0-9][a-z0-9_-]+$ ]] || fail 'Проверьте имя проекта Docker.'
unset STUDIO_IMAGE POSTGRES_IMAGE CADDY_IMAGE
[[ -s images.env ]] || fail 'Распакуйте комплект целиком.'
command -v docker >/dev/null || fail 'Установите Docker Engine и Docker Compose.'
docker compose version >/dev/null || fail 'Нужен плагин docker compose.'
args=(--project-name "$project" --env-file images.env -f compose.yaml)
if [[ -f https/Caddyfile ]]; then args+=(-f compose.https.yaml); fi
dc(){ docker compose "${args[@]}" "$@"; }
plain(){ docker compose --project-name "$project" --env-file images.env -f compose.yaml "$@"; }
full(){ docker compose --project-name "$project" --env-file images.env -f compose.yaml -f compose.https.yaml "$@"; }
verify(){
  local arch
  arch=$(docker version --format '{{.Server.Os}}/{{.Server.Arch}}')
  [[ $arch == linux/amd64 ]] || fail "Этот комплект для Linux x86-64. Сервер сообщает $arch."
  sha256sum --check --quiet SHA256SUMS || fail 'Ошибка проверки комплекта. Распакуйте архив заново.'
  dc config --quiet
}
load_images(){
  verify
  docker image load --input images.tar.gz
}
idle(){
  local container
  container=$(plain ps -q studio)
  if [[ -n $container ]]; then
    plain exec -T studio node -e "fetch('http://127.0.0.1:4891/api/status').then(r=>r.json()).then(s=>process.exit(s.working?1:0)).catch(()=>process.exit(0))" < /dev/null ||
      fail 'Студия занята генерацией. Повторите после её окончания.'
  fi
}
health(){
  plain exec -T studio node -e "fetch('http://127.0.0.1:4891/api/status').then(async r=>{const s=await r.json();console.log(JSON.stringify(s));if(!r.ok||s.database!=='PostgreSQL'||!s.deepseek)process.exit(1)})" < /dev/null
}
start(){
  dc up -d --wait --wait-timeout 180 --no-build --pull never
  health
  printf 'Студия готова. Порт на VDS — '
  plain port studio 4891
}
backup(){
  local dest
  mkdir -p backups
  dest="backups/studio-$(date -u +%Y%m%d-%H%M%S)-$$.dump"
  plain exec -T db pg_dump -U studio -d studio -Fc --no-owner --no-acl > "$dest.part"
  plain exec -T db pg_restore --list < "$dest.part" >/dev/null
  mv -- "$dest.part" "$dest"
  sha256sum "$dest" > "$dest.sha256"
  printf 'Копия сохранена в %s\n' "$dest"
}
install_settings(){
  local code
  if [[ -t 0 ]]; then
    printf 'Код из локального файла .unlock (ввод скрыт) > ' >&2
  fi
  IFS= read -rs code || [[ -n $code ]] || fail 'Нужен код из файла .unlock.'
  printf '\n' >&2
  code=${code%$'\r'}
  [[ $code =~ ^[0-9a-f]{64}$ ]] || fail 'Неверный формат кода разблокировки.'
  load_images
  idle
  if [[ -n $(plain ps -q db) ]]; then backup; fi
  printf '%s' "$code" | plain run --rm --no-deps -T setup
  unset code
  # The application reads credentials once, on startup.
  dc up -d --wait --wait-timeout 180 --no-build --pull never --force-recreate studio
  if [[ -f https/Caddyfile ]]; then full up -d --no-deps --pull never gateway; fi
  health
  printf 'Студия готова. Порт на VDS — '
  plain port studio 4891
}
https(){
  local domain=${1:-} image pass repeat hash
  [[ $domain =~ ^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$ && ${#domain} -le 253 ]] ||
    fail 'Укажите домен строчными буквами без https://, пути и порта.'
  idle < /dev/null
  health < /dev/null
  image=$(sed -n 's/^CADDY_IMAGE=//p' images.env)
  [[ $image =~ ^slonyata-vds/caddy:2-[a-f0-9]{12}$ ]] || fail 'Проверьте образ Caddy.'
  printf 'Задайте пароль для пользователя studio (16–64 символа) > ' >&2
  IFS= read -rs pass
  printf '\nПовторите пароль > ' >&2
  IFS= read -rs repeat
  printf '\n' >&2
  pass=${pass%$'\r'}
  repeat=${repeat%$'\r'}
  [[ "$pass" == "$repeat" && "$pass" =~ ^[!-~]{16,64}$ ]] ||
    fail 'Пароли должны совпадать. Используйте печатные символы ASCII без пробелов.'
  hash=$(printf '%s' "$pass" | docker run --pull never --rm -i --network none "$image" caddy hash-password)
  unset pass repeat
  [[ $hash =~ ^\$2[aby]\$[0-9]{2}\$[A-Za-z0-9./]{53}$ ]] || fail 'Не удалось создать пароль.'
  mkdir -p https
  sed -e "s|@HOST@|$domain|g" -e "s|@HASH@|$hash|g" Caddyfile.template > https/Caddyfile.next
  docker run --pull never --rm -i --network none "$image" caddy validate --config - --adapter caddyfile < https/Caddyfile.next
  mv -- https/Caddyfile.next https/Caddyfile
  full up -d --no-deps --pull never --force-recreate gateway
  printf 'Домен https://%s/ • логин studio. Сертификат выпускается при доступном DNS и портах 80 и 443.\n' "$domain"
}
restore_empty(){
  local file=${1:-} n
  [[ -f $file && -s $file ]] || fail 'Укажите путь к dump-файлу из команды backup.'
  plain exec -T db pg_restore --list < "$file" >/dev/null
  idle
  plain stop studio
  # Recheck after the only writer is stopped. Never replace a populated database.
  n=$(plain exec -T db psql -U studio -d studio -Atc 'SELECT count(*) FROM studio_project')
  if [[ $n != 0 ]]; then
    plain start studio
    fail 'В базе есть проекты. Разверните чистый экземпляр для восстановления.'
  fi
  if ! plain exec -T db pg_restore -U studio -d studio --single-transaction --clean --if-exists --no-owner --no-privileges < "$file"; then
    plain start studio
    fail 'Восстановление отменено. Проверьте копию.'
  fi
  start
}
case "${1:-help}" in
  install) install_settings ;;
  update) load_images; idle; backup; start ;;
  start) start ;;
  stop) idle; dc stop ;;
  status) dc ps; health ;;
  logs) dc logs --tail 60 ;;
  backup) backup ;;
  restore) restore_empty "${2:-}" ;;
  https) LC_ALL=C https "${2:-}" ;;
  private)
    if [[ -f https/Caddyfile ]]; then
      full stop gateway
      mv -- https/Caddyfile https/Caddyfile.disabled
    fi
    printf 'Доступ через домен отключён. SSH-туннель доступен.\n'
    ;;
  *) printf 'bash studio.sh install | status | start | stop | logs | backup | restore FILE | update | https DOMAIN | private\n' ;;
esac
