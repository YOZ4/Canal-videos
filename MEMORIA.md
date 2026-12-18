# Memória do projeto (leia no início de toda sessão)

Diário de tudo o que já foi feito, decidido e aprendido com o dono do canal, para nenhuma sessão nova perder o
progresso. **Atualize este arquivo ao fim de cada pedido** (o que foi feito, o que ele aprovou/rejeitou, o que ficou
pendente) e faça commit + push junto com o trabalho.

## Quem é o usuário e como trabalhar com ele
- Fala português, **não é programador**: explique em linguagem simples, sem jargão.
- Sempre quer: **estimativa de tempo**, **duas revisões** antes de entregar (1: mecânica/rigidez, 2: ritmo/fluidez/peso),
  e no final **"o que ainda dá para melhorar"** + tempo gasto. Liste o que foi encontrado e o que foi ajustado em cada revisão.
- Entrega: mandar o MP4 no chat (SendUserFile) e salvar no GitHub. O GitHub não aceita arquivo > 100 MB:
  o vídeo em qualidade máxima vai só no chat (`out/*-alta.mp4`, no .gitignore); no git vai a versão leve
  (`ffmpeg -c:v libx264 -preset slow -b:v 7200k -maxrate 8500k -bufsize 14000k -c:a copy`).
- Às vezes manda o roteiro em prints (não consegue copiar texto). Transcreva para `roteiros/<nome>.txt`.
- Quando pede "só pra deixar no seu sistema", é para criar a ferramenta sem refazer vídeo.
- Não instalar skills/plugins de terceiros: trazer as técnicas para dentro do nosso Remotion.
- Ele quer que **toda a memória/progresso fique salva no repositório** (este arquivo + CLAUDE.md + skills).

## Decisões de estilo (aprovado ✅ / rejeitado ❌)
- ✅ Estilo 2D vetorial com Lucas (camiseta amarela nº 3, cacheado) e Diego (topete marrom, camiseta verde).
- ✅ Estilo "JJK S2" (24 qps, personagens de 2 em 2 quadros, sombra dura por partes, luz de recorte, grade de cor,
  granulado 4). No Broly pediu "tudo no estilo JJK, adaptando os protagonistas ao ambiente" (luz/cor do cenário).
- ✅ **Vista de cima** (VistaCima.tsx) — "ficou incrível".
- ✅ `FilmeMudo` para flashback. ❌ Os outros acabamentos de Pintura.tsx (contorno fervendo, anos 50, aquarela...) só se pedir.
- ❌ **Câmera em perspectiva (rotateX) nos bonecos 2D** — ficou estranho (boneco esticado). Use Camera2D (camBaixa,
  camAlta, camDetalhe, Camada, PrimeiroPlano).
- ✅ Personagem inspirado em anime pode ter visual parecido quando ele pede explicitamente (pediu "o Broly normal
  mesmo" → Lucas transformado de cabelo verde espetado, sem camisa, faixa amarela). Nunca copiar personagens/marcas/@ de outros canais.

## Histórico (mais antigo → mais novo)
1. **Primeiros testes**: LucasSaiyajin (3D girando), TesteEstilo (bonecos 3D), TesteAnimacao (2D). Escolhido o 2D.
2. **"E se você virasse um Saiyajin?"** (`src/videos/Saiyajin2D`, v1→v3; `out/saiyajin-v3.mp4`).
3. **Luta teste** Lucas × Diego (`src/videos/Luta/LutaTeste.tsx`, cartão VS, hit-stop, inversão de cor).
4. **Caçadores parte 1** (`src/videos/Cacadores`, narração + roteiro, v1→v4 com duas revisões; `out/cacadores-parte1-v4.mp4`).
   Criada a skill `video-do-canal` (fluxo narração → MP4). PR #1 juntado na main.
5. **Corrida real** (corrida.ts, TesteCorrida/TesteCorrida2): pé plantado, vistas frente/costas/3/4.
6. **Acabamentos à mão** (Pintura.tsx, TesteAcabamento). Só o FilmeMudo agradou.
7. **Skill `analise-movimento-remotion`** (referência de vídeo → movimento anti-robótico, 3 passos, 2 revisões).
   Testes: TesteMovimento (v1) e TesteMovimento2 (pulo melhorado, corrida brutal v2, corrida ninja `ninja2`, luta com
   mortal/choque/cruzamento). Volume final passou a −14 LUFS com compressor + ajuste em laço (`finalizar.sh`).
8. **Estilo JJK S2** (EstiloJJK.tsx, TesteJJK v1/v2): parâmetros tirados de 3 vídeos de referência. Sombra por partes
   (`cel` no Boneco2D, pesa ~25% no render). Pergunta dele "isso deixa o vídeo mais lento?": sim, no render
   (estilo antigo ~12 s por 2 s de vídeo; JJK completo ~64 s por 2 s), não no vídeo.
9. **Ângulos 2D** (Camera2D.tsx, FolhaAngulos) + **vista de cima animada** (BonecoCima, PlanoCima, RastroCima, RachaCima)
   — feitos "só para o sistema", sem refazer vídeo.
10. **Episódio "Fúria Verde" / Broly** (`src/videos/Broly`, composição `Broly`, 24 qps, 1 min 34 s):
    - Áudio `public/narracao/broly.mp3`, roteiro `roteiros/broly.txt` (`D|fala`/`L|fala`, 36 falas), `tempo.ts` com
      `F(n)`/`FF(n)` (início/fim da fala n), `falando()`, `LEGENDAS`. Mesma voz para os dois: quem fala segue o roteiro.
    - 6 cenas: gancho noturno com cidade destruída → "CINCO MINUTOS ANTES" (rua de dia) → transformação (cabelo verde,
      cresce, camiseta rasga, clarão) → efeito colateral → esfera de energia explode no céu → "DIEGO!" e perseguição.
    - Novos: `LUCAS_FURIA`/`LUCAS_PODER` (personagens.ts: `cabeloPoder`, `olhosVazios`, `musculos`, `faixa`),
      boca de fúria (sorriso ≤ −0.7), `posMao()`, `RuaAnime`/`Carro`/`ColunaFumaca`/`CeuExplosao` (CenariosBroly.tsx),
      `GradeJJK tom` (teal | dia | verde | noiteVerde).
    - v1 (`out/furia-verde.mp4`): revisões corrigiram personagens encostando, Diego atrás do Lucas, rosto de susto
      que parecia sorriso, aura/brilho verde fortes demais, grito com a cabeça cortada.
    - v2 (`out/furia-verde-v2.mp4`), pedida por ele ("adicionar todos"): gestos do Lucas gigante nas falas (lista
      `GESTOS` com mola e antebraço atrasado 2 quadros), corrida pesada (ciclo 26 quadros, afunda/achata, tremor +
      racha + poeira + som a cada pisada), Diego tremendo e suando de medo (`MEDO`/`GOTAS`), close de baixo da esfera
      com energia sendo puxada (CorrentesAura), sons de rua de dia (`passaros.wav`, `transito.wav`) e silêncio da
      música antes do "DIEGO!". Render final: ~66 min em resolução total.
    - PR #2 aberto para juntar tudo na main.
11. **Memória do projeto**: criado este `MEMORIA.md` (ele pediu para guardar todo o progresso no repositório).
12. **Equipe de 4 agentes** (pedido e desenhado pelo usuário), em `.claude/agents/`, rodando em esteira com arquivos em
    `producao/<episodio>/` (guia: `producao/README.md`):
    1. `roteiro-visual` — roteiro por cenas (ação, emoção, ritmo, cenário exato) + kit de imagens de referência ligado a cada momento.
    2. `direcao-visual` — paleta, sombra dura, luz de recorte, planos/câmera, expressões e movimento em fases (2 em 2, holds, smears, tremor).
    3. `animador-remotion` — código Remotion anti-robótico (modelo: src/videos/Broly) e aplica os ajustes do revisor.
    4. `revisor-qualidade` — revisões 1 e 2 com ajustes cirúrgicos (não edita código).
    Ainda não foram usados num episódio: o próximo vídeo é o primeiro teste da esteira.

13. **3 skills próprias a partir de prints de skills de terceiros** (ele mandou 11 prints; não tinha os links).
    Análise: valiam motion design, 3D (Three.js) e desenho à mão; descartadas Animation Designer/Flutter (interface de app),
    HyperFrames (faz o mesmo que o Remotion), Motion Skill (Nano Banana/Kling, IA paga externa), Manim, 77 estilos,
    Huashu e JS animation (já temos trilha/SFX por código). Criadas, sem instalar nada de fora:
    `motion-design` (`coreografia.ts`), `desenho-a-mao` (`Desenho.tsx` + fonte Patrick Hand OFL), `cena-3d` (`Objeto3D.tsx`,
    toon + contorno, esfera de energia/planeta). Ligadas aos 4 agentes. Teste: composição `TesteFerramentas`
    (`out/teste-ferramentas.mp4`, 17 s: infográfico em cascata → Lucas no quadro branco → esfera 3D nas mãos do Lucas).
    Os agentes e esta memória estavam num branch que não tinha ido para a main; foram trazidos para o branch desta sessão.

14. **Fichas dos personagens** (composições `FichaLucas`/`FichaDiego`, `src/videos/Folha/FichaPersonagem.tsx`,
    PNG em `out/personagens/ficha-lucas.png` e `ficha-diego.png`): 6 vistas (frente, 3/4 esq/dir, lado dir/esq, costas)
    + 14 expressões prontas (normal, feliz, rindo, falando, confiante, debochado, pensativo, sério, bravo, fúria, triste,
    medo, surpreso, cansado + envergonhado, chorando, apaixonado, com nojo). Novos campos opcionais no Rosto:
    `vergonha`, `lagrimas`, `coracao`, `nojo` (0..1; funcionam de frente e de perfil).
    Depois: + pânico, fome, dormindo, chocado e exemplos de meia intensidade (corado, marejado, suando) = 25 rostos.
    Mais campos: `espiral`, `suor`, `baba`, `dormindo` (bolha = valor; animar para encher/esvaziar), `palido`
    (perde a cor e o queixo derrete), `pupila` (0.4 = choque). Boca aberta com sorriso ≤ −0.4 vira boca de cantos caídos.
    **Vista 3/4 refeita** (ele achou errada): rosto gira como uma bola (olhos, nariz, boca, sobrancelhas e orelha
    juntos; a orelha antes ficava "descolada" fora da cabeça), nariz ganha lateral, ombro/braço de longe vai para
    trás do tronco, quadril e pés acompanham. Afeta todos os vídeos que usam `vira` (para melhor). Os valores de cada expressão estão na lista `EXPR` do arquivo — reaproveitar nos episódios.
15. **Jogo ZERYN (2026-12-14)** — projeto à parte, em outro repositório privado: **YOZ4/zeryn** (não fica aqui).
    RPG de ação mobile em pixel art (Vite + TypeScript + Canvas, Capacitor para Android/Play Store), personagem YOZEN,
    habilidade Deus do Trovão, goblins e orcs. Memória e decisões do jogo ficam em `MEMORIA.md` daquele repositório.
    v0.2 (mesmo dia): Chloe jogável, menu, energia, baús/itens/joias, Fogo e Terra, músicas — detalhes no repo do jogo.
    v0.3 (mesmo dia): arte no carregamento, menu em 2 páginas, 4 espaços de baú, diário, baús e poderes no mapa.
    v0.4 (mesmo dia): lobby em 3 páginas com maquete da Vila Selvagem, nível dos heróis por peças, cartas de talento, novos goblins.
    v0.5 (mesmo dia): página HERÓIS com a arte dele, trajes de Natal por missões, passe de batalha, Infinito sem limite de nível, menos ouro, Chloe sem ricochete, mais colorido (commit 64cd2e4).
    v0.6 (mesmo dia): tela HERÓIS no layout do vídeo de referência, fusões épicas, máx. 4 habilidades, level up sem status básico, partidas mais curtas, perfil com nome/foto/ID/amigos, checklist LANCAMENTO.md (commit 869b832).
    v0.7 (mesmo dia): Mundo 2 Cemitério (mortos-vivos, bruxo, necromante, Rei Esqueleto), heróis Travis (foice/execução) e Scott (facão+revólver de prata), animação da 1ª fusão, tela de carregamento nova, loja de joias (stub), cartas só no Mundo 2, tutoriais (commit 8dcebb8).
    v0.8 (2026-12-15): rostos novos da Chloe/YOZEN, corpos dos heróis em partida com sprites LPC (crédito obrigatório, CREDITOS.md + tela CRÉDITOS; itch.io é bloqueado aqui), fantasma no Cemitério, músicas do cemitério/chefe, aba CÓDIGOS com PICO = 10.000 joias (commit 872eb13).
    v0.9 (mesmo dia): bonecos em partida = folhas chibi do usuário (arma na mão, Natal com gorro), miniatura de traje com rosto+gorro, LPC removido (commit 7e9124e). Ele vai mandar mais folhas.
    v0.10 (mesmo dia): "HUD" = foto grande da Chloe/YOZEN na tela HERÓIS → recorte das folhas (+ Natal); todos os monstros com arte das folhas orc/Vorth, do tamanho dos heróis; revólver do Scott visível (commit d223ba1).
    v0.11 (mesmo dia): documento colado de novo → habilidades Belzebu/Escuridão/Vento, 15 fusões com nome, imbuir arma Nv3, cartas de level up por categoria, cofre Obsidian em docs/obsidian (commit 41dfda8 no zeryn).
- ZERYN v0.12 (2026-12-15, repo YOZ4/zeryn commit 9fc981a): Scott com revólver visível e corrida corrigida; ícones/efeitos novos das habilidades (folhas dele, recorte provisório); chefes Grukhar e Vorth jogáveis (20 vitórias por mundo ou código DAVI, 2 usos); andar frente/costas; morte animada dos monstros; lâmina imbuída colorida.
- ZERYN v0.12.1 (commit 34589f9): chefes sem quadrado escuro no lobby, fotos novas dos chefes, baús abrem sozinhos; mandei ideias (passivas/especiais/trajes dos chefes, mecânicas, layout, fases) e espero ele escolher.
- ZERYN plano v0.13 decidido (docs/obsidian/ZERYN/00-Visao/Plano v0.13.md no repo zeryn): sem ultimate; Pisão (Grukhar), Exército dos Mortos (Vorth); eventos/hordas/mini-chefe/itens no chão/evolução de arma/fases com objetivo/coleção/lobby novo/mapa de fases; M1 só orcs, M2 só esqueletos. ESPERAR o vídeo dele e analisar antes de implementar.

## Pendências / ideias que ele ainda pode pedir
- Testar a esteira de 4 agentes no próximo episódio e ajustar os arquivos dos agentes com o que ele achar.
- Gesto de "mão na cabeça" no Lucas gigante (o braço atual não alcança a cabeça; virou punho tremendo).
- Fuga do Diego com corrida de pânico (braços se debatendo, olhando para trás) — hoje usa a corrida comum.
- Usar as 3 skills novas num episódio de verdade e ver o que ele acha (3D: medir tempo de render antes).
- Referência analisada (vídeo de 60 s de lista "5 plugins", mascote no canto): ritmo = 1 elemento novo a cada 0,5–1 s
  sincronizado com a palavra, fundo muda de cor a cada tópico (creme ↔ laranja) com listras diagonais andando,
  título em "carimbo" inclinado, legenda em blocos de 3 palavras (cada palavra numa etiqueta), cartões de interface
  (janela, barra de progresso, checklist, terminal digitando, diagrama em estrela, lixeira, funil), mascote reagindo
  (linhas de susto, piscadinha, lupa). Proposta: kit `Infografico.tsx` + Lucas apresentador no canto. Aguardando ele decidir.
  Ele queria na verdade o CONTEÚDO do vídeo (5 plugins do Claude Code: OmniRoute, Claude Mem, Headroom, Claude Setup,
  Task Observer). Conclusão: nenhum vale instalar aqui (sessão na nuvem, container apagado no fim; memória já é a
  MEMORIA.md no repo; roteador para outras IAs e compressor de tokens pioram qualidade/risco). Ideias aproveitáveis:
  gancho de início de sessão (feito, ver Lições técnicas) e atualizar skills com as lições de cada episódio.
- Som de caneta (`caneta.wav`) para o quadro branco ainda não foi sintetizado.
- Mais episódios no estilo JJK reaproveitando `src/videos/Broly` como modelo.

## Lições técnicas (para não repetir erros)
- Render: sempre `--browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`.
- Para conferir quadros soltos: `npx remotion bundle --out-dir=<pasta>` uma vez e depois `npx remotion still <pasta> Broly x.png --frame=N --scale=0.25`
  **um por vez** (vários em paralelo estouram a memória).
- `interpolate` exige entrada estritamente crescente: no volume de trilha dentro de `<Sequence from=X>`, o tempo é local (f − X).
- Gancho de início de sessão (`.claude/hooks/session-start.sh`, registrado em `.claude/settings.json`) instala npm,
  numpy e ffmpeg sozinho (só reinstala se package.json/lock mudar). Se o tsc reclamar de dependências: `npm install`. Alinhamento: `alinhamento.json` é `{duracao, trechos, palavras}`.
- No estilo JJK, o desenho anda de 2 em 2 (`dois(f)`), mas câmera, aura e partículas andam a cada quadro.
- Lado do braço no Boneco2D de frente: `bracoD` fica do lado direito da tela; ombro 90° = braço na horizontal.
- Revisão rápida: folha de quadros `ffmpeg -vf "fps=0.5,scale=180:-1,tile=8x6"` + `scripts/tira.sh` nos momentos-chave.
- 2026-12-15: (outro repo) ZERYN v0.13 entregue (fases com estrelas, ondas/horda/mini-chefe/sacerdotisa, Caça, x1,5/x2, orcs/esqueletos com trajes, animações de moscas/trevas/vento); nada mudou neste projeto.
- 2026-12-15: (outro repo) ZERYN v0.14 entregue (normal mais difícil, fases 5–7 min/chefe 10 min, 2 fusões, reviver, elites, dicas, energia 50, nuvem Firebase e compras Google Play); nada mudou neste projeto.
- 2026-12-16: (outro repo) ZERYN v0.15 entregue (agente de QA + robô explorador, heróis do mesmo tamanho, Scott só facão, golpe imbuído por elemento, ilha nova sem bonecos); nada mudou neste projeto.
- 2026-12-16: (outro repo) ZERYN v0.16 entregue (arte nova do usuário em todas as habilidades: ícones por nível, 12 fusões com arte, níveis no mapa, impactos animados, golpe imbuído); nada mudou neste projeto.
- 2026-12-16: (outro repo) ZERYN v0.17 entregue (agente de recorte de arte + ferramenta que tira fundo, 3 fusões que faltavam com arte, raio/fogo/terra animados quadro a quadro; armas não vão mudar); nada mudou neste projeto.
- 2026-12-17: (outro repo) ZERYN v0.18 entregue (página BATALHA do lobby refeita pelo mockup); nada mudou neste projeto.
- 2026-12-17: (outro repo) ZERYN v0.19 entregue (moinho girando, janelas à noite, tela HERÓIS refeita pelo mockup); nada mudou neste projeto.
- 2026-12-17: (outro repo) ZERYN v0.20 entregue (página TALENTOS refeita pelo mockup: cartas 3x4 com moldura dourada, total de estrelas, SORTEAR); nada mudou neste projeto.
- 2026-12-17: (outro repo) ZERYN v0.21 entregue (HUD da partida refeito + as 15 fusões animadas quadro a quadro); nada mudou neste projeto.
- 2026-12-17: (outro repo) ZERYN v0.22 entregue (escolha de cartas redesenhada); nada mudou neste projeto.
- 2026-12-17: (outro repo) ZERYN v0.23 entregue (sacerdotisa nova + tela de bênçãos + Enxame Elétrico em tornado); nada mudou neste projeto.
- 2026-12-17: (outro repo) ZERYN v0.24 entregue (tela da supercarga + 15 fusões com movimento de verdade); nada mudou neste projeto.
- 2026-12-17: (outro repo) ZERYN v0.25 entregue (tela de evolução de arma); nada mudou neste projeto.
- 2026-12-17: (outro repo) ZERYN v0.26 entregue (tela de imbuir arma + roupa do Scott consertada); nada mudou neste projeto.
- 2026-12-17: (outro repo) ZERYN v0.27 entregue (coleção de 4 baús + tela de saque + baús de estrelas); nada mudou neste projeto.
- 2026-12-17: (outro repo) ZERYN v0.28 entregue (8 itens coletáveis com arte nova); nada mudou neste projeto.
- 2026-12-18: (outro repo) ZERYN v0.29 entregue (feedback visual de coleta: rastro do ímã, absorção por item, plaquinha, HUD acendendo); nada mudou neste projeto.
- 2026-12-18: (outro repo) ZERYN v0.30 entregue (efeitos de combate novos quadro a quadro: corte, impacto, crítico, estados, morte, elites); nada mudou neste projeto.
- 2026-12-18: (outro repo) ZERYN v0.31 entregue (herói escolhido com traje e arma imbuída na vitória, derrota, imbuir e evolução de arma); nada mudou neste projeto.
- 2026-12-18: (outro repo) ZERYN v0.32 entregue (ataque profissional do Vorth herói: 8 quadros, fases, arco roxo no impacto); nada mudou neste projeto.
- 2026-12-18: (outro repo) ZERYN v0.33 entregue (Vorth com andar novo e golpe para cima/baixo; Yozen com arte nova: parado, correndo, ataque com katana e arcos violeta); nada mudou neste projeto.
- 2026-12-18: (outro repo) ZERYN v0.33.1 (prompt dos diretores Gemini/ChatGPT e catálogo de imagens atualizados; arma sem xadrez na tela de evolução); nada mudou neste projeto.
- 2026-12-18: (outro repo) ZERYN v0.34 (Yozen ataca para baixo/cima com folha nova, arco do corte em camada seguindo a katana, corte amarelo menor/transparente); nada mudou neste projeto.
- 2026-12-18: (outro repo) ZERYN v0.35 (Scott redesenhado com corrida e facão em 8 direções, Yozen com 4 diagonais, artes de seleção/vitória/derrota); nada mudou neste projeto.
- 2026-12-18: (outro repo) ZERYN v0.35.1 (prompt dos diretores Gemini/ChatGPT reescrito completo para a v0.35 + catálogo de 30 pranchas e 6 vídeos); nada mudou neste projeto.
- 2026-12-18: (outro repo) ZERYN v0.36 (level up em 4 faixas, mods do ataque básico, pausa/HUD novos, baús e sons novos); nada mudou neste projeto.
- 2026-12-18: (outro repo) ZERYN v0.37 (Vorth seleção nova, partida menos poluída, equipamento com pergaminhos, loja nova com baús/chaves/ofertas, ícones novos); nada mudou neste projeto.
- 2026-12-18: (outro repo) ZERYN v0.38 (perfil, passe e mapa de fases no visual novo; brilho por raridade e momento lendário no baú x10); nada mudou neste projeto.
