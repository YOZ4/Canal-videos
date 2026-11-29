/**
 * Rosto 2D desenhado sobre a cabeça 3D (ref. "não sonha": corpo 3D simples + rosto de desenho).
 * Desenha olhos/sobrancelhas/boca no MESMO estilo do Boneco2D (contorno #1d1424, olho grande com íris,
 * brilho, bochecha) num canvas e aplica como textura numa calota esférica na frente da cabeça.
 * Usa o tipo `Rosto` do 2D, então dá para reaproveitar as expressões (kRosto, piscar, fala…).
 */
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Rosto } from "../estilo2d/Boneco2D";
import type { Design } from "../estilo2d/personagens";

const CONTORNO = "#1d1424";
const W = 512;
const H = 448;
/** abertura da calota (rad) — horizontal e vertical, centrada em +Z */
const ARCO_W = 1.7;
const ARCO_H = 1.5;

const desenha = (g: CanvasRenderingContext2D, r: Rosto, d: Design) => {
  g.clearRect(0, 0, W, H);
  g.lineCap = "round";
  g.lineJoin = "round";
  const cx = W / 2;
  const ey = 206;
  const dx = 104;
  // bochechas
  g.fillStyle = `rgba(242,146,143,${0.45 + (r.bochecha ?? 0) * 0.4})`;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(cx + s * 150, 300, 40, 20, 0, 0, Math.PI * 2);
    g.fill();
  }
  // olheiras
  if ((r.olheiras ?? 0) > 0) {
    g.strokeStyle = `rgba(110,70,120,${0.55 * (r.olheiras ?? 0)})`;
    g.lineWidth = 7;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(cx + s * dx, ey + 30, 50, 0.25 * Math.PI, 0.75 * Math.PI);
      g.stroke();
    }
  }
  // olhos
  const abre = Math.max(0, r.olhos);
  const rx = 56;
  const ry = 66 * Math.min(1.25, abre);
  for (const s of [-1, 1]) {
    const x = cx + s * dx;
    if (abre < 0.12) {
      // fechado: arco
      g.strokeStyle = CONTORNO;
      g.lineWidth = 9;
      g.beginPath();
      g.arc(x, ey - 6, rx * 0.8, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
      continue;
    }
    // olho menos aberto que 1 = PÁLPEBRA descendo sobre o olho de tamanho normal (cara de "meio fechado")
    const lid = abre < 1;
    const ryE = lid ? 66 : ry;
    const lidY = lid ? ey - ryE + 2 * ryE * (1 - abre) * 0.85 : -1e9;
    g.save();
    g.beginPath();
    g.ellipse(x, ey, rx, ryE, 0, 0, Math.PI * 2);
    g.fillStyle = "#ffffff";
    g.fill();
    g.clip();
    const ox = (r.olhar?.[0] ?? 0) * 18;
    const oy = (r.olhar?.[1] ?? 0) * 14;
    g.fillStyle = d.olhos;
    g.beginPath();
    g.arc(x + ox, ey + oy + 6, 36, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#140c10";
    g.beginPath();
    g.arc(x + ox, ey + oy + 6, 19, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(x + ox - 13, ey + oy - 8, 10, 0, Math.PI * 2);
    g.fill();
    if (lid) {
      g.fillStyle = d.pele;
      g.fillRect(x - rx - 4, ey - ryE - 4, rx * 2 + 8, lidY - (ey - ryE) + 4);
    }
    g.restore();
    g.strokeStyle = CONTORNO;
    if (lid) {
      // contorno só da parte visível + linha grossa da pálpebra
      const t0 = Math.asin(Math.max(-1, Math.min(1, (lidY - ey) / ryE)));
      g.lineWidth = 8;
      g.beginPath();
      g.ellipse(x, ey, rx, ryE, 0, t0, Math.PI - t0);
      g.stroke();
      const half = rx * Math.cos(t0);
      g.lineWidth = 13;
      g.beginPath();
      g.moveTo(x - half - 4, lidY);
      g.quadraticCurveTo(x, lidY - 6, x + half + 4, lidY);
      g.stroke();
    } else {
      g.lineWidth = 8;
      g.beginPath();
      g.ellipse(x, ey, rx, ry, 0, 0, Math.PI * 2);
      g.stroke();
      g.lineWidth = 12;
      g.beginPath();
      g.ellipse(x, ey, rx, ry, 0, 1.15 * Math.PI, 1.85 * Math.PI);
      g.stroke();
    }
  }
  // sobrancelhas (positivo = bravo: ponta de dentro desce)
  g.strokeStyle = d.sobrancelha;
  g.lineWidth = 15;
  const by = ey - (abre < 1 ? 66 : Math.max(ry, 30)) - 26 - (r.sobrancelhaY ?? 0);
  for (const s of [-1, 1]) {
    const x = cx + s * dx;
    const a = ((r.sobrancelha ?? 0) * Math.PI) / 180;
    const ix = x - s * 40;
    const fx = x + s * 40;
    g.beginPath();
    g.moveTo(ix, by + Math.sin(a) * 26);
    g.quadraticCurveTo(x, by - 10, fx, by - Math.sin(a) * 18);
    g.stroke();
  }
  // boca
  const my = 352;
  const canto = r.canto ?? 0;
  const mx = cx + canto * 24;
  const larg = 56;
  const abreB = Math.max(0, r.boca ?? 0);
  g.strokeStyle = CONTORNO;
  g.lineWidth = 9;
  if (abreB > 0.6 && (r.sorriso ?? 0) < -0.2) {
    // boca em "O" (bocejo/espanto)
    g.beginPath();
    g.ellipse(mx, my + 10, 30 + abreB * 6, 28 + abreB * 30, 0, 0, Math.PI * 2);
    g.fillStyle = "#5b1d2b";
    g.fill();
    g.stroke();
  } else if (abreB > 0.08) {
    const hB = 10 + abreB * 46;
    g.beginPath();
    g.moveTo(mx - larg, my - (r.sorriso ?? 0) * 6);
    g.quadraticCurveTo(mx, my + hB * 2 * (0.6 + 0.4 * Math.max(0, r.sorriso ?? 0)), mx + larg, my - (r.sorriso ?? 0) * 6 - canto * 16);
    g.quadraticCurveTo(mx, my - 6, mx - larg, my - (r.sorriso ?? 0) * 6);
    g.closePath();
    g.fillStyle = "#5b1d2b";
    g.fill();
    g.stroke();
    // língua
    g.save();
    g.clip();
    g.fillStyle = "#e8737f";
    g.beginPath();
    g.ellipse(mx, my + hB * 1.3, larg * 0.5, hB * 0.55, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  } else {
    const sr = r.sorriso ?? 0;
    g.beginPath();
    g.moveTo(mx - larg * 0.8, my - sr * 10);
    g.quadraticCurveTo(mx, my + sr * 34, mx + larg * 0.8, my - sr * 10 - canto * 26);
    g.stroke();
  }
};

/** calota com o rosto desenhado; filha do grupo da cabeça (raio da cabeça = R) */
export const RostoDesenhado: React.FC<{ r: Rosto; d: Design; R: number }> = ({ r, d, R }) => {
  const chave = JSON.stringify([r, d.olhos, d.sobrancelha]);
  const tex = useMemo(() => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    desenha(c.getContext("2d")!, r, d);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
  useEffect(() => () => tex?.dispose(), [tex]);
  if (!tex) return null;
  return (
    <mesh>
      <sphereGeometry args={[R + 0.012, 40, 32, Math.PI / 2 - ARCO_W / 2, ARCO_W, Math.PI / 2 - ARCO_H / 2, ARCO_H]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
};
