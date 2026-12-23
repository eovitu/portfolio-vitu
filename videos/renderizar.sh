#!/usr/bin/env bash
# Gera os MP4 em videos/prontos. Uso: bash videos/renderizar.sh [filme...]
# Precisa do ffmpeg no PATH, ou de HYPERFRAMES_FFMPEG_PATH e HYPERFRAMES_FFPROBE_PATH.
cd "$(dirname "$0")" || exit 1
export DO_NOT_TRACK=1 HYPERFRAMES_NO_TELEMETRY=1
mkdir -p prontos
filmes=("$@"); [ ${#filmes[@]} -eq 0 ] && filmes=(ecommerce-api doces-da-pati torneio-pebolim wordbomb-helper viudes-pratas atlas emprega-co vela-atendimento tatil)
node montar.mjs "${filmes[@]}" || exit 1
for f in "${filmes[@]}"; do
  ${HYPERFRAMES:-npx --yes hyperframes@0.10.59} render "build/$f" -o "prontos/$f.mp4" --fps "${FPS:-60}" --quality high --workers "${WORKERS:-3}" || exit 1
done
