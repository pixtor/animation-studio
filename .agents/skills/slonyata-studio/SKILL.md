---
name: slonyata-studio
description: Разработка редактора «Слонята», общего скелета, дорожек движений, примеров, генерации DeepSeek, звука, экспорта и Docker. Используй при изменении или проверке кода Slonyata Studio.
---

# Слонята · разработка студии

Проверь [AGENTS.md](../../../AGENTS.md), состояние Git и текущую задачу. Команды запускай из корня клона. Карта запуска и сборки есть в [README](../../../README.md). На чистой машине нужны Node.js 24 и `npm ci`. Перед прямым запуском тестов через `node --import tsx` собери `npm run rig:build`. Команды `npm run dev`, `npm test`, `npm run typecheck` и `npm run build` уже включают эту сборку.

## Где менять

| Задача | Исходники и связи |
| --- | --- |
| Герои и позы | [Плагин](../../../docs/figma-plugin.md) и `figma/rig/` содержат общее ядро. Проверь `figma/plugin/cast.json`, `modules.json`, `src/caRegister.js` внутри плагина, а также `src/rig/plan.json` для сценариев. `src/rig/runtime.js` и `server/compiled/` генерируются при сборке. |
| Движения | [Каталог](../../../docs/motions.md) собран в `src/rig/choreo/motions.mjs` из файлов `*Motions.json`. Расчёт позы идёт через `playMotion.ts` и обработчик нужной части тела. Для ручного монтажа смотри `MotionTracks.tsx` и `editMotion.ts`. |
| Сцены и проекты | `src/core/model.ts`, `store.ts`, `validation.ts`, `persistence.ts` и `src/ui/`. Проверь открытие ранее сохранённой копии и отмену одним действием. |
| Замена героя | `src/core/puppets.ts`, `restRig.ts` и `src/rig/choreo/editMotion.ts`. Сохраняй идентичность роли, привязки предметов, исходную позу и ручные правки. Учитывай заблокированные слои и двух одинаковых героев. |
| Порядок отрисовки | `src/art/depth.ts`, `paint.ts`, `puppet.ts` и `shadow.ts`. В `armsOver` каждая рука ссылается на ID предмета. `ra` означает правую руку героя, `la` левую. Проверь и картинку, и выбор слоя мышью. |
| Подкаст | `src/core/podcast.ts` задаёт роли, позы, движения, субтитры и тайминг. `src/art/podcastSet.ts` рисует декорации. Пять готовых реплик лежат в `public/podcast/`. Смотри свежую копию в «Примерах». Ранее сохранённые проекты содержат свои кадры и звук. |
| Звук и видео | `src/core/sceneAudio.ts`, `audio.ts`, `export.ts`. Сверяй начало и конец каждой сцены, общую дорожку старых проектов и звук в экспортированном видео. |
| Сценарий | `src/rig/local-plan.mjs`, `server/plan.mjs`, `prompt.mjs`, `direction.mjs`, `provider.mjs` и `tools/rig/rehearse.ts`. Для проверки используй локальный режим или тестовые ответы. Реальный вызов DeepSeek платный. |

## Что проверять

- После изменения движения проверь Эмиля и других затронутых героев, ракурсы с обеих сторон, промежуточные кадры и опоры. Отключи одну дорожку и проверь сохранность остальных после записи и повторного импорта `.slon`. Для рисунка используй [slonyata-motion-art](../slonyata-motion-art/SKILL.md).
- Для тестов TypeScript используй `npm test` или `node --import tsx --test tests/arm-depth.test.ts` с нужным файлом. Для редактора есть `node tests/quick-actions.browser.mjs`, для дорожек `node tests/motion-tracks.browser.mjs`, для звука `node tests/scene-audio.browser.mjs`. Нужен Chrome, путь можно задать через `CHROME_PATH`. Сценарии с тестовым сервером проверяет `npm run test:flow`.
- Если автор попросил обновить работающую локальную студию в Docker, проверь `docker compose ps`. При уже работающей базе выполни `docker compose build studio`, затем `docker compose up -d --no-deps --no-build --wait studio`. Проверь `/api/status` в локальной сборке и `npm run test:docker`. Для проверки примеров укажи `SLONYATA_EDITOR_URL=http://localhost:8080` перед `node tests/quick-actions.browser.mjs`. Учитывай переопределённый порт.
- Для сборки под Linux x86-64 смотри [инструкцию VPS](../../../deploy/vds/README.md) и `tools/studio/vds.mjs`. Упаковка, публикация в GitHub и обновление сервера выполняются по отдельным запросам. Сохраняй тома PostgreSQL и учётных данных. Ключи, файлы разблокировки и локальные проекты остаются вне Git.
