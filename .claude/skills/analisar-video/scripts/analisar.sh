#!/usr/bin/env bash
# Extrai tudo o que é preciso para analisar um vídeo (referência ou nosso).
# Uso: bash .claude/skills/analisar-video/scripts/analisar.sh <video.mp4> <pasta_saida> [fps_folha]
# Saída: info.txt (duração, resolução, fps, cortes, volume, silêncios) — a cadência real vem de cadencia.py,
#        folha_XX.png (quadros com o tempo), cortes.png (1 quadro por corte), quadro_*.png (inteiros)
set -euo pipefail
V="$1"; O="$2"; FPS="${3:-}"
mkdir -p "$O"
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
INFO=$(ffprobe -v error -select_streams v -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$V")
AUD=$(ffprobe -v error -select_streams a -show_entries stream=codec_name -of csv=p=0 "$V" || true)
# fps da folha: ~40 quadros no vídeo todo (mínimo 1 a cada 0,5 s em vídeos curtos)
if [ -z "$FPS" ]; then FPS=$(python3 -c "print(min(2, max(0.05, 40/$DUR)))"); fi
CORTES=$(ffmpeg -i "$V" -vf "scale=270:-1,select='gt(scene,0.12)',showinfo" -vsync vfr -f null - 2>&1 | grep -o 'pts_time:[0-9.]*' | cut -d: -f2 | tr '\n' ' ' || true)
NC=$(echo "$CORTES" | wc -w)
VOL=$(ffmpeg -i "$V" -af volumedetect -f null - 2>&1 | grep -E "mean_volume|max_volume" | sed 's/.*\] //' | tr '\n' ' ' || true)
SIL=$(ffmpeg -i "$V" -af silencedetect=n=-35dB:d=0.4 -f null - 2>&1 | grep -c silence_end || true)
{
  echo "arquivo: $V"
  echo "duracao_s: $DUR"
  echo "video (largura,altura,fps): $INFO"
  echo "audio: ${AUD:-nenhum}"
  echo "cortes (mudanca de cena > 0.12): $NC  -> media $(python3 -c "print(round($DUR/max(1,$NC),2))") s por plano"
  echo "tempos dos cortes: $CORTES"
  echo "volume: $VOL"
  echo "pausas na fala (>0,4 s): $SIL"
} > "$O/info.txt"
# folhas de contato com o tempo em cada quadro
ffmpeg -loglevel error -y -i "$V" -vf "fps=$FPS,scale=200:-1,drawtext=text='%{pts\:flt}':x=4:y=4:fontsize=18:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=8x5" "$O/folha_%02d.png"
# 1 quadro logo depois de cada corte (até 40)
i=0
for t in $CORTES; do
  i=$((i+1)); [ $i -gt 40 ] && break
  ffmpeg -loglevel error -y -ss "$(python3 -c "print($t+0.15)")" -i "$V" -frames:v 1 -vf scale=160:-1 "$O/c_$(printf %03d $i).png"
done
if [ $i -gt 0 ]; then
  ffmpeg -loglevel error -y -pattern_type glob -i "$O/c_*.png" -vf "tile=10x4" -frames:v 1 "$O/cortes.png" && rm -f "$O"/c_*.png
fi
# 4 quadros inteiros (resolução real) para ver detalhes de estilo
for p in 0.12 0.38 0.62 0.88; do
  ffmpeg -loglevel error -y -ss "$(python3 -c "print($DUR*$p)")" -i "$V" -frames:v 1 -vf "scale=720:-1" "$O/quadro_$p.png"
done
cat "$O/info.txt"
ls "$O"
