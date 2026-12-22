# Слонята · запуск на VPS или VDS

На сервере нужен Linux x86‑64, Docker Engine 28 или новее и актуальный плагин Docker Compose. Подойдут [Ubuntu](https://docs.docker.com/engine/install/ubuntu/) и [Debian](https://docs.docker.com/engine/install/debian/). У пользователя SSH должен быть доступ к Docker. Для личной студии рекомендуем 2 vCPU, 4 ГБ памяти и 20 ГБ SSD с запасом под проекты и копии.

## Первый запуск

Если вы собрали комплект командой `node tools/studio/vds.mjs --build`, откройте PowerShell в корне проекта. Если у вас уже есть готовый комплект, откройте его папку и пропустите первую команду. Замените `root@IP_СЕРВЕРА` своим адресом. Если SSH работает на другом порту, добавьте `-Port 2222` к обеим командам скрипта, подставив свой номер.

```powershell
Set-Location -LiteralPath .\release\vds
.\Deploy-VDS.ps1 root@IP_СЕРВЕРА
.\Deploy-VDS.ps1 root@IP_СЕРВЕРА -Tunnel
```

Откройте [студию на сервере](http://127.0.0.1:18080/). Пока пользуетесь студией, оставьте окно с [SSH-туннелем](https://man.openbsd.org/ssh.1) открытым. Для отключения нажмите Ctrl+C. Студия продолжит работать. В следующий раз запустите только последнюю команду из этой папки. Порт 8080 вашего компьютера остаётся за локальной студией.

Установщик проверяет контрольную сумму, переносит архив, [загружает готовые образы](https://docs.docker.com/reference/cli/docker/image/load/) и запускает PostgreSQL 17 со студией. Строка `"deepseek":true` означает, что сервер прочитал ключ. Сама проверка не тратит баланс API. Для генерации нужен исходящий HTTPS к `api.deepseek.com`.

Ключ DeepSeek зашифрован внутри `Slonyata-VDS-linux-amd64.tar`. Скрипт сам находит подходящий файл в соседней папке `release\vds-private` и передаёт код через SSH. Сохраните эту папку в защищённом месте отдельно от архива. Не пересылайте их вместе. Внутри Docker расшифрованные настройки лежат в отдельном томе. У владельца сервера и администраторов Docker есть доступ к ним.

На VPS будет пустая база. Для переноса мультфильма в локальной студии выберите «Экспорт» → «Проект». Откройте полученный файл `.slon` в студии на VPS, затем нажмите «Проекты» → «Сервер» → «Сохранить на сервер».

## Вход с телефона по домену

Этот шаг нужен только для доступа через интернет без SSH. Направьте A-запись домена на IPv4 сервера. Для этой конфигурации используйте только A-запись. Освободите и откройте входящие порты TCP 80 и 443 для [автоматического HTTPS](https://caddyserver.com/docs/automatic-https). Порты 8080, 4891 и 5432 оставьте закрытыми. По умолчанию студия [слушает только локальный адрес](https://docs.docker.com/engine/network/port-publishing/).

```powershell
ssh root@IP_СЕРВЕРА
```

На сервере подставьте свой домен и дважды введите новый пароль длиной 16–64 символа латиницей, цифрами и знаками без пробелов.

```bash
cd ~/slonyata-vds
bash studio.sh https studio.example.com
```

Откройте `https://studio.example.com` со своим доменом. Логин **studio**. [Caddy проверяет пароль](https://caddyserver.com/docs/caddyfile/directives/basic_auth) для сайта и API. Это одна частная мастерская. Вошедший получает доступ ко всем серверным проектам и платной генерации. Для смены пароля повторите команду. Чтобы оставить только туннель, выполните `bash studio.sh private`.

## Управление на сервере

Выполняйте из `~/slonyata-vds`.

```bash
bash studio.sh status
bash studio.sh logs
bash studio.sh backup
```

Резервная копия проектов и всех версий появится в `backups/`. Скачайте файл `.dump` на другой компьютер и храните отдельно. Для восстановления разверните чистую студию, скопируйте в её папку свой файл под именем `studio.dump` и выполните `bash studio.sh restore studio.dump`. Восстановление разрешено только в пустую базу. В копию базы ключ не входит.

Команды `bash studio.sh stop` и `bash studio.sh start` останавливают и запускают сервисы. После перезагрузки VPS запущенные сервисы поднимаются вместе с Docker. Не удаляйте тома. В частности, команда `docker compose down -v` удаляет данные.

Для установки следующей версии из нового комплекта выполните на компьютере `.\Deploy-VDS.ps1 root@IP_СЕРВЕРА -Update`. Перед обновлением сделайте внешнюю копию. Скрипт обновления сохраняет текущий ключ и делает дополнительный дамп в `backups/`. Для смены ключа установите комплект с новым ключом без флага `-Update`.

## Ручная установка

Если PowerShell не разрешает запуск скриптов, выполните из папки `release\vds` на компьютере. Подставьте адрес сервера. Для первой установки используйте свободную папку `~/slonyata-vds`.

```powershell
$server = 'root@IP_СЕРВЕРА'
$file = 'Slonyata-VDS-linux-amd64.tar'
$sum = (Get-FileHash $file -Algorithm SHA256).Hash.ToLowerInvariant()
$code = '..\vds-private\' + $sum.Substring(0,16) + '.unlock'
ssh $server 'umask 077; mkdir -p slonyata-vds'
scp $file "$file.sha256" "${server}:slonyata-vds/"
ssh $server 'cd slonyata-vds && sha256sum -c Slonyata-VDS-linux-amd64.tar.sha256 && tar --no-same-owner -xf Slonyata-VDS-linux-amd64.tar'
Get-Content $code | ssh -T $server 'cd slonyata-vds && bash studio.sh install'
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:18080:127.0.0.1:8080 $server
```

Файл `images.tar.gz` также доступен отдельно для команды `docker image load -i images.tar.gz`. Он содержит только образы. Для установки с базой, ключом, настройками и инструкцией используйте полный архив.
