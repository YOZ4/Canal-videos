/**
 * Teste B — 15 s do "Treino 1 ano" (0–15 s da narração) refeitos no estilo da ref. "não sonha":
 *  - corpo 3D + ROSTO 2D DESENHADO (RostoDesenhado), expressão muda enquanto a pose segura;
 *  - câmera NUNCA parada (push-in/dolly/órbita lenta + mão leve) e corte a cada ~1,5–2,5 s;
 *  - profundidade de campo: academia numa camada com blur, personagens nítidos por cima (mesma câmera);
 *  - acabamento: brilho em volta dos personagens, vinheta, grão, luz quente vazando, cor levemente quente;
 *  - close extremo na revelação (rosto tremendo; ponta da barra "20 KG" com rótulo preso ao objeto).
 * 3D animado em twos (poses) com câmera em ones, como manda a skill.
 */
import { AbsoluteFill, Html5Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Rosto } from "../../estilo2d/Boneco2D";
import { ROSTO_BASE } from "../../estilo2d/Boneco2D";
import { DIEGO, LUCAS } from "../../estilo2d/personagens";
import { piscar } from "../../estilo2d/anim";
import { Textura } from "../../estilo2d/chibi/RuaTexturizada";
import { FONTE_ROTULO } from "../../estilo/fontes";
import { PE_EM_PE, type Pose3D, type Rosto3D, type V3 } from "../../estilo3d/Lucas3D";
import { ROSTO_DIEGO, Som } from "../Cacadores/comum";
import { BARRA_Z, GY, GZ, SupinoReal, kk, type Cam3D, type Extra3D } from "./supinoReal";
import { LEGENDAS } from "./tempo";

export const FPS_B = 30;
export const DURACAO_B = 450;

// ---------------- expressões (mesmas do 2D) ----------------
const ESFORCO: Rosto = { ...ROSTO_BASE, olhos: 0.35, sobrancelha: 22, sobrancelhaY: -4, sorriso: -0.5, boca: 0.25 };
const DESESPERO: Rosto = { ...ROSTO_BASE, olhos: 1.2, sobrancelha: -16, sobrancelhaY: 14, sorriso: -0.6, boca: 0.35 };
const DEBOCHE: Rosto = { ...ROSTO_DIEGO, olhos: 0.5, canto: 1, sorriso: 0.5, sobrancelhaY: 12 };
const RINDO: Rosto = { ...ROSTO_DIEGO, olhos: 0.1, canto: 0, sorriso: 1, boca: 0.9 };
const FOCO_D: Rosto = { ...ROSTO_DIEGO, olhos: 0.55, sobrancelha: 20, canto: 0.3, sorriso: 0 };
const CANSADO: Rosto = { ...ROSTO_DIEGO, olhos: 0.4, sobrancelha: -14, sobrancelhaY: 6, sorriso: -0.4, canto: 0, olheiras: 1 };
const BOCEJO: Rosto = { ...CANSADO, olhos: 0.08, boca: 1, sorriso: 0 };
const DETERMINADO: Rosto = { ...ROSTO_BASE, sobrancelha: 16, sorriso: 0.35, canto: 0.5, olhos: 0.9 };

const R3 = (desenho: Rosto): Rosto3D => ({ olhos: 1, sobrancelha: 0, boca: 0, desenho });
const vivo = (r: Rosto, f: number, sem: string, falaDe = -1, falaAte = -1): Rosto => {
  const fala = f >= falaDe && f < falaAte ? 0.15 + 0.4 * Math.abs(Math.sin(f * 0.85)) : 0;
  return { ...r, olhos: r.olhos * piscar(f, sem), boca: Math.max(r.boca, fala) };
};

// ---------------- poses 3D ----------------
const BRACOS_CRUZADOS = (cabeca = 0, respira = 0): Pose3D => ({
  ...PE_EM_PE(),
  maoE: [0.34, 2.34, 0.5],
  maoD: [-0.32, 2.2, 0.36],
  poloCotoveloE: [-1.3, 2.0, 0.6],
  poloCotoveloD: [1.3, 2.0, 0.6],
  cabeca,
  respira,
});
const EM_PE = (cabeca = 0, respira = 0): Pose3D => ({ ...PE_EM_PE(), maoE: [-0.62, 1.42, 0.1], maoD: [0.62, 1.42, 0.1], cabeca, respira });

// ---------------- câmera ----------------
/** mão leve: deriva suave (nunca parada) */
const mao = (c: Cam3D, f: number, forca = 1): Cam3D => {
  const dx = (Math.sin(f * 0.043) * 0.03 + Math.sin(f * 0.11) * 0.01) * forca;
  const dy = (Math.sin(f * 0.037 + 1) * 0.025 + Math.sin(f * 0.09) * 0.008) * forca;
  return { ...c, pos: [c.pos[0] + dx, c.pos[1] + dy, c.pos[2]] };
};
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const dolly = (s: number, s0: number, s1: number, de: Cam3D, ate: Cam3D): Cam3D => {
  const t = kk(s, s0, s1, 0, 1);
  return { pos: lerp3(de.pos, ate.pos, t), alvo: lerp3(de.alvo, ate.alvo, t), fov: (de.fov ?? 42) + ((ate.fov ?? 42) - (de.fov ?? 42)) * t };
};

/** projeta ponto 3D na tela (mesma câmera do ThreeCanvas: fov vertical, 1080×1920) */
const projeta = (c: Cam3D, p: V3): [number, number] => {
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a: V3): V3 => {
    const n = Math.hypot(...a) || 1;
    return [a[0] / n, a[1] / n, a[2] / n];
  };
  const fw = norm(sub(c.alvo, c.pos));
  const rt = norm(cross(fw, [0, 1, 0]));
  const up = cross(rt, fw);
  const r = sub(p, c.pos);
  const z = dot(r, fw);
  const fpx = 960 / Math.tan(((c.fov ?? 42) / 2) * (Math.PI / 180));
  return [540 + (dot(r, rt) / z) * fpx, 960 - (dot(r, up) / z) * fpx];
};

/** câmera de frente para um personagem (rotY), a `dist` da cabeça, com altura/lado extras */
const deFrente = (cab: V3, rotY: number, dist: number, dy = 0, lado = 0, fov = 40): Cam3D => {
  const fx = Math.sin(rotY);
  const fz = Math.cos(rotY);
  return { pos: [cab[0] + fx * dist - fz * lado, cab[1] + dy, cab[2] + fz * dist + fx * lado], alvo: [cab[0], cab[1] - 0.25, cab[2]], fov };
};

// cabeça do Lucas deitado (corpo girado -90° em X no banco)
const CAB_DEITADO: V3 = [0, GY + 0.04, GZ - 3.49];
// Diego em pé ao lado do banco
const DIEGO_POS: V3 = [2.2, 0, 0.4];
const DIEGO_CAB: V3 = [DIEGO_POS[0], 3.49, DIEGO_POS[2]];

type Plano = {
  cam: Cam3D;
  blur: number;
  dist: number;
  treme: number;
  d: typeof LUCAS;
  rosto: Rosto3D;
  noSuporte?: boolean;
  gota?: number;
  musculo?: number;
  extra?: Extra3D;
  rotulo?: { p: V3; texto: string; sub: string; de: number };
  relogio?: number;
};

const plano = (f: number): Plano => {
  const s = f / FPS_B;
  const f2 = Math.floor(f / 2) * 2; // poses em twos
  // A · 0–2.2 "Você coloca só a barra vazia no supino…" — 3/4 com push-in lento
  if (s < 2.2) {
    return {
      cam: mao(dolly(s, 0, 2.2, { pos: [2.7, GY + 2.9, -2.6], alvo: [0, GY + 0.35, -1.6] }, { pos: [2.1, GY + 2.4, -2.3], alvo: [0, GY + 0.35, -1.75] }), f),
      blur: 3,
      dist: kk(s, 0.2, 2.1, 0.4, 0.75),
      treme: 0.006,
      d: LUCAS,
      rosto: R3(vivo({ ...ESFORCO, olhos: 0.7, sobrancelha: 10, boca: 0 }, f2, "bA")),
    };
  }
  // B · 2.2–4.26 "…e seu braço treme inteiro." — close extremo de cima no rosto, tremendo
  if (s < 4.26) {
    const desespero = s > 3.3;
    if (s > 3.66) {
      const mx: V3 = [0.56, GY + 0.75, BARRA_Z];
      return {
        cam: mao(dolly(s, 3.66, 4.26, { pos: [1.7, GY + 1.35, BARRA_Z + 1.0], alvo: mx, fov: 40 }, { pos: [1.45, GY + 1.2, BARRA_Z + 0.85], alvo: mx, fov: 38 }), f, 2.2),
        blur: 9,
        dist: 0.75 + Math.sin(f * 2.3) * 0.035,
        treme: 0.04,
        d: LUCAS,
        rosto: R3(vivo(DESESPERO, f2, "bB")),
      };
    }
    return {
      cam: mao(dolly(s, 2.2, 4.26, { pos: [0.35, CAB_DEITADO[1] + 3.4, CAB_DEITADO[2] + 1.0], alvo: [0, CAB_DEITADO[1] + 0.3, CAB_DEITADO[2] + 0.25], fov: 40 }, { pos: [0.2, CAB_DEITADO[1] + 2.8, CAB_DEITADO[2] + 0.75], alvo: [0, CAB_DEITADO[1] + 0.3, CAB_DEITADO[2] + 0.2], fov: 38 }), f, 0.6 + (desespero ? 1.2 : 0.3)),
      blur: 9,
      dist: 0.75 + Math.sin(f * 1.7) * 0.02,
      treme: desespero ? 0.03 : 0.016,
      d: LUCAS,
      rosto: R3(vivo(desespero ? DESESPERO : ESFORCO, f2, "bB")),
    };
  }
  // C · 4.26–7.24 Diego: "Cachinho, isso aí é cabo de vassoura?", ri o Diego. — contra-plongée com push-in
  if (s < 7.24) {
    const ri = s > 5.95;
    const extra: Extra3D = {
      d: DIEGO,
      pos: DIEGO_POS,
      rotY: -Math.PI / 2 + 0.35,
      pose: BRACOS_CRUZADOS(ri ? -0.28 - Math.abs(Math.sin(f2 * 0.5)) * 0.08 : 0.06, Math.sin(f * 0.1)),
      rosto: R3(ri ? RINDO : vivo(DEBOCHE, f2, "bC", 4.3 * FPS_B, 5.9 * FPS_B)),
    };
    return {
      cam: mao(dolly(s, 4.26, 7.24, deFrente(DIEGO_CAB, -Math.PI / 2 + 0.35, 4.0, -1.3, 0.3, 42), deFrente(DIEGO_CAB, -Math.PI / 2 + 0.35, 3.0, -1.0, 0.15, 40)), f),
      blur: 6,
      dist: 0.75 + Math.sin(f * 1.3) * 0.015,
      treme: 0.014,
      d: LUCAS,
      rosto: R3(vivo(ESFORCO, f2, "bC2")),
      extra,
    };
  }
  // D · 7.24–9.7 "A barra pesa vinte quilos." — close na ponta da barra + rótulo preso ao objeto
  if (s < 9.7) {
    const dd = 0.75;
    const ponta: V3 = [1.55, GY + dd, BARRA_Z];
    return {
      cam: s < 8.05 ? mao(dolly(s, 7.24, 8.05, { pos: [4.6, GY + 1.9, -2.1], alvo: [0.55, GY + 0.4, -1.7], fov: 42 }, { pos: [4.2, GY + 1.7, -2.05], alvo: [0.55, GY + 0.4, -1.7], fov: 40 }), f, 0.5) : dolly(s, 8.3, 9.7, { pos: [4.2, GY + 1.7, -2.05], alvo: [0.55, GY + 0.4, -1.7], fov: 40 }, { pos: [4.0, GY + 1.6, -2.0], alvo: [0.55, GY + 0.4, -1.7], fov: 38 }),
      blur: 10,
      dist: dd,
      treme: 0.01,
      d: LUCAS,
      rosto: R3(vivo(ESFORCO, f2, "bD")),
      rotulo: { p: ponta, texto: "20 KG", sub: "SÓ A BARRA", de: 7.62 },
    };
  }
  // E · 9.7–12.0 "O Topete treina peito todo santo dia" — Diego no supino, órbita lenta
  if (s < 12.0) {
    const t = (s - 9.7) * FPS_B;
    const rep = (Math.sin(t * 0.32) + 1) / 2; // repetições rápidas
    const a = kk(s, 9.7, 12.0, 52, 24);
    const r = 3.8;
    const alvo: V3 = [0, 1.5, -1.75];
    const ang = (a * Math.PI) / 180;
    return {
      cam: mao({ pos: [Math.sin(ang) * r, 3.6, alvo[2] + Math.cos(ang) * r], alvo, fov: 42 }, f),
      blur: 3,
      dist: 0.4 + rep * 0.5,
      treme: 0,
      d: DIEGO,
      musculo: 0.35,
      rosto: R3(vivo(FOCO_D, f2, "bE")),
    };
  }
  // F · 12.0–14.0 "…e dorme cinco horas por noite." — close cansado + relógio (infográfico)
  if (s < 14.0) {
    const boceja = s > 12.9 && s < 13.7;
    const abreDepois = kk(s, 13.7, 13.85, 0.1, 1);
    const extra: Extra3D = { d: DIEGO, pos: DIEGO_POS, rotY: -Math.PI / 2 + 0.5, pose: EM_PE(boceja ? -0.3 : 0.12, Math.sin(f * 0.08)), rosto: R3(boceja ? BOCEJO : s >= 13.7 ? { ...CANSADO, olhos: CANSADO.olhos * abreDepois, boca: (1 - abreDepois) * 0.6 } : vivo(CANSADO, f2, "bF")) };
    return {
      cam: mao(dolly(s, 12.0, 14.0, deFrente(DIEGO_CAB, -Math.PI / 2 + 0.5, 3.6, -0.3, -0.3, 40), deFrente(DIEGO_CAB, -Math.PI / 2 + 0.5, 3.0, -0.2, -0.2, 38)), f, 0.6),
      blur: 8,
      dist: 0,
      treme: 0,
      d: LUCAS,
      rosto: R3(ROSTO_BASE),
      noSuporte: true,
      extra,
      relogio: kk(s, 12.0, 12.3, 0, 1),
    };
  }
  // G · 14.0–15.0 "Você vai fazer diferente" — Lucas de pé, decidido, push-in
  const extra: Extra3D = { d: LUCAS, pos: [1.4, 0, -0.6], rotY: -Math.PI / 2 + 0.6, pose: EM_PE(0.05, Math.sin(f * 0.1)), rosto: R3(vivo(DETERMINADO, f2, "bG")) };
  return {
    cam: mao(dolly(s, 14.0, 15.0, deFrente([1.4, 3.49, -0.6], -Math.PI / 2 + 0.6, 3.8, -0.4, 0.2, 40), deFrente([1.4, 3.49, -0.6], -Math.PI / 2 + 0.6, 3.1, -0.3, 0.1, 38)), f),
    blur: 7,
    dist: 0,
    treme: 0,
    d: LUCAS,
    rosto: R3(ROSTO_BASE),
    noSuporte: true,
    extra,
  };
};

// ---------------- infográficos ----------------
const Rotulo: React.FC<{ x: number; y: number; texto: string; sub: string; t: number }> = ({ x, y, texto, sub, t }) => {
  if (t <= 0) return null;
  const linha = Math.min(1, t * 3);
  const caixa = Math.max(0, Math.min(1, t * 3 - 0.6));
  const tx = Math.max(200, Math.min(880, x - 300 < 200 ? x + 260 : x - 300));
  const ty = Math.max(160, y - 420);
  const kg = Math.round(20 * Math.min(1, Math.max(0, t * 2 - 0.4)));
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <circle cx={x} cy={y} r={14} fill="#ffd23f" stroke="#1d1424" strokeWidth={5} />
      <circle cx={x} cy={y} r={14 + (t * 60) % 40} fill="none" stroke="#ffd23f" strokeWidth={3} opacity={1 - ((t * 60) % 40) / 40} />
      <path d={`M ${x} ${y} L ${x + (tx + 150 - x) * linha} ${y + (ty + 70 - y) * linha}`} stroke="#ffffff" strokeWidth={5} />
      <g opacity={caixa} transform={`translate(${tx} ${ty}) scale(${0.8 + 0.2 * caixa})`}>
        <rect x={-150} y={-10} width={300} height={150} rx={20} fill="#1d1424" stroke="#ffd23f" strokeWidth={6} />
        <text x={0} y={80} textAnchor="middle" fontFamily={FONTE_ROTULO} fontWeight={700} fontSize={84} fill="#ffd23f">
          {kg} KG
        </text>
        <text x={0} y={122} textAnchor="middle" fontFamily={FONTE_ROTULO} fontWeight={700} fontSize={30} fill="#ffffff">
          {sub}
        </text>
      </g>
    </svg>
  );
};

const Relogio: React.FC<{ t: number }> = ({ t }) => {
  if (t <= 0) return null;
  const sp = Math.min(1, t * 1.6);
  const horas = 5 * t;
  const a = (horas / 12) * Math.PI * 2;
  const cx = 190;
  const cy = 760;
  const R = 100;
  const arco = `M ${cx} ${cy - R} A ${R} ${R} 0 0 1 ${cx + Math.sin(a) * R} ${cy - Math.cos(a) * R}`;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <g transform={`translate(${cx} ${cy}) scale(${0.6 + 0.4 * sp}) translate(${-cx} ${-cy})`} opacity={sp}>
        <circle cx={cx} cy={cy} r={R + 14} fill="#1d1424" />
        <circle cx={cx} cy={cy} r={R} fill="#f4f1ea" />
        <path d={`${arco} L ${cx} ${cy} Z`} fill="#2f6fd6" opacity={0.85} />
        {new Array(12).fill(0).map((_, i) => (
          <rect key={i} x={cx - 4} y={cy - R + 8} width={8} height={18} fill="#1d1424" transform={`rotate(${i * 30} ${cx} ${cy})`} />
        ))}
        <line x1={cx} y1={cy} x2={cx + Math.sin(a) * (R - 30)} y2={cy - Math.cos(a) * (R - 30)} stroke="#1d1424" strokeWidth={12} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={14} fill="#1d1424" />
        <text x={cx + 40} y={cy + R + 72} textAnchor="middle" fontFamily={FONTE_ROTULO} fontWeight={700} fontSize={64} fill="#ffd23f" stroke="#1d1424" strokeWidth={12} paintOrder="stroke">
          {t > 0.4 ? `${Math.round(horas)} H DE SONO` : ""}
        </text>
      </g>
    </svg>
  );
};

const Legenda: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f60 = f * 2; // LEGENDAS estão em quadros de 60 fps
  const p = LEGENDAS.find((w) => f60 >= w.de && f60 < w.ate);
  if (!p) return null;
  const sp = spring({ frame: f - p.de / 2, fps, config: { damping: 12, stiffness: 320 }, durationInFrames: 8 });
  const tam = p.destaque ? 104 : 80;
  return (
    <div
      style={{
        position: "absolute",
        top: 1290,
        width: "100%",
        textAlign: "center",
        fontFamily: FONTE_ROTULO,
        fontWeight: 700,
        fontSize: tam,
        color: p.destaque ? "#ffd23f" : "#ffffff",
        textTransform: p.destaque ? "uppercase" : "none",
        WebkitTextStroke: `${Math.round(tam / 8.5)}px #1d1424`,
        paintOrder: "stroke fill",
        textShadow: "0 8px 0 rgba(29,20,36,0.55)",
        transform: `translateY(-50%) scale(${0.72 + 0.28 * sp})`,
      }}
    >
      {p.texto}
    </div>
  );
};

// ---------------- composição ----------------
export const TreinoEstiloB: React.FC = () => {
  const f = useCurrentFrame();
  const p = plano(f);
  const comum = { frame: f * 2, cam: p.cam, dist: p.dist, treme: p.treme, d: p.d, rosto: p.rosto, noSuporte: p.noSuporte, gota: p.gota ?? -1, musculo: p.musculo ?? 0, extra: p.extra };
  const s = f / FPS_B;
  const rot = p.rotulo ? projeta(p.cam, p.rotulo.p) : null;
  return (
    <AbsoluteFill style={{ background: "#12141c" }}>
      {/* cor levemente quente e contrastada no quadro todo (grading) */}
      <AbsoluteFill style={{ filter: "saturate(1.12) contrast(1.06) sepia(0.08)" }}>
        {/* fundo desfocado (profundidade de campo) */}
        <AbsoluteFill style={{ filter: `blur(${p.blur}px) brightness(0.92)`, transform: "scale(1.04)" }}>
          <SupinoReal {...comum} camada="fundo" />
        </AbsoluteFill>
        {/* personagens nítidos + "bloom" suave em volta */}
        <AbsoluteFill style={{ filter: "drop-shadow(0 0 22px rgba(255,214,170,0.28))" }}>
          <SupinoReal {...comum} camada="frente" />
        </AbsoluteFill>
      </AbsoluteFill>
      {/* luz quente vazando do alto + vinheta */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 40% at 70% 0%, rgba(255,190,120,0.22), rgba(255,190,120,0) 70%)", mixBlendMode: "screen" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(8,6,14,0.62) 100%)" }} />
      {rot && p.rotulo ? <Rotulo x={rot[0]} y={rot[1]} texto={p.rotulo.texto} sub={p.rotulo.sub} t={(s - p.rotulo.de) / 1.2} /> : null}
      {p.relogio ? <Relogio t={p.relogio} /> : null}
      <AbsoluteFill style={{ pointerEvents: "none", opacity: 0.9 }}>
        <svg width={1080} height={1920}>
          <Textura f={f} />
        </svg>
      </AbsoluteFill>
      <Legenda />
      <Html5Audio src={staticFile("narracao/treino-1-ano.mp3")} volume={1} />
      <Html5Audio src={staticFile("musica/treino-batida.wav")} volume={(fr) => interpolate(fr, [0, 10, DURACAO_B - 15, DURACAO_B], [0, 0.11, 0.11, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      <Som src="tique" de={Math.round(2.2 * FPS_B)} volume={0.25} />
      <Som src="risada" de={Math.round(5.95 * FPS_B)} volume={0.5} />
      <Som src="ding" de={Math.round(7.55 * FPS_B)} volume={0.35} />
      <Som src="anilhas" de={Math.round(9.7 * FPS_B)} volume={0.3} />
      <Som src="bocejo" de={Math.round(12.9 * FPS_B)} volume={0.5} />
      <Som src="whoosh" de={Math.round(14.0 * FPS_B)} volume={0.35} />
    </AbsoluteFill>
  );
};
