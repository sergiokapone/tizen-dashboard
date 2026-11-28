# tizen-dashboard

Стартовый экран для [TizenBrew](https://github.com/reisxd/TizenBrew) на Samsung Tizen TV:
часы, дата, календарь на месяц и погода (Киев, [Open-Meteo](https://open-meteo.com), без ключа).

## Установка
TizenBrew → Module Manager → добавить модуль `gh/sergiokapone/tizen-dashboard`.
Автозапуск: TizenBrew → Settings → Autolaunch module → «Часы и погода».

## Кнопки пульта
- **OK** или **красная** — запустить TizenTube (`npm/@foxreis/tizentube`)
- **Назад** — меню TizenBrew (вверх при старте TizenBrew отменяет автозапуск)

## Обновление
Правка `app/index.html` → новый тег `vX.Y.Z` → push. TizenBrew грузит модуль через jsDelivr
(`cdn.jsdelivr.net/gh/sergiokapone/tizen-dashboard`), кэш можно сбросить на purge.jsdelivr.net.
Город: константы `LAT`, `LON`, `CITY` в начале скрипта.

## YouTube из экрана часов
OK запускает TizenTube через обёртку `app/yt.js`: она загружает оригинальный скрипт TizenTube и добавляет
**жёлтую** кнопку «к часам» и автоматический возврат к часам, если YouTube был скрыт дольше 2 минут
(телевизор выключали). Служба TizenTube запускается как обычно.
