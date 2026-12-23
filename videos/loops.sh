#!/usr/bin/env bash
# Renderiza os loops e grava em public/loops (vídeo leve + imagem parada). Mesmas variáveis do renderizar.sh.
cd "$(dirname "$0")" || exit 1
export DO_NOT_TRACK=1 HYPERFRAMES_NO_TELEMETRY=1
FF="${HYPERFRAMES_FFMPEG_PATH:-ffmpeg}"; mkdir -p ../public/loops prontos/loops
loops=("$@"); [ ${#loops[@]} -eq 0 ] && loops=(emprega-co ecommerce-api doces-da-pati torneio-pebolim wordbomb-helper viudes-pratas atlas vela-atendimento tatil)
node loops.mjs "${loops[@]}" || exit 1
for n in "${loops[@]}"; do
  ${HYPERFRAMES:-npx --yes hyperframes@0.10.59} render "build/loop-$n" -o "prontos/loops/$n.mp4" --fps 30 --quality high --workers 3 || exit 1
  "$FF" -v error -y -i "prontos/loops/$n.mp4" -an -vf scale=1280:-2 -c:v libx264 -preset veryslow -crf 29 -pix_fmt yuv420p -movflags +faststart "../public/loops/$n.mp4"
  "$FF" -v error -y -i "prontos/loops/$n.mp4" -frames:v 1 -vf scale=1280:-2 -c:v libwebp -quality 74 "../public/loops/$n.webp"
done
