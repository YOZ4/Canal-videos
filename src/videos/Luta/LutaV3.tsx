/**
 * Luta Lucas × Diego — v3 (base: v2 + revisão do agente revisor + técnicas da ref. "execução"):
 *  - CHÃO 3D (Chao3D) sincronizado com a câmera 2D: personagens 2D em twos pisando num chão com perspectiva real.
 *  - RASTROS longos: arco branco 6–10 q que some em fade + FITA colorida seguindo o pé/lâmina (5 q de histórico).
 *  - IMPACTO "nanquim": 2 q P&B com respingos → 2 q branco → pose final (troca o pisca-pisca de 18 q da v2;
 *    nunca mais de 3 clarões de tela cheia por segundo — fotossensibilidade).
 *  - Combo com clarão LOCAL (não tela cheia); closes nos olhos antes do golpe final; closes no "ronc".
 * Histórico v2: (15 s, 30 fps), refeita com a reanálise das referências:
 *  - CADÊNCIA: personagens em twos no "calmo", ones nas explosões; HOLDS de 6–12 quadros depois de cada golpe
 *    (remapeamento de tempo `tAnim`), hit-stop no impacto (câmera continua tremendo em ones).
 *  - FOLLOW-THROUGH: quadril lidera; cabeça +2, braço que não golpeia +3, cabelo +5 (balancoCabelo) quadros.
 *  - GOLPES: antecipação 4–6 q → golpe em ones com SMEAR (fantasmas + arco branco 2 q) → hold de assentamento.
 *  - COMBO (ref. blocos): 4 chutes a cada 6 q, clarão de 1–2 q + anel de choque por acerto, contador x1..x4.
 *  - IMPACT FRAMES (ref. Visar): 18 q de arte abstrata alternando preto/branco/vermelho com silhuetas.
 *  - ATERRISSAGEM: joelhos dobram, squash 3 q, assenta em ~8 q (nunca parada seca).
 * Tudo 2D: nenhuma câmera gira em volta de personagem (critério 3D da skill analisar-video).
 */
import { AbsoluteFill, Html5Audio, Sequence, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { Boneco2D, PERFIL_BASE, ROSTO_BASE, posCabeca, posPe, type Pose, type Rosto } from "../../estilo2d/Boneco2D";
import { CHAO_Y, RuaNoite } from "../../estilo2d/Cenario2D";
import { Chao3D } from "../../estilo3d/Chao3D";
import { Gota, Poeira } from "../../estilo2d/Efeitos2D";
import { AURA_DIEGO, AuraForte } from "../../estilo2d/Aura";
import { Chamas, CorteArco, Faiscas, Fumaca, OndaChoque, Onomatopeia, Rastro } from "../../estilo2d/EfeitosLuta";
import { CURVA, balancoCabelo, k, kPose, kRosto, piscar, respira, tremor } from "../../estilo2d/anim";
import { Espada } from "../../estilo2d/Objetos";
import { DIEGO, LUCAS, type Design } from "../../estilo2d/personagens";
import { Selo } from "../../estilo2d/UI";
import { PoeiraFlutuante } from "../../estilo2d/Acabamento";
import { Textura } from "../../estilo2d/chibi/RuaTexturizada";
import { FONTE_ROTULO } from "../../estilo/fontes";
import { Som } from "../Cacadores/comum";

export const DURACAO = 450;
const ESC = 0.7;

// ---------------- roteiro (frames, 30 fps) ----------------
const OLHO_L = 36;
const OLHO_D = 48;
const ANT1 = 60; // antecipação da corrida
const DASH1 = 66;
const CHOQUE1 = 78;
const HITS = [92, 98, 104, 112]; // combo de chutes
const ERGUE = 126; // Diego ergue a espada (antecipação longa)
const CORTE = 136;
const MORTAL = 138;
const POUSO = 160;
const CARGA = 186;
const ANT2 = 248;
const DASH2 = 256;
const CHOQUE2 = 266;
const IMPACTO_FIM = CHOQUE2 + 5;
const DEPOIS = IMPACTO_FIM;
const RONCO = 340;
const QUEDA = 352;
const RONCO_D = 378;
const QUEDA_D = 388;

/** remapeia o tempo da ANIMAÇÃO dos personagens: holds depois dos golpes + twos fora das explosões */
const HOLDS: [number, number][] = [
  [CHOQUE1, CHOQUE1 + 7], // hit-stop do 1º choque
  ...HITS.map((h) => [h, h + 2] as [number, number]), // micro hit-stop por chute
  [CORTE + 2, CORTE + 6],
  [POUSO + 3, POUSO + 9], // segura o agachamento do pouso
  [DEPOIS, DEPOIS + 24], // pose final congelada (samurai)
];
const EXPLOSOES: [number, number][] = [
  [DASH1, CHOQUE1 + 14],
  [HITS[0] - 3, HITS[3] + 6],
  [CORTE - 2, POUSO + 12],
  [DASH2, CHOQUE2],
  [QUEDA - 2, QUEDA + 10],
  [QUEDA_D - 2, QUEDA_D + 10],
];
const dentro = (f: number, r: [number, number][]) => r.some(([a, b]) => f >= a && f < b);
const tAnim = (f: number) => {
  const h = HOLDS.find(([a, b]) => f >= a && f < b);
  if (h) return h[0];
  return dentro(f, EXPLOSOES) ? f : Math.floor(f / 2) * 2; // ones nas explosões, twos no resto
};

// ---------------- poses ----------------
const LB: Pose = { ...PERFIL_BASE, escala: ESC, y: CHAO_Y };
const L_GUARDA: Pose = { ...LB, agacha: 28, inclina: 5, peE: { dx: -75, dy: 0 }, peD: { dx: 85, dy: 0 }, bracoE: { ombro: -18, cotovelo: 34 }, bracoD: { ombro: -8, cotovelo: 40 }, maoE: "punho", maoD: "punho" };
const DB: Pose = { ...PERFIL_BASE, escala: ESC, y: CHAO_Y, lado: -1 };
const D_GUARDA: Pose = { ...DB, agacha: 22, inclina: 4, peE: { dx: -75, dy: 0 }, peD: { dx: 75, dy: 0 }, bracoE: { ombro: -10, cotovelo: 22 }, bracoD: { ombro: 34, cotovelo: 22 } };

const LX0 = 760;
const DX0 = 1440;

/** chute alto (perfil) com perna estendida */
const chute = (x: number, alto: number): Pose => ({
  ...LB,
  x,
  inclina: -18 - alto * 6,
  agacha: 18,
  peE: { dx: -36, dy: 0, rot: 10 },
  peD: { dx: 300, dy: -230 - alto * 120, rot: -30 },
  bracoE: { ombro: -72, cotovelo: 20 },
  bracoD: { ombro: 46, cotovelo: 34 },
  maoE: "punho",
  maoD: "punho",
});
const recolhe = (x: number): Pose => ({ ...L_GUARDA, x, peD: { dx: 140, dy: -160, rot: -20 }, inclina: -6 });

const lucasBase = (t: number): Pose => {
  if (t < ANT1) return { ...L_GUARDA, x: LX0 };
  if (t < DASH1) return kPose(t, [[ANT1, { ...L_GUARDA, x: LX0 }], [DASH1, { ...L_GUARDA, x: LX0 - 30, agacha: 90, inclina: 22, estica: 0.92 }, CURVA.sai]]);
  if (t < CHOQUE1) {
    const p = (t - DASH1) / (CHOQUE1 - DASH1);
    const x = LX0 - 30 + 220 * CURVA.entra(p);
    return p < 0.6 ? { ...L_GUARDA, x, agacha: 60, inclina: 30, peE: { dx: -170, dy: -40 }, peD: { dx: 130, dy: -10 }, estica: 1.04 } : kPose(t, [[DASH1 + 7, recolhe(x)], [CHOQUE1, chute(x + 20, 0.3), CURVA.sai]]);
  }
  const XC = LX0 + 210;
  if (t < HITS[0] - 3) return kPose(t, [[CHOQUE1, chute(XC, 0.3)], [CHOQUE1 + 12, { ...L_GUARDA, x: XC - 40 }, CURVA.exagera]]);
  // combo: cada chute = antecipa 3 q (recolhe) → acerta → volta
  if (t < ERGUE) {
    for (let i = HITS.length - 1; i >= 0; i--) {
      const h = HITS[i];
      if (t >= h - 3) {
        const x = XC - 40 + i * 14;
        const alto = [0.1, 0.6, 0.2, 0.9][i];
        return kPose(t, [[h - 3, recolhe(x - 10)], [h, chute(x, alto), CURVA.sai], [h + 5, { ...recolhe(x), peD: { dx: 110, dy: -80 } }, CURVA.suave]]);
      }
    }
    return { ...L_GUARDA, x: XC - 40 };
  }
  const XM = XC - 210; // recua depois do combo: espaço para o corte e o mortal
  if (t < MORTAL) return kPose(t, [[ERGUE, { ...L_GUARDA, x: XC - 40 }], [ERGUE + 6, { ...L_GUARDA, x: XM }, CURVA.exagera], [MORTAL, { ...L_GUARDA, x: XM, agacha: 130, inclina: 12, estica: 0.88 }, CURVA.entra]]);
  if (t < POUSO) {
    const p = (t - MORTAL) / (POUSO - MORTAL);
    return { ...LB, x: XM - 260 * p, y: CHAO_Y - 4 * 470 * p * (1 - p), gira: -360 * CURVA.suave(p), agacha: 50, estica: 1.05, peE: { dx: 60, dy: -170 }, peD: { dx: 90, dy: -190 }, bracoE: { ombro: 60, cotovelo: 60 }, bracoD: { ombro: 70, cotovelo: 60 } };
  }
  const XP = XM - 260;
  // aterrissagem: squash 3 q, joelhos dobram, assenta em ~8 q com overshoot
  const pouso: Pose = { ...L_GUARDA, x: XP, agacha: 165, estica: 0.8, inclina: 22, bracoD: { ombro: 70, cotovelo: 14 }, maoD: "aberta", bracoE: { ombro: -40, cotovelo: 40 } };
  if (t < CARGA) return kPose(t, [[POUSO, { ...pouso, agacha: 120, estica: 0.95 }], [POUSO + 3, pouso, CURVA.sai], [POUSO + 13, { ...L_GUARDA, x: XP }, CURVA.exagera]]);
  // carga do fogo: perna da frente levantada, corpo baixo
  const fogo: Pose = { ...L_GUARDA, x: XP, agacha: 46, inclina: -4, peD: { dx: 150, dy: -96, rot: -20 } };
  if (t < ANT2) return kPose(t, [[CARGA, { ...L_GUARDA, x: XP }], [CARGA + 12, fogo, CURVA.exagera]]);
  if (t < DASH2) return kPose(t, [[ANT2, fogo], [DASH2, { ...fogo, agacha: 120, inclina: 26, estica: 0.88 }, CURVA.entra]]);
  const voadora: Pose = { ...LB, x: 800, y: CHAO_Y - 300, gira: -14, inclina: -16, agacha: 30, peE: { dx: -60, dy: -100 }, peD: { dx: 340, dy: -260, rot: -30 }, bracoE: { ombro: -80, cotovelo: 20 }, bracoD: { ombro: 40, cotovelo: 30 } };
  if (t < CHOQUE2) return kPose(t, [[DASH2, { ...fogo, x: XP + 20, agacha: 80, inclina: 10 }], [CHOQUE2, voadora, CURVA.entra]]);
  // depois do choque: passou do outro lado, ajoelhado de costas
  const ajoelhado: Pose = { ...LB, x: 1260, agacha: 160, inclina: 14, peE: { dx: -180, dy: 0 }, peD: { dx: 150, dy: 0 }, bracoE: { ombro: -60, cotovelo: 10 }, bracoD: { ombro: 30, cotovelo: 20 }, cabeca: 12 };
  const dePe: Pose = { ...L_GUARDA, x: 1260, agacha: 0, inclina: -3, cabeca: -6 };
  const sentado: Pose = { ...LB, x: 1260, agacha: 340, inclina: 14, cabeca: 16, peE: { dx: 240, dy: 0 }, peD: { dx: 290, dy: 0 }, bracoE: { ombro: 26, cotovelo: 26 }, bracoD: { ombro: 34, cotovelo: 30 } };
  return kPose(t, [
    [DEPOIS, ajoelhado],
    [DEPOIS + 30, ajoelhado],
    [DEPOIS + 46, dePe, CURVA.exagera],
    [RONCO, dePe],
    [QUEDA - 4, { ...dePe, agacha: 40, inclina: 8 }, CURVA.antecipa],
    [QUEDA, { ...sentado, agacha: 360, estica: 0.84 }, CURVA.entra],
    [QUEDA + 12, sentado, CURVA.exagera],
  ]);
};

const diegoBase = (t: number): Pose => {
  const XB = DX0 - 230;
  if (t < ANT1) return { ...D_GUARDA, x: DX0 };
  if (t < DASH1) return kPose(t, [[ANT1, { ...D_GUARDA, x: DX0 }], [DASH1, { ...D_GUARDA, x: DX0 + 30, agacha: 80, inclina: 20, estica: 0.92 }, CURVA.sai]]);
  const defesa = (x: number, empurra = 0): Pose => ({ ...D_GUARDA, x: x + empurra, agacha: 56, inclina: -6 - empurra * 0.05, bracoD: { ombro: 80, cotovelo: 86 }, bracoE: { ombro: 64, cotovelo: 80 } });
  if (t < CHOQUE1) return kPose(t, [[DASH1, { ...D_GUARDA, x: DX0 + 30, agacha: 60, inclina: 28 }], [CHOQUE1, defesa(XB), CURVA.entra]]);
  if (t < ERGUE) {
    // é empurrado um pouco a cada chute (recuo com peso: spring curto)
    let emp = 0;
    HITS.forEach((h, i) => {
      if (t >= h) emp += 22 * Math.min(1, (t - h) / 4) + (i === 3 ? 20 : 0);
    });
    return { ...defesa(XB), x: XB + 10 + emp, inclina: -6 - (HITS.some((h) => t >= h && t < h + 3) ? 8 : 0) };
  }
  const XE = XB + 110;
  const ergue: Pose = { ...D_GUARDA, x: XE + 20, agacha: 40, inclina: -14, bracoD: { ombro: 170, cotovelo: 6 }, bracoE: { ombro: 156, cotovelo: 16 } };
  const desce: Pose = { ...D_GUARDA, x: XE - 40, agacha: 100, inclina: 10, peD: { dx: 160, dy: 0 }, peE: { dx: -130, dy: 0 }, bracoD: { ombro: 70, cotovelo: -6 }, bracoE: { ombro: 56, cotovelo: 8 } };
  if (t < CARGA) return kPose(t, [[ERGUE, defesa(XE)], [CORTE - 2, ergue, CURVA.antecipa], [CORTE + 2, desce, CURVA.sai], [CORTE + 22, { ...D_GUARDA, x: XE - 160 }, CURVA.exagera]]);
  const XD = XE - 160;
  const postura: Pose = { ...D_GUARDA, x: XD, agacha: 64, inclina: 6, bracoD: { ombro: 40, cotovelo: 30 }, bracoE: { ombro: 34, cotovelo: 40 } };
  if (t < DASH2) return kPose(t, [[CARGA, { ...D_GUARDA, x: XD }], [CARGA + 14, postura, CURVA.exagera], [ANT2, postura], [DASH2, { ...postura, agacha: 110, inclina: 6, estica: 0.9 }, CURVA.entra]]);
  const golpe: Pose = { ...D_GUARDA, x: 1380, agacha: 150, inclina: 14, peD: { dx: 170, dy: 0 }, peE: { dx: -150, dy: 0 }, bracoD: { ombro: 98, cotovelo: 0 }, bracoE: { ombro: 90, cotovelo: 6 } };
  if (t < CHOQUE2) return kPose(t, [[DASH2, { ...postura, x: XD + 40, agacha: 90, inclina: 8 }], [CHOQUE2, golpe, CURVA.entra]]);
  const final: Pose = { ...D_GUARDA, x: 940, agacha: 116, inclina: 18, peD: { dx: 170, dy: 0 }, peE: { dx: -170, dy: 0 }, bracoD: { ombro: 122, cotovelo: -20 }, bracoE: { ombro: 20, cotovelo: 20 } };
  const relaxa: Pose = { ...D_GUARDA, x: 940, agacha: 0, inclina: -2, bracoD: { ombro: 10, cotovelo: 10 }, bracoE: { ombro: -6, cotovelo: 10 } };
  const sentado: Pose = { ...DB, x: 940, agacha: 340, inclina: 14, cabeca: 14, peE: { dx: 240, dy: 0 }, peD: { dx: 290, dy: 0 }, bracoE: { ombro: 26, cotovelo: 26 }, bracoD: { ombro: 70, cotovelo: 70 } };
  return kPose(t, [
    [DEPOIS, final],
    [DEPOIS + 34, final],
    [DEPOIS + 52, relaxa, CURVA.exagera],
    [RONCO_D, relaxa],
    [QUEDA_D - 4, { ...relaxa, agacha: 40 }, CURVA.antecipa],
    [QUEDA_D, { ...sentado, agacha: 360, estica: 0.84 }, CURVA.entra],
    [QUEDA_D + 12, sentado, CURVA.exagera],
  ]);
};

/** aplica cadência + follow-through: quadril lidera, cabeça +2, braço livre +3, cabelo +5 */
const animado = (base: (t: number) => Pose, f: number, golpeia: "D" | "E" | null): Pose => {
  const p = base(tAnim(f));
  const cab = base(tAnim(f - 2));
  const atr = base(tAnim(f - 3));
  const respiro = dentro(f, EXPLOSOES) ? 0 : respira(Math.floor(f / 2) * 2) * 0.012;
  return {
    ...p,
    cabeca: cab.cabeca + (p.inclina - cab.inclina) * -0.4,
    bracoE: golpeia === "E" ? p.bracoE : atr.bracoE,
    bracoD: golpeia === "D" ? p.bracoD : atr.bracoD,
    estica: p.estica + respiro,
    cabelo: balancoCabelo(tAnim(f), (g) => base(tAnim(g - 5)).x * (base(0).lado ?? 1), (g) => base(tAnim(g - 5)).inclina),
  };
};

const lucasRosto = (f: number): Rosto => {
  const serio: Rosto = { ...ROSTO_BASE, sobrancelha: 12, sorriso: 0.15, olhos: 0.85 };
  const grito: Rosto = { ...serio, olhos: 0.7, sobrancelha: 22, boca: 0.6, sorriso: 0 };
  const susto: Rosto = { ...serio, olhos: 1.25, sobrancelha: -10, sobrancelhaY: 14, boca: 0.4 };
  const conf: Rosto = { ...serio, canto: 1, sorriso: 0.5, olhos: 0.8 };
  const fome: Rosto = { ...ROSTO_BASE, olhos: 0.45, sobrancelha: -16, sobrancelhaY: 8, sorriso: -0.7 };
  return kRosto(tAnim(f), [
    [0, serio],
    [OLHO_L, serio],
    [OLHO_L + 4, conf, CURVA.exagera],
    [DASH1, grito],
    [ERGUE, grito],
    [CORTE - 4, susto, CURVA.exagera],
    [POUSO + 12, conf],
    [CARGA + 10, { ...conf, sobrancelha: 18 }],
    [DASH2, grito],
    [DEPOIS + 30, conf],
    [RONCO, conf],
    [RONCO + 4, susto, CURVA.exagera],
    [QUEDA + 6, fome],
  ]);
};
const diegoRosto = (f: number): Rosto => {
  const DR: Rosto = { ...ROSTO_BASE, olhos: 0.6, canto: 0.6, sorriso: 0.2, sobrancelha: 10 };
  const fino: Rosto = { ...DR, olhos: 0.36, sobrancelha: 18, canto: 0.2 };
  const grito: Rosto = { ...DR, olhos: 0.6, sobrancelha: 22, boca: 0.55, canto: 0 };
  const deboche: Rosto = { ...DR, olhos: 0.55, canto: 1, sorriso: 0.5, sobrancelhaY: 16 };
  const fome: Rosto = { ...ROSTO_BASE, olhos: 0.4, sobrancelha: -16, sorriso: -0.7, olheiras: 0.4 };
  return kRosto(tAnim(f), [
    [0, DR],
    [OLHO_D, DR],
    [OLHO_D + 4, fino, CURVA.exagera],
    [DASH1, grito],
    [CORTE + 20, fino],
    [DASH2, grito],
    [DEPOIS + 34, fino],
    [QUEDA + 8, deboche, CURVA.exagera],
    [RONCO_D, deboche],
    [RONCO_D + 4, { ...deboche, olhos: 1.25, canto: 0, sobrancelha: -10 }, CURVA.exagera],
    [QUEDA_D + 6, fome],
  ]);
};

const silhueta = (d: Design, cor: string): Design => ({
  ...d,
  pele: cor, peleSombra: cor, camisa: cor, camisaSombra: cor, manga: cor, calca: cor, calcaSombra: cor, tenis: cor, sola: cor,
  corCabelo: cor, corCabeloSombra: cor, sobrancelha: cor, brilhoCabelo: cor, olhos: cor, numero: undefined,
});

// ---------------- câmera ----------------
type Cam = { x: number; y: number; zoom: number; rot: number };
const OLHO_L2 = ANT2 - 22; // closes nos olhos antes do golpe final (regra de luta)
const OLHO_D2 = ANT2 - 12;
const camera = (f: number, lp: Pose, dp: Pose): Cam => {
  const sh = (de: number, dur: number, forca: number) => (f >= de && f < de + dur ? tremor(f, forca * (1 - (f - de) / dur)) : { x: 0, y: 0 });
  const olho = (p: Pose, lado: number, a: number, b: number): Cam => {
    const [hx, hy] = posCabeca(p);
    return { x: hx + 40 * lado, y: hy - 6, zoom: k(f, [[a, 4.4], [b, 4.8]]), rot: 0 };
  };
  let c: Cam;
  if (f < OLHO_L) c = { x: 1100, y: 1060, zoom: k(f, [[0, 0.8], [OLHO_L, 0.86]]), rot: 0 };
  else if (f < OLHO_D) c = olho(lp, 1, OLHO_L, OLHO_D);
  else if (f < ANT1) c = olho(dp, -1, OLHO_D, ANT1);
  else if (f < CHOQUE1) c = { x: (lp.x + dp.x) / 2, y: 1060, zoom: k(f, [[ANT1, 0.95], [CHOQUE1, 1.15, CURVA.entra]]), rot: -3 };
  else if (f < ERGUE) c = { x: (lp.x + dp.x) / 2 + 40, y: 1000, zoom: k(f, [[CHOQUE1, 1.45], [CHOQUE1 + 8, 1.25, CURVA.sai], [ERGUE, 1.32]]), rot: 3 };
  else if (f < CARGA) c = { x: k(f, [[ERGUE, (lp.x + dp.x) / 2], [POUSO, 1030]]), y: k(f, [[ERGUE, 1030], [MORTAL + 8, 960], [POUSO, 1030]]), zoom: k(f, [[ERGUE, 1.2], [CORTE, 1.08, CURVA.entra], [MORTAL + 6, 1.0], [POUSO, 0.98]]), rot: k(f, [[CORTE, 0], [CORTE + 4, -4]]) };
  else if (f < OLHO_L2) c = { x: (lp.x + dp.x) / 2, y: 1040, zoom: k(Math.floor(f / 2) * 2, [[CARGA, 0.92], [OLHO_L2, 1.2]]), rot: 0 };
  else if (f < OLHO_D2) c = olho(lp, 1, OLHO_L2, OLHO_D2);
  else if (f < ANT2) c = olho(dp, -1, OLHO_D2, ANT2);
  else if (f < CHOQUE2) c = { x: (lp.x + dp.x) / 2, y: 1020, zoom: k(f, [[ANT2, 0.86], [CHOQUE2, 1.0, CURVA.entra]]), rot: 6 };
  else if (f < RONCO) c = { x: 1100, y: k(f, [[DEPOIS, 1060], [RONCO, 1080]]), zoom: k(f, [[DEPOIS, 0.95], [RONCO, 1.02]]), rot: 0 };
  else if (f < QUEDA + 14) c = { x: lp.x - 20, y: CHAO_Y - 520, zoom: k(f, [[RONCO, 1.45], [QUEDA + 14, 1.6]]), rot: 0 }; // close no ronco do Lucas
  else if (f < RONCO_D) c = { x: 1100, y: 1160, zoom: k(f, [[QUEDA + 14, 1.0], [RONCO_D, 1.04]]), rot: 0 };
  else if (f < QUEDA_D + 14) c = { x: dp.x - 150, y: CHAO_Y - 520, zoom: k(f, [[RONCO_D, 1.45], [QUEDA_D + 14, 1.6]]), rot: 0 }; // close no ronco do Diego
  else c = { x: 1100, y: 1250, zoom: k(f, [[QUEDA_D + 14, 1.18], [DURACAO, 1.28]]), rot: 0 };
  const s = [sh(CHOQUE1, 12, 24), ...HITS.map((h, i) => sh(h, 6, 10 + i * 4)), sh(POUSO, 8, 10), sh(IMPACTO_FIM, 24, 34), sh(QUEDA, 8, 10), sh(QUEDA_D, 8, 10)];
  return { ...c, x: c.x + s.reduce((a, b) => a + b.x, 0), y: c.y + s.reduce((a, b) => a + b.y, 0) };
};

// ---------------- impacto "nanquim" (ref. execução): 2 q P&B com respingos → 2 q branco ----------------
const ImpactoNanquim: React.FC<{ f: number; lp: Pose; dp: Pose; cam: Cam }> = ({ f, lp, dp, cam }) => {
  const i = f - CHOQUE2;
  if (i < 0 || i >= 5) return null;
  if (i >= 2) return <AbsoluteFill style={{ background: "#ffffff", opacity: i === 4 ? 0.55 : 1 }} />;
  const cx = (lp.x + dp.x) / 2;
  const cy = CHAO_Y - 420;
  return (
    <AbsoluteFill style={{ background: "#f4f1ea" }}>
      <svg width={1080} height={1920}>
        <g transform={`translate(540 960) scale(${cam.zoom * 1.15}) rotate(-9) translate(${-cam.x} ${-cam.y})`}>
          {/* pinceladas de nanquim (respingos + manchas alongadas) */}
          {new Array(34).fill(0).map((_, j) => {
            const a = random(`na${j}`) * Math.PI * 2;
            const r = 120 + random(`nr${j}`) * 900;
            const t = 8 + random(`nt${j}`) * 60;
            const x = cx + Math.cos(a) * r;
            const y = cy + Math.sin(a) * r * 0.8;
            return j % 3 === 0 ? (
              <ellipse key={j} cx={x} cy={y} rx={t * 3} ry={t * 0.45} transform={`rotate(${(a * 180) / Math.PI} ${x} ${y})`} fill="#0b0a0c" />
            ) : (
              <circle key={j} cx={x} cy={y} r={t * 0.5} fill="#0b0a0c" />
            );
          })}
          <path d={`M ${cx - 900} ${cy + 260} Q ${cx} ${cy - 120} ${cx + 900} ${cy - 380}`} stroke="#0b0a0c" strokeWidth={70} fill="none" strokeLinecap="round" />
          <Boneco2D id="nk-l" d={silhueta(LUCAS, "#0b0a0c")} pose={lp} rosto={ROSTO_BASE} />
          <Boneco2D id="nk-d" d={silhueta(DIEGO, "#0b0a0c")} pose={dp} rosto={ROSTO_BASE} naMao={<Espada escala={0.9} cor="#0b0a0c" />} naMaoGira />
          <circle cx={cx} cy={cy} r={110 + i * 60} fill="none" stroke="#c8102e" strokeWidth={22} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/** fita colorida seguindo um ponto (pé/lâmina) nos últimos N quadros — afina no fim (ref. execução) */
const Fita: React.FC<{ pts: [number, number][]; cor: string; larg: number }> = ({ pts, cor, larg }) => {
  if (pts.length < 2) return null;
  const esq: string[] = [];
  const dir: string[] = [];
  pts.forEach((p, i) => {
    const q = pts[Math.min(pts.length - 1, i + 1)];
    const o = pts[Math.max(0, i - 1)];
    const dx = q[0] - o[0];
    const dy = q[1] - o[1];
    const n = Math.hypot(dx, dy) || 1;
    const w = larg * (1 - i / (pts.length - 1)) ** 0.8;
    esq.push(`${p[0] - (dy / n) * w} ${p[1] + (dx / n) * w}`);
    dir.unshift(`${p[0] + (dy / n) * w} ${p[1] - (dx / n) * w}`);
  });
  return (
    <g>
      <path d={`M ${esq.join(" L ")} L ${dir.join(" L ")} Z`} fill={cor} opacity={0.85} />
      <path d={`M ${pts.map((p) => `${p[0]} ${p[1]}`).join(" L ")}`} stroke="#ffffff" strokeWidth={larg * 0.35} fill="none" strokeLinecap="round" opacity={0.9} />
    </g>
  );
};

// ---------------- contador de combo (ref. blocos) ----------------
const Combo: React.FC<{ f: number }> = ({ f }) => {
  const n = HITS.filter((h) => f >= h).length;
  if (n === 0 || f > ERGUE + 4) return null;
  const ultimo = HITS[n - 1];
  const s = interpolate(f - ultimo, [0, 3, 8], [1.6, 0.9, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", right: 70, top: 420, transform: `scale(${s}) rotate(-8deg)`, textAlign: "right", fontFamily: FONTE_ROTULO, fontWeight: 700 }}>
      <div style={{ fontSize: 150, color: "#ffd23f", WebkitTextStroke: "16px #1d1424", paintOrder: "stroke fill", lineHeight: 1 }}>x{n}</div>
      <div style={{ fontSize: 46, color: "#fff", WebkitTextStroke: "8px #1d1424", paintOrder: "stroke fill" }}>{n === 4 ? "COMBO!" : "HIT"}</div>
    </div>
  );
};

const AURA_L = "#6fe6ff";

// ---------------- mundo ----------------
const Mundo: React.FC = () => {
  const f = useCurrentFrame();
  const lp = animado(lucasBase, f, f >= CHOQUE1 - 6 && f < ERGUE ? "D" : null);
  const dp = animado(diegoBase, f, f >= ERGUE && f < CARGA ? "D" : f >= DASH2 && f < DEPOIS ? "D" : null);
  const c = camera(f, lp, dp);
  const [pdx, pdy] = posPe(lp, "D");
  const meio = (lp.x + dp.x) / 2;
  const carga = interpolate(f, [CARGA, ANT2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fogo = f < CARGA + 4 ? 0 : f < DEPOIS ? Math.max(0.15, carga) : interpolate(f, [DEPOIS, DEPOIS + 30], [0.6, 0], { extrapolateRight: "clamp" });
  const brilho = f < CARGA + 8 ? 0 : f < DEPOIS + 8 ? Math.max(0.2, carga) : interpolate(f, [DEPOIS + 8, DEPOIS + 40], [1, 0], { extrapolateRight: "clamp" });
  // fantasmas (smear): 2 cópias nos chutes; só 1 e mais fraca no golpe final (não embolar os dois)
  const smearL = (f >= DASH1 + 3 && f < CHOQUE1) || HITS.some((h) => f >= h - 2 && f < h + 1);
  const smearD = f >= CORTE - 1 && f < CORTE + 3;
  const final = f >= DASH2 && f < CHOQUE2;
  const fantasmaFinal = false; // fantasmas no golpe final embolavam os dois (revisor)
  // fita do pé do Lucas (chutes) — 5 q de histórico
  const chutando = (f >= DASH1 + 6 && f < CHOQUE1 + 4) || HITS.some((h) => f >= h - 3 && f < h + 4) || (f >= DASH2 + 2 && f < CHOQUE2 + 1);
  const fitaPe: [number, number][] = chutando ? [0, 1, 2, 3, 4, 5].map((d) => posPe(animado(lucasBase, f - d, "D"), "D")) : [];
  // clarão LOCAL por acerto (não tela cheia)
  const hit = HITS.find((h) => f >= h && f < h + 3);
  const flashTela = f === CHOQUE1 || f === CHOQUE1 + 1;
  const olhosL = dentro(f, EXPLOSOES) ? 1 : piscar(f, "lv3l");
  const olhosD = dentro(f, EXPLOSOES) ? 1 : piscar(f, "lv3d");
  const rl = lucasRosto(f);
  const rd = diegoRosto(f);
  const rostoL = { ...rl, olhos: rl.olhos * olhosL };
  const rostoD = { ...rd, olhos: rd.olhos * olhosD };
  const camSvg = `translate(540 960) rotate(${c.rot}) scale(${c.zoom}) translate(${-c.x} ${-c.y})`;
  return (
    <>
      {/* 1) fundo 2D: céu e prédios */}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g transform={camSvg}>
          <RuaNoite camX={c.x - 1100} semChao />
        </g>
      </svg>
      {/* 2) chão + postes em 3D, mesma câmera */}
      <Chao3D
        cam={c}
        chaoY={CHAO_Y}
        postes={[-200, 700, 1600, 2500]}
        luzes={[
          { x: pdx, y: pdy, cor: "#ff8a2a", forca: fogo * 0.9 },
          { x: dp.x, y: CHAO_Y - 300, cor: AURA_DIEGO.cor, forca: brilho * 0.6 },
        ]}
      />
      {/* 3) personagens e efeitos 2D */}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g transform={camSvg}>
          {fogo > 0 ? <rect x={-2000} y={-1000} width={6000} height={4000} fill="#ff7a1a" opacity={0.05 * fogo} /> : null}
          {brilho > 0 ? <AuraForte x={dp.x} chao={CHAO_Y} altura={1000 * ESC} f={f} forca={brilho * 0.5} caos={0.2} cor={AURA_DIEGO.cor} clara={AURA_DIEGO.clara} id="lv3d" particulas={false} /> : null}
          <Fumaca x={meio} y={CHAO_Y + 60} f={f} de={IMPACTO_FIM} dur={28} tamanho={0.62} />
          <Rastro x={lp.x} y={CHAO_Y} dir={1} forca={smearL || final ? 0.9 : 0} f={f} />
          <Rastro x={dp.x} y={CHAO_Y} dir={-1} forca={(f >= DASH1 && f < CHOQUE1) || final ? 0.9 : 0} f={f} cor="#d4ffe6" />
          {smearD ? [3, 2].map((d) => <Boneco2D key={`sd${d}`} id={`sd${d}`} d={DIEGO} pose={animado(diegoBase, f - d, "D")} rosto={rostoD} opacidade={0.22} naMao={<Espada escala={0.9} />} naMaoGira />) : null}
          {fantasmaFinal ? <Boneco2D id="sdf" d={DIEGO} pose={animado(diegoBase, f - 3, "D")} rosto={rostoD} opacidade={0.15} naMao={<Espada escala={0.9} />} naMaoGira /> : null}
          <Boneco2D id="lv3-d" d={DIEGO} pose={dp} rosto={rostoD} naMao={<Espada escala={0.9} brilho={brilho} cor={AURA_DIEGO.cor} />} naMaoGira />
          {smearL ? [3, 2].map((d) => <Boneco2D key={`sl${d}`} id={`sl${d}`} d={LUCAS} pose={animado(lucasBase, f - d, "D")} rosto={rostoL} opacidade={0.22} />) : null}
          {fantasmaFinal ? <Boneco2D id="slf" d={LUCAS} pose={animado(lucasBase, f - 3, "D")} rosto={rostoL} opacidade={0.15} /> : null}
          <Fita pts={fitaPe} cor={fogo > 0.2 ? "#ff9a3a" : AURA_L} larg={34} />
          <Boneco2D id="lv3-l" d={LUCAS} pose={lp} rosto={rostoL} />
          <Chamas x={pdx} y={pdy - 20} f={f} intensidade={fogo} tamanho={1.1} />
          {/* choque 1 */}
          <Faiscas x={pdx + 10} y={pdy} f={f} de={CHOQUE1} dur={14} />
          <OndaChoque x={pdx} y={pdy} f={f} de={CHOQUE1} dur={12} raio={460} />
          <Onomatopeia texto="CLANG!" x={pdx} y={pdy - 280} f={f} de={CHOQUE1} dur={14} />
          {/* combo: clarão local + anel + faíscas por acerto */}
          {hit !== undefined ? <circle cx={pdx} cy={pdy} r={interpolate(f - hit, [0, 2], [120, 260])} fill="#ffffff" opacity={interpolate(f - hit, [0, 2], [0.9, 0.2])} /> : null}
          {HITS.map((h, i) => (
            <g key={h}>
              <OndaChoque x={pdx} y={pdy} f={f} de={h} dur={8} raio={300 + i * 80} />
              <Faiscas x={pdx} y={pdy} f={f} de={h} dur={10} n={10} alcance={260} cor={i === 3 ? "#ffd23f" : "#bfeaff"} />
            </g>
          ))}
          {/* corte: fita verde da lâmina + arco branco largo que some em fade (6–10 q) */}
          <CorteArco x={dp.x - 110} y={CHAO_Y - 470} r={360} de={285} ate={140} f={f} inicio={CORTE - 1} fim={CORTE + 10} dur={10} cor={AURA_DIEGO.cor} />
          <CorteArco x={dp.x - 110} y={CHAO_Y - 470} r={320} de={285} ate={140} f={f} inicio={CORTE} fim={CORTE + 10} dur={10} />
          {/* golpe final: dois arcos que se cruzam no contato */}
          <CorteArco x={meio + 80} y={CHAO_Y - 260} r={420} de={200} ate={330} f={f} inicio={CHOQUE2 - 2} fim={CHOQUE2 + 1} dur={4} cor={AURA_DIEGO.cor} />
          <Onomatopeia texto="VUSH!" x={Math.max(c.x - 300 / c.zoom, Math.min(c.x + 300 / c.zoom, lp.x + 40))} y={posCabeca(lp)[1] - 260} f={f} de={MORTAL + 2} dur={18} cor="#ffffff" giro={8} tamanho={110} />
          <Poeira x={lp.x} y={CHAO_Y} f={f} de={POUSO} dur={18} />
          {/* final */}
          <Faiscas x={meio} y={CHAO_Y - 400} f={f} de={IMPACTO_FIM} dur={20} n={26} alcance={760} cor="#9fe2ff" />
          <Faiscas x={meio} y={CHAO_Y - 380} f={f} de={IMPACTO_FIM + 1} dur={20} n={20} alcance={640} cor="#ffb347" />
          <OndaChoque x={meio} y={CHAO_Y} f={f} de={IMPACTO_FIM} dur={22} raio={1500} achatado={0.18} cor="#ffd9a8" />
          <Poeira x={lp.x + 60} y={CHAO_Y} f={f} de={QUEDA} />
          <Poeira x={dp.x - 60} y={CHAO_Y} f={f} de={QUEDA_D} />
          {f >= POUSO + 10 && f < CARGA + 20 ? <Gota x={posCabeca(lp)[0] + 110} y={posCabeca(lp)[1] - 120} f={f} de={POUSO + 10} escala={0.7} /> : null}
          {(f >= RONCO && f < RONCO + 30) || (f >= RONCO_D && f < RONCO_D + 30) ? (
            <Onomatopeia texto="ronc..." x={f < RONCO_D ? lp.x + 120 : dp.x - 120} y={CHAO_Y - 820} f={f} de={f < RONCO_D ? RONCO : RONCO_D} dur={30} cor="#ffffff" tamanho={80} giro={-4} />
          ) : null}
        </g>
      </svg>
      {flashTela ? <AbsoluteFill style={{ background: "#ffffff", opacity: 0.4, mixBlendMode: "screen" }} /> : null}
      <ImpactoNanquim f={f} lp={lp} dp={dp} cam={c} />
    </>
  );
};

export const LutaV3: React.FC = () => {
  const f = useCurrentFrame();
  const inverte = f === CHOQUE1 + 1 || f === CORTE;
  const preto = f >= DASH2 - 5 && f < DASH2 - 2; // tela preta seca antes do golpe final
  return (
    <AbsoluteFill style={{ background: "#141018" }}>
      <AbsoluteFill style={{ filter: inverte ? "invert(1) contrast(1.4)" : undefined }}>
        <Mundo />
      </AbsoluteFill>
      {preto ? <AbsoluteFill style={{ background: "#000" }} /> : null}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <svg width={1080} height={1920}>
          <PoeiraFlutuante quantidade={16} />
          <Textura />
        </svg>
      </AbsoluteFill>
      <Combo f={f} />
      <Selo texto="LUCAS × DIEGO" de={4} ate={OLHO_L - 8} cor="#e8343f" />
      <Selo texto="EMPATE: OS DOIS COM FOME" de={QUEDA_D + 4} cor="#ff9b2f" y={260} />

      {/* trilha: tensão → silêncio antes do golpe final → volta → música leve na piada */}
      <Html5Audio
        src={staticFile("musica/trilha-luta.wav")}
        volume={(fr) => interpolate(fr, [0, 10, ANT2 - 20, DASH2 - 8, IMPACTO_FIM, IMPACTO_FIM + 2, RONCO - 20, RONCO], [0, 0.28, 0.32, 0, 0, 0.34, 0.25, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
      />
      <Sequence from={QUEDA + 4} layout="none">
        <Html5Audio src={staticFile("musica/trilha-leve.wav")} volume={(fr) => interpolate(fr, [0, 8, DURACAO - QUEDA - 14, DURACAO - QUEDA - 4], [0, 0.25, 0.25, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      </Sequence>
      <Som src="rumble" de={0} volume={0.4} />
      <Som src="corte" de={OLHO_L + 2} volume={0.3} />
      <Som src="corte" de={OLHO_D + 2} volume={0.3} />
      <Som src="whoosh" de={DASH1} volume={0.55} />
      <Som src="clang" de={CHOQUE1} volume={0.6} />
      <Som src="impacto" de={CHOQUE1} volume={0.5} />
      {HITS.map((h, i) => (
        <Som key={h} src={i === 3 ? "explosao" : i % 2 ? "pop" : "impacto"} de={h} volume={i === 3 ? 0.45 : 0.4} />
      ))}
      <Som src="corte" de={CORTE} volume={0.6} />
      <Som src="whoosh" de={MORTAL} volume={0.45} />
      <Som src="impacto" de={POUSO} volume={0.3} />
      <Som src="fogo" de={CARGA + 4} volume={0.55} />
      <Som src="aura" de={CARGA + 8} volume={0.4} />
      <Som src="corte" de={OLHO_L2 + 2} volume={0.3} />
      <Som src="corte" de={OLHO_D2 + 2} volume={0.3} />
      <Som src="whoosh" de={DASH2} volume={0.6} />
      <Som src="clang" de={CHOQUE2} volume={0.7} />
      <Som src="explosao" de={IMPACTO_FIM} volume={0.75} />
      <Som src="ronco" de={RONCO} volume={0.85} />
      <Som src="impacto" de={QUEDA} volume={0.4} />
      <Som src="ronco" de={RONCO_D} volume={0.85} />
      <Som src="impacto" de={QUEDA_D} volume={0.4} />
      <Som src="pop" de={QUEDA_D + 4} volume={0.5} />
    </AbsoluteFill>
  );
};
