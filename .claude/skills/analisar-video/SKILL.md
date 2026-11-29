---
name: analisar-video
description: Analisa um vídeo quadro a quadro (referência de outro canal, um vídeo nosso ou um clipe de movimento) e diz o que dá para aprender/reproduzir no estilo do canal. Use quando o usuário mandar um vídeo e pedir para analisar, comparar com o nosso, dizer se dá para reproduzir, estudar movimento/animação/ritmo, ou "o que está diferente".
---

# Analisar vídeo

Eu não "assisto" vídeo: vejo quadros parados. Por isso o método é sempre extrair quadros + números e ler com
cuidado. Responda em português, direto, e termine dizendo **o que dá pra aproveitar e quanto tempo leva**.

## 1. Extrair (sempre igual)
```bash
bash .claude/skills/analisar-video/scripts/analisar.sh <video> <scratchpad>/analise-<nome>
```
Gera `info.txt` (duração, resolução, fps, nº de cortes e tempo médio por plano, volume, pausas), `folha_XX.png`
(quadros com o tempo), `cortes.png` (1 quadro por plano) e 4 quadros inteiros. Leia `info.txt` e **todas** as folhas.

## 2. Aprofundar onde importa
- **Movimento** (corrida, golpe, pulo, gesto): tira densa no trecho, 10–25 fps:
  `ffmpeg -ss <t> -t <dur> -i <v> -vf "fps=15,scale=200:-1,tile=10x3" -frames:v 1 tira.png`
  Conte poses-chave, antecipação, exagero, quadros "segurados" (hold), animação em 2s, borrão/smear.
- **Detalhe de estilo**: quadro inteiro (`quadro_*.png`) — contorno, olhos, proporção, textura, luz.
- **Áudio**: se tiver fala, compare `silencedetect` com o ritmo dos cortes; volume médio (nosso alvo: ~ -17 dB).

## 3. O que observar (checklist)
1. **Ritmo**: segundos por plano; onde acelera (tensão) e onde respira.
2. **Personagens**: proporção (cabeça/corpo), contorno, olhos, cores, expressões, quantas vistas aparecem.
3. **Animação**: fluidez (quadro a quadro vs. pose a pose), antecipação/exagero, efeitos (rastro, impacto, linhas).
4. **Câmera**: planos (aberto/close), movimento (push-in, chicote, órbita), tremor; se gira em volta de personagem → no nosso, isso pede **3D** (`src/estilo3d/`).
5. **Cenário e acabamento**: paleta, textura/grão, névoa, sombras, quantidade de detalhes e piadas visuais.
6. **Texto na tela**: legenda (tamanho, posição, destaque), selos, placares, onomatopeias.
7. **Som**: trilha, efeitos, silêncios, volume.

## 4. Comparar com o nosso (quando pedirem)
Monte uma imagem lado a lado referência × nosso no mesmo momento e salve em `out/`:
`ffmpeg -i ref.png -i nosso.png -filter_complex hstack out/comparacao-<nome>.png` (envie ao usuário).

## 5. Responder
- **O que é** o vídeo (1–2 linhas, com números: duração, cortes, s/plano).
- **O que dá pra reproduzir bem**, **o que dá parcialmente** (com % honesto) e **o que não dá** (e por quê).
- **Diferenças vs. o nosso**, por ordem de impacto.
- **Plano**: o que aplicar, estimativa de tempo, e pergunte só o que for decisão dele (ex.: mudar aparência dos personagens).
- Regras: nunca copiar personagens, marcas ou @ de outros canais; avisar se o vídeo usa obra protegida.
- Se o vídeo for referência nova importante, registre o aprendizado em `.claude/skills/video-do-canal/referencias/estilo.md`.

## Limites a dizer quando perguntarem
- Sem transcrição automática aqui (rede bloqueia Whisper): fala só pelo roteiro/pausas.
- Links do YouTube/TikTok não baixam: peça o arquivo (comprimido se passar do limite) ou prints em sequência.
