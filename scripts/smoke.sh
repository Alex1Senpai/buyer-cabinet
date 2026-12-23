#!/usr/bin/env bash
# Проводит учебную заявку от подбора до отгрузки на запущенном docker compose.
set -euo pipefail

web=http://localhost:8080
api=http://localhost:8000
order=/api/orders/853933

buyer() { curl -fsS -H 'Authorization: Bearer demo-buyer-token' -H 'Content-Type: application/json' "$@"; }
system() {
  curl -fsS -H 'X-Internal-Key: demo-internal-key' -H 'Content-Type: application/json' \
    -d "$1" "$api/api/internal/orders/853933/events"
}
expect() {
  [ "$2" = "$3" ] || { echo "ОШИБКА: $1: получили «$2», ждали «$3»"; exit 1; }
  echo "ок: $1"
}

curl -fsS "$web/" | grep -q 'id="root"'
expect 'сумма заявки' "$(buyer $web$order | jq '[.items[].lineTotalKopecks // 0] | add')" 13178600
expect 'товар не нашёлся' "$(system '{"event":"unavailable"}' | jq -r .stage)" agreement
expect 'решение покупателя' "$(buyer -d '{"decision":"exclude"}' $web$order/decision | jq -r .stage)" assembly
expect 'оплата' "$(system '{"event":"paid"}' | jq -r .payment)" paid
expect 'частичная отгрузка' \
  "$(system '{"event":"shipped","items":[1,2,3,4,5,6,7]}' | jq '[.items[] | select(.shipped)] | length')" 7
expect 'тип файла счёта' "$(buyer -o /dev/null -w '%{content_type}' $web$order/invoice)" application/pdf
expect 'чужой токен' "$(curl -s -o /dev/null -w '%{http_code}' -H 'Authorization: Bearer x' $web$order)" 401
expect 'методы учётной системы снаружи закрыты' \
  "$(curl -s -o /dev/null -w '%{http_code}' -X POST $web/api/internal/orders/853933/events)" 404
