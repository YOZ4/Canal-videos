"""Mede a CADÊNCIA REAL da animação (não o FPS do arquivo).

Compara cada quadro com o anterior (diferença média de pixels, em escala de cinza reduzida).
Quadro quase igual ao anterior = "repetido" → a animação está em twos/threes ou num hold.

Uso: python3 cadencia.py <video> [inicio_s] [fim_s] [limiar]
Saída: resumo geral + tabela por segundo (desenhos/s, cadência, holds) + trechos de hold e de explosão.
"""
import subprocess
import sys

import numpy as np

V = sys.argv[1]
INI = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0
FIM = float(sys.argv[3]) if len(sys.argv) > 3 else None
LIM = float(sys.argv[4]) if len(sys.argv) > 4 else 0.6  # diferença média (0-255) abaixo disso = quadro repetido

fps_txt = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", V], capture_output=True, text=True).stdout.strip().split(",")[0]
num, den = (fps_txt.split("/") + ["1"])[:2]
FPS = float(num) / float(den)
W, H = 96, 170
cmd = ["ffmpeg", "-loglevel", "error", "-ss", str(INI), "-i", V]
if FIM:
    cmd += ["-t", str(FIM - INI)]
cmd += ["-vf", f"scale={W}:{H},format=gray", "-f", "rawvideo", "-"]
raw = subprocess.run(cmd, capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
if len(fr) < 3:
    sys.exit("vídeo curto demais")
dif = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2))
novo = np.concatenate([[True], dif > LIM])  # quadro com desenho novo?
n = len(fr)
print(f"FPS do arquivo: {FPS:g} | quadros analisados: {n} ({INI:.1f}s → {INI + n / FPS:.1f}s) | limiar {LIM}")
desenhos = novo.sum()
print(f"Desenhos novos: {desenhos} → média {desenhos / (n / FPS):.1f} desenhos/s (de {FPS:g} possíveis)")


def cad(r):
    if r > 0.85:
        return "ones"
    if r > 0.42:
        return "twos"
    if r > 0.26:
        return "threes"
    if r > 0.05:
        return "lento/holds"
    return "HOLD (parado)"


print("\nPor segundo (desenhos/s · cadência · movimento médio):")
seg = int(round(FPS))
for i in range(0, n, seg):
    bloco = novo[i : i + seg]
    mov = dif[max(0, i - 1) : i + seg - 1].mean() if i + seg - 1 > 0 else 0
    r = bloco.mean()
    barra = "█" * int(min(30, mov * 3))
    print(f"  {INI + i / FPS:6.1f}s  {bloco.sum():3d}/s  {cad(r):14s} {mov:5.1f} {barra}")

# holds: sequência de quadros repetidos >= 6 (0,2 s a 30fps)
print("\nHolds (pose segurada ≥ 6 quadros):")
i = 0
achou = False
while i < n:
    if not novo[i]:
        j = i
        while j < n and not novo[j]:
            j += 1
        if j - i >= 6:
            print(f"  {INI + (i - 1) / FPS:6.2f}s → {INI + j / FPS:6.2f}s  ({j - i + 1} quadros)")
            achou = True
        i = j
    else:
        i += 1
if not achou:
    print("  nenhum")

# explosões: picos de movimento (> 3x a mediana) — impactos, smears, cortes rápidos
med = np.median(dif) + 1e-6
picos = np.where(dif > max(3 * med, 8))[0]
print(f"\nExplosões de movimento (diferença > {max(3 * med, 8):.1f}): {len(picos)} quadros")
grupos = []
for p in picos:
    if grupos and p - grupos[-1][-1] <= 2:
        grupos[-1].append(p)
    else:
        grupos.append([p])
for g in grupos[:30]:
    print(f"  {INI + (g[0] + 1) / FPS:6.2f}s  ({len(g)} quadro(s), pico {dif[g].max():.0f})")
print("\nObs.: cortes de cena também aparecem como explosão; confira nas folhas. Panos de fundo com câmera parada")
print("e só um personagem pequeno mexendo podem parecer 'hold' — aumente o recorte/zoom se precisar.")
