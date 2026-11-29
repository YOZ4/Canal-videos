---
name: analisar-video
description: Analisa um vídeo quadro a quadro (referência de outro canal, um vídeo nosso ou um clipe de movimento) e diz o que dá para aprender/reproduzir no estilo do canal, já traduzido em parâmetros de Remotion. Use quando o usuário mandar um vídeo e pedir para analisar, comparar com o nosso, dizer se dá para reproduzir, estudar movimento/animação/ritmo, ou "o que está diferente".
---

# Analisar vídeo

Eu não "assisto" vídeo: vejo quadros parados. Por isso o método é sempre extrair quadros + números e ler com
cuidado. Responda em português, direto, e termine dizendo **o que dá pra aproveitar e quanto tempo leva**.
Objetivo final: sair da análise com instruções concretas para o Remotion que **evitem movimento robótico** e
**problemas de 3D** (efeito "papel").

## 1. Extrair (sempre igual)
```bash
S=<scratchpad>/analise-<nome>
bash .claude/skills/analisar-video/scripts/analisar.sh <video> $S
python3 .claude/skills/analisar-video/scripts/cadencia.py <video> > $S/cadencia.txt     # vídeo todo
```
- `analisar.sh` → `info.txt` (duração, resolução, FPS do arquivo, nº de cortes e s/plano, volume, pausas),
  `folha_XX.png` (quadros com o tempo), `cortes.png` (1 quadro por plano), 4 quadros inteiros.
- `cadencia.py` → **cadência real** da animação (ver 3.1). Para um trecho: `cadencia.py <video> <ini_s> <fim_s>`.
Leia `info.txt`, `cadencia.txt` e **todas** as folhas.

## 2. Aprofundar onde importa
- **Movimento** (corrida, golpe, pulo, freada, gesto): tira densa no trecho, no FPS do arquivo ou 10–25 fps:
  `ffmpeg -ss <t> -t <dur> -i <v> -vf "fps=15,scale=200:-1,tile=10x3" -frames:v 1 $S/tira.png`
  Com recorte no personagem (melhor para ver detalhes): `-vf "crop=<w>:<h>:<x>:<y>,fps=15,scale=200:-1,tile=10x3"`.
- **Casca de cebola** (sobrepõe 8 quadros: mostra arcos e quem lidera/segue numa imagem só; use num trecho
  de movimento, não num hold): `ffmpeg -ss <t> -i <v> -vf "tmix=frames=8:weights='1 1 1 1 1 1 1 1'" -frames:v 1 $S/cebola.png`.
- **Detalhe de estilo**: quadro inteiro (`quadro_*.png`) — contorno, olhos, proporção, textura, luz.
- **Áudio**: compare pausas (`silencedetect`) com os cortes; volume médio (nosso alvo: ~ -17 dB).

## 3. O que observar (checklist)
1. **Ritmo de edição**: segundos por plano; onde acelera (tensão) e onde respira.

   **3.1 Cadência real × FPS do arquivo** (ver `cadencia.txt`):
   - Anote: FPS do arquivo; **desenhos/s** de fato; trechos em **ones / twos / threes**; **holds** (pose segurada,
     com início/fim e duração); **explosões** (picos de movimento: impacto, smear, chicote).
   - Padrão a procurar: *hold → antecipação curta → explosão em ones → hold de assentamento*. Isso é o que tira o
     ar robótico; cadência constante o tempo todo = robótico.
   - Cuidado: cena com câmera parada e personagem pequeno pode "parecer hold"; confirme na tira recortada.
2. **Personagens**: proporção (cabeça/corpo), contorno, olhos, cores, expressões, quantas vistas aparecem.
3. **Animação**: fluidez (quadro a quadro vs. pose a pose), antecipação/exagero, efeitos (rastro, impacto, linhas).

   **3.2 Quem lidera e quem segue (follow-through / overlap)** — nos trechos de corrida, soco, pulo, freada:
   - Ordem de movimento: **quadril/tronco → cabeça → braços → mãos → cabelo/roupa/acessórios**. Anote o atraso de
     cada parte em **quadros** (ex.: cabeça +2, braços +3, cabelo +5) e quanto cada uma passa do ponto e volta.
   - **Absorção do impacto ao parar/aterrissar**: joelhos dobram? quadril desce? quantos quadros até assentar?
     tem squash? (evitar joelho travado e "parada seca").
   - Arcos: mãos, cabeça e pés fazem curva (bom) ou linha reta (robótico)?
4. **Câmera**: planos (aberto/close), movimento (push-in, chicote, órbita), tremor.

   **3.3 Quando a cena pede 3D** (no nosso, `src/estilo3d/` + `--gl=swangle`):
   - câmera **gira/orbita** em volta do personagem ou objeto (no 2D vira "papel");
   - **perspectiva forçada / profundidade forte** (coisa vindo na direção da câmera, corredor, rua em fuga);
   - **objetos/destroços com volume** no espaço (barra com anilhas, tijolos girando, pedras voando em 3D);
   - **ângulos difíceis** (de cima, contra-plongée extremo, deitado) onde o 2D ficaria torto.
   - **Como casar 3D com 2D**: toon de 3 tons (cel-shading) + contorno pela casca invertida, mesmas cores/proporções
     do `personagens.ts`, mesma luz principal e cor de sombra; se o 2D da cena está em twos, **anime o 3D em twos
     também** (`Math.floor(frame / 2) * 2` nas poses; câmera pode ficar em ones); mesmo acabamento (grão, névoa).

   **3.4 Checklist 3D — só se houver elementos 3D ou indicação de que a cena pede 3D (3.3)**:
   - **Formatos e geometria**: o que está em 3D (personagens, cenário, objetos, pedras/destroços, auras, energia) e
     como as formas são construídas (malhas/primitivas simples, blocos, superfícies curvas, contorno/outline).
   - **Comportamento e física**: rotação, translação, escala; gravidade/peso, inércia, amortecimento (quica? assenta?);
     o ritmo acompanha a cena? (twos quando o 2D está em twos, ou fluido em 24/30 fps — confira com `cadencia.py`
     recortado no objeto 3D).
   - **Câmera e espaço**: posição e trajetória (órbita em volta do alvo, avanço/recuo, plongée/contra-plongée),
     profundidade e escala, distorção de lente (FOV alto = grande-angular), câmera atravessando objetos/chão.
   - **Integração com o 2D e luz**: sombreamento toon/cel-shaded × liso/"plástico"; direção da luz e rim light;
     cores e traço iguais ao 2D; qualidade das transições 2D ↔ 3D (pulo de estilo, troca de escala, corte visível).
   - **Falhas / "cara de 3D cru"**: clipping (partes atravessando outras), poses rígidas ("boneco duro"), paradas
     secas sem overshoot, bordas serrilhadas/estouradas, brilho especular artificial que destoa da cena.
   Use casca de cebola e tira recortada no trecho 3D para ver arcos, pivôs errados e clipping.
5. **Cenário e acabamento**: paleta, textura/grão, névoa, sombras, quantidade de detalhes e piadas visuais.
6. **Texto na tela**: legenda (tamanho, posição, destaque), selos, placares, onomatopeias.
7. **Som**: trilha, efeitos, silêncios, volume.

## 4. Comparar com o nosso (quando pedirem)
Monte uma imagem lado a lado referência × nosso no mesmo momento e salve em `out/`:
`ffmpeg -i ref.png -i nosso.png -filter_complex hstack out/comparacao-<nome>.png` (envie ao usuário).
Rode `cadencia.py` nos dois e compare desenhos/s, holds e explosões.

## 5. Responder
- **O que é** o vídeo (1–2 linhas, com números: duração, cortes, s/plano, FPS × desenhos/s).
- **O que dá pra reproduzir bem**, **o que dá parcialmente** (com % honesto) e **o que não dá** (e por quê).
- **Diferenças vs. o nosso**, por ordem de impacto.
- **Tradução para Remotion** (uma linha por achado, no formato *achado → como fazer*):
  - movimento com peso/quique → `spring({ frame: f - ini, fps, config: { damping, stiffness, mass } })`
    (pesado: mass↑ damping↑; leve/elástico: damping↓); câmera, deslocamentos e HUD → `interpolate` +
    `Easing.bezier/inOut(cubic)` (nunca linear); no nosso kit: `k()`, `kPose()`, `CURVA.antecipa/exagera/quica`.
  - cadência → twos `Math.floor(frame / 2) * 2` (ou threes `/3`) só nos trechos que a referência usa; **holds**
    = repetir a pose N quadros; explosão em ones no impacto.
  - follow-through → atrasar partes em quadros (`pose(f - 2)` na cabeça, `f - 3..4` nos braços, `balancoCabelo`
    no cabelo); overshoot com `CURVA.exagera` ou spring com damping baixo.
  - variação orgânica → `random('seed')` / `noise2D` na amplitude e duração de cada ciclo (nunca loop idêntico).
  - 3D → quais cenas, câmera (órbita/posição+alvo), e o casamento visual do item 3.3.
- **Mini-bloco 3D** — inclua **só se houver elementos 3D ou indicação de uso de 3D** (checklist 3.4):
  - *O que é 3D e como se comporta*: elementos 3D, movimento/física, câmera e integração com o 2D (2–4 linhas).
  - *Funciona × corrigir*: o que já ajuda a cena e quais defeitos ajustar (rigidez, clipping, câmera, luz, transição).
  - *Tradução para Remotion/3D* (`src/estilo3d/`, `--gl=swangle`): ex.: toon de 3 tons + contorno por casca
    invertida (`Personagem3D`); câmera suave com `interpolate` + `Easing.inOut(cubic)` ou `orbita()/orbitaEntre()`;
    cadência sincronizada (`Math.floor(frame/2)*2` nas poses se o 2D estiver em twos); pivôs/escala corrigidos no
    esqueleto (`ik2`); peso/quique com `spring` (mass/damping); FOV menor (~30–40) para evitar distorção; afastar
    ou reordenar partes para eliminar clipping.
- **Quem age em cada ponto** (indique ao lado de cada item):
  - **roteiro** (mudar fala/estrutura/ritmo de narração) → skill `roteiro-de-deus`;
  - **animação/cena/câmera/3D** → skill `video-do-canal` (ou `roteiro-imagens-remotion` quando vier Roteiro 1 + imagens);
  - **revisão** (conferir depois de aplicar) → esta skill (`analisar-video`) nas revisões 1 e 2;
  - **som** (trilha, efeitos, volume) → `video-do-canal` (seção de som).
  (Se forem criados agentes em `.claude/agents/`, use estes mesmos papéis: roteirista, animador, revisor, som.)
- **Plano** (depois da seção 6, se houver roteiro): o que aplicar, estimativa de tempo, e pergunte só o que for decisão dele (ex.: mudar aparência dos personagens).
- Regras: nunca copiar personagens, marcas ou @ de outros canais; avisar se o vídeo usa obra protegida.
- Se o vídeo for referência nova importante, registre o aprendizado em `.claude/skills/video-do-canal/referencias/estilo.md`.

## 6. Análise de Roteiro e Narrativa (quando houver roteiro ou contexto da história)
Quando o vídeo vier com roteiro, sinopse ou contexto da história, avalie também a parte narrativa **antes de fechar
o plano técnico** (seção 5):

- **Função de cada trecho na história**: gancho inicial, setup/explicação, virada de humor ou tensão,
  clímax/transformação e fechamento. Monte uma linha do tempo (s → função) usando as pausas/cortes do `info.txt`.
- **Alinhamento com o estilo das nossas histórias**: premissa *"E se..."* / crossovers; dinâmica Lucas × Diego
  (contraste de reações, provocações); alternância humor/zoeira ↔ momentos sérios/épicos; curiosidade/lógica por
  trás da situação; ritmo de vídeo curto.
- **Ritmo narrativo × ritmo visual**: cortes, pausas, expressões e movimentos acompanham a intenção da fala, da piada
  ou do impacto? Marque trechos **corridos** (ação antes da fala, piada sem pausa) ou **travados** (plano parado
  demais, personagem sem reação). Compare a cadência (`cadencia.py`) com as pausas da narração.
- **O que priorizar na animação**: quais cenas pedem mais expressão facial, mais peso/impacto (hold, hit-stop,
  squash) ou câmera mais dinâmica para sustentar a história.

Na resposta, traga um **mini-bloco Narrativa** (só quando houver roteiro/contexto): linha do tempo das funções,
o que está alinhado/desalinhado com o estilo do canal, e as cenas prioritárias — cada item com **quem age**
(roteiro → `roteiro-de-deus`; animação/cena → `video-do-canal`).

## Limites a dizer quando perguntarem
- Sem transcrição automática aqui (rede bloqueia Whisper): fala só pelo roteiro/pausas.
- Links do YouTube/TikTok não baixam: peça o arquivo (comprimido se passar do limite) ou prints em sequência.
- `cadencia.py` mede o quadro inteiro: fundo animado (chuva, partículas, câmera mexendo) esconde holds do
  personagem — recorte o personagem (`crop`) e rode de novo no trecho.

## Exemplo de leitura (referência "dark animator", espadas)
24 fps no arquivo, mas 12 desenhos/s em média: hold de 1,6 s → 2–3 s em threes → **explosão em ones** no ataque
(5–8 s), com holds curtos de 0,3–0,5 s entre golpes. Tradução: poses seguradas com respiração mínima, antecipação
de 4–6 quadros, golpe em ones com smear/rastro, hold de 6–12 quadros no fim de cada golpe.
