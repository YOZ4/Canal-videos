import { useMemo } from "react";
import * as THREE from "three";
import type { Design } from "../estilo2d/personagens";
import type { Rosto } from "../estilo2d/Boneco2D";
import { RostoDesenhado } from "./RostoDesenhado";

/**
 * Personagem 3D no visual do canal (mesmas cores/proporções do Boneco2D):
 * cel-shading (toon com 3 tons) + contorno escuro (casca invertida), olhos grandes com íris,
 * cabelo afro (Lucas) ou topete. Esqueleto por PONTOS: cada membro é uma cápsula entre duas
 * articulações (calculadas com IK de 2 ossos), então qualquer pose fica sem "papel".
 *
 * Unidades: personagem ~4,3 de altura, origem entre os pés, +Y pra cima, rosto pra +Z.
 */
export type V3 = [number, number, number];
const CONTORNO = "#1d1424";
const LINHA = 0.028;

export const useToon = () =>
  useMemo(() => {
    const data = new Uint8Array([110, 190, 255]);
    const t = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.needsUpdate = true;
    return t;
  }, []);

const v = (a: V3) => new THREE.Vector3(...a);

/** cápsula entre dois pontos (com contorno) */
export const Osso: React.FC<{ a: V3; b: V3; r: number; cor: string; toon: THREE.Texture; contorno?: boolean }> = ({ a, b, r, cor, toon, contorno = true }) => {
  const A = v(a);
  const B = v(b);
  const dir = B.clone().sub(A);
  const len = Math.max(0.001, dir.length());
  const meio = A.clone().add(B).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return (
    <group position={meio} quaternion={q}>
      <mesh>
        <capsuleGeometry args={[r, len, 6, 16]} />
        <meshToonMaterial color={cor} gradientMap={toon} />
      </mesh>
      {contorno ? (
        <mesh>
          <capsuleGeometry args={[r + LINHA, len, 6, 16]} />
          <meshBasicMaterial color={CONTORNO} side={THREE.BackSide} />
        </mesh>
      ) : null}
    </group>
  );
};

export const Bola: React.FC<{ p: V3; r: number; cor: string; toon: THREE.Texture; escala?: V3; contorno?: boolean }> = ({ p, r, cor, toon, escala = [1, 1, 1], contorno = true }) => (
  <group position={p} scale={escala}>
    <mesh>
      <sphereGeometry args={[r, 24, 18]} />
      <meshToonMaterial color={cor} gradientMap={toon} />
    </mesh>
    {contorno ? (
      <mesh>
        <sphereGeometry args={[r + LINHA, 24, 18]} />
        <meshBasicMaterial color={CONTORNO} side={THREE.BackSide} />
      </mesh>
    ) : null}
  </group>
);

/** IK de 2 ossos: devolve a articulação do meio (cotovelo/joelho) com um vetor "polo" */
export const ik2 = (raiz: V3, alvo: V3, l1: number, l2: number, polo: V3): { meio: V3; fim: V3 } => {
  const R = v(raiz);
  let T = v(alvo);
  const d = T.clone().sub(R);
  let dist = d.length();
  const max = l1 + l2 - 0.001;
  if (dist > max) {
    T = R.clone().add(d.clone().normalize().multiplyScalar(max));
    dist = max;
  }
  const dirn = T.clone().sub(R).normalize();
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const P = v(polo).sub(R);
  const perp = P.sub(dirn.clone().multiplyScalar(P.dot(dirn))).normalize();
  const M = R.clone().add(dirn.multiplyScalar(a)).add(perp.multiplyScalar(h));
  return { meio: [M.x, M.y, M.z], fim: [T.x, T.y, T.z] };
};

export type Rosto3D = {
  /** 0 fechado .. 1 aberto */
  olhos: number;
  /** + bravo/esforço, - preocupado (graus) */
  sobrancelha: number;
  /** 0 = sorriso / 1 = dentes cerrados (esforço) / 2 = boca aberta */
  boca: 0 | 1 | 2;
  olhar?: [number, number];
  /** se presente: rosto DESENHADO em 2D (estilo Boneco2D) sobre a cabeça, no lugar dos olhos/boca 3D */
  desenho?: Rosto;
};

/** "3" da camiseta como textura (canvas) */
const useNumero = (texto: string, cor: string) =>
  useMemo(() => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, 256, 256);
    g.font = "700 220px Fredoka, Arial Black, Arial";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = cor;
    g.fillText(texto, 128, 140);
    const t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  }, [texto, cor]);

const Cabeca: React.FC<{ d: Design; r: Rosto3D; toon: THREE.Texture }> = ({ d, r, toon }) => {
  const R = 0.5;
  const olhoH = 0.19 * Math.max(0.12, r.olhos);
  const ox = (r.olhar?.[0] ?? 0) * 0.03;
  const oy = (r.olhar?.[1] ?? 0) * 0.03;
  // cabelo afro: bolinhas sobre a parte de cima/trás, sem cobrir a testa
  const cachos = useMemo(() => {
    const out: V3[] = [];
    const n = 70;
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 1.4;
      const rr = Math.sqrt(Math.max(0, 1 - y * y));
      const th = i * 2.39996;
      const p = new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr);
      const testa = p.z > 0.45 && p.y < 0.55;
      if (!testa && p.y > -0.2) out.push([p.x * (R + 0.06), p.y * (R + 0.06) + 0.08, p.z * (R + 0.06) - 0.02]);
    }
    return out;
  }, []);
  return (
    <group>
      <Bola p={[0, 0, 0]} r={R} cor={d.pele} toon={toon} />
      {/* orelhas */}
      {[-1, 1].map((s) => (
        <Bola key={s} p={[s * R * 0.98, -0.02, 0]} r={0.11} escala={[0.5, 1, 0.8]} cor={d.pele} toon={toon} />
      ))}
      {/* cabelo */}
      {d.cabelo === "cacheado" ? (
        cachos.map((p, i) => <Bola key={i} p={p} r={0.17} cor={i % 5 === 0 ? d.corCabeloSombra : d.corCabelo} toon={toon} />)
      ) : d.cabelo === "longo" ? (
        <group>
          {/* topo + franja de lado + volume atrás + mechas até os ombros */}
          <Bola p={[0, 0.14, -0.05]} r={R + 0.05} escala={[1.02, 0.8, 1]} cor={d.corCabelo} toon={toon} />
          <Bola p={[-0.12, 0.34, 0.3]} r={0.22} escala={[1.5, 0.55, 0.7]} cor={d.corCabelo} toon={toon} />
          <Bola p={[0, -0.25, -0.28]} r={0.42} escala={[1.15, 1.3, 0.6]} cor={d.corCabelo} toon={toon} />
          {[-1, 1].map((sd) => (
            <Osso key={sd} a={[sd * 0.43, 0.15, 0.08]} b={[sd * 0.45, -0.62, -0.02]} r={0.12} cor={d.corCabelo} toon={toon} />
          ))}
        </group>
      ) : (
        <group>
          <Bola p={[0, 0.16, -0.04]} r={R + 0.04} escala={[1, 0.78, 1]} cor={d.corCabelo} toon={toon} />
          <Bola p={[0.12, 0.46, 0.18]} r={0.26} escala={[1.4, 0.7, 1]} cor={d.corCabelo} toon={toon} />
        </group>
      )}
      {r.desenho ? <RostoDesenhado r={r.desenho} d={d} R={R} /> : null}
      {/* olhos grandes: branco + íris + pupila + brilho */}
      {!r.desenho && [-1, 1].map((s) => (
        <group key={s} position={[s * 0.18, 0.02, R * 0.88]}>
          <mesh scale={[0.14, olhoH, 0.06]}>
            <sphereGeometry args={[1, 20, 16]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh scale={[0.155, olhoH + 0.015, 0.05]} position={[0, 0, -0.01]}>
            <sphereGeometry args={[1, 20, 16]} />
            <meshBasicMaterial color={CONTORNO} />
          </mesh>
          {r.olhos > 0.2 ? (
            <>
              <mesh position={[ox, oy - 0.01, 0.05]} scale={[0.085, Math.min(0.085, olhoH * 0.8), 0.02]}>
                <sphereGeometry args={[1, 16, 12]} />
                <meshBasicMaterial color={d.olhos} />
              </mesh>
              <mesh position={[ox, oy - 0.01, 0.065]} scale={[0.04, Math.min(0.04, olhoH * 0.5), 0.01]}>
                <sphereGeometry args={[1, 12, 10]} />
                <meshBasicMaterial color="#140c10" />
              </mesh>
              <mesh position={[ox - 0.03, oy + 0.03, 0.075]} scale={0.018}>
                <sphereGeometry args={[1, 8, 8]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </>
          ) : null}
          {/* sobrancelha */}
          <mesh position={[0, 0.2, 0.02]} rotation={[0, 0, (-r.sobrancelha * s * Math.PI) / 180]} scale={[0.14, 0.03, 0.03]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color={d.sobrancelha} />
          </mesh>
        </group>
      ))}
      {/* nariz */}
      <Bola p={[0, -0.1, R * 0.98]} r={0.05} cor={d.peleSombra} toon={toon} contorno={false} />
      {/* bochechas */}
      {!r.desenho && [-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.3, -0.13, R * 0.82]} scale={[0.09, 0.05, 0.02]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshBasicMaterial color="#f2928f" transparent opacity={0.55} />
        </mesh>
      ))}
      {/* boca */}
      {r.desenho ? null : r.boca === 1 ? (
        <group position={[0, -0.25, R * 0.9]}>
          <mesh scale={[0.13, 0.05, 0.03]}>
            <sphereGeometry args={[1, 16, 10]} />
            <meshBasicMaterial color="#5b1d2b" />
          </mesh>
          <mesh position={[0, 0, 0.02]} scale={[0.11, 0.018, 0.02]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      ) : r.boca === 2 ? (
        <mesh position={[0, -0.25, R * 0.9]} scale={[0.08, 0.09, 0.03]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshBasicMaterial color="#5b1d2b" />
        </mesh>
      ) : (
        <mesh position={[0, -0.22, R * 0.92]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.08, 0.016, 8, 20, Math.PI]} />
          <meshBasicMaterial color={CONTORNO} />
        </mesh>
      )}
    </group>
  );
};

export type Pose3D = {
  /** alvos das mãos e dos pés (no espaço do corpo em pé) */
  maoE: V3;
  maoD: V3;
  peE: V3;
  peD: V3;
  /** polos (pra onde apontam cotovelos/joelhos) */
  poloCotoveloE?: V3;
  poloCotoveloD?: V3;
  poloJoelho?: V3;
  cabeca?: number; // inclinação (rad, em X)
  respira?: number;
  musculo?: number;
  /** direção da ponta do pé (espaço do corpo) */
  peFrente?: V3;
};

// medidas (proporção do 2D: altura 1220 px → 4,4 unidades)
const QUADRIL_Y = 1.43;
const TRONCO = 1.44;
const OMBRO_X = 0.52;
const BRACO = 0.61;
const ANTEBRACO = 0.6;
const COXA = 0.66;
const CANELA = 0.66;

export const PE_EM_PE = (): Pose3D => ({
  maoE: [-0.6, 1.5, 0.05],
  maoD: [0.6, 1.5, 0.05],
  peE: [-0.22, 0.1, 0],
  peD: [0.22, 0.1, 0],
});

export const Personagem3D: React.FC<{ d: Design; pose: Pose3D; rosto: Rosto3D }> = ({ d, pose, rosto }) => {
  const toon = useToon();
  const mu = pose.musculo ?? 0;
  const resp = pose.respira ?? 0;
  const numero = useNumero(d.numero ?? "", d.corNumero ?? CONTORNO);
  const ombroY = QUADRIL_Y + TRONCO - 0.12;
  const ox = OMBRO_X * (1 + 0.25 * mu);
  const ombroE: V3 = [-ox, ombroY, 0];
  const ombroD: V3 = [ox, ombroY, 0];
  const quadE: V3 = [-0.2, QUADRIL_Y, 0];
  const quadD: V3 = [0.2, QUADRIL_Y, 0];
  const bE = ik2(ombroE, pose.maoE, BRACO, ANTEBRACO, pose.poloCotoveloE ?? [-1.5, ombroY - 1, -1]);
  const bD = ik2(ombroD, pose.maoD, BRACO, ANTEBRACO, pose.poloCotoveloD ?? [1.5, ombroY - 1, -1]);
  const pj = pose.poloJoelho ?? [0, 1, 2];
  const pE = ik2(quadE, pose.peE, COXA, CANELA, [pj[0] - 0.4, pj[1], pj[2]]);
  const pD = ik2(quadD, pose.peD, COXA, CANELA, [pj[0] + 0.4, pj[1], pj[2]]);
  const rBraco = 0.1 * (1 + 0.6 * mu);
  const larg = 0.5 * (1 + 0.28 * mu);
  return (
    <group>
      {/* pernas (calça) + tênis */}
      {[pE, pD].map((p, i) => {
        const q = i ? quadD : quadE;
        return (
          <group key={i}>
            <Osso a={q} b={p.meio} r={0.15} cor={d.calca} toon={toon} />
            <Osso a={p.meio} b={p.fim} r={0.135} cor={d.calca} toon={toon} />
            <Osso
              a={p.fim}
              b={[p.fim[0] + (pose.peFrente ?? [0, 0, 1])[0] * 0.24, p.fim[1] + (pose.peFrente ?? [0, 0, 1])[1] * 0.24, p.fim[2] + (pose.peFrente ?? [0, 0, 1])[2] * 0.24]}
              r={0.12}
              cor={d.tenis}
              toon={toon}
            />
          </group>
        );
      })}
      {/* quadril */}
      <Bola p={[0, QUADRIL_Y + 0.05, 0]} r={0.36} escala={[1, 0.55, 0.75]} cor={d.calca} toon={toon} />
      {/* tronco (camiseta) */}
      <group position={[0, QUADRIL_Y + TRONCO / 2, 0]} scale={[1, 1 + resp * 0.01, 1 + resp * 0.03]}>
        <mesh scale={[larg, TRONCO / 2, 0.32]}>
          <sphereGeometry args={[1, 28, 22]} />
          <meshToonMaterial color={d.camisa} gradientMap={toon} />
        </mesh>
        <mesh scale={[larg + LINHA, TRONCO / 2 + LINHA, 0.32 + LINHA]}>
          <sphereGeometry args={[1, 28, 22]} />
          <meshBasicMaterial color={CONTORNO} side={THREE.BackSide} />
        </mesh>
        {/* gola */}
        <mesh position={[0, TRONCO / 2 - 0.08, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.14, 0.03, 8, 20]} />
          <meshToonMaterial color={d.camisaSombra} gradientMap={toon} />
        </mesh>
        {numero ? (
          <mesh position={[0, 0.05, 0.322]}>
            <planeGeometry args={[0.5, 0.5]} />
            <meshBasicMaterial map={numero} transparent />
          </mesh>
        ) : null}
      </group>
      {/* braços: manga + braço + antebraço + mão */}
      {[
        [ombroE, bE],
        [ombroD, bD],
      ].map(([o, b], i) => {
        const ombro = o as V3;
        const br = b as { meio: V3; fim: V3 };
        const mangaFim: V3 = [ombro[0] + (br.meio[0] - ombro[0]) * 0.5, ombro[1] + (br.meio[1] - ombro[1]) * 0.5, ombro[2] + (br.meio[2] - ombro[2]) * 0.5];
        return (
          <group key={i}>
            <Osso a={ombro} b={br.meio} r={rBraco} cor={d.pele} toon={toon} />
            <Osso a={br.meio} b={br.fim} r={rBraco * 0.92} cor={d.pele} toon={toon} />
            <Osso a={ombro} b={mangaFim} r={rBraco + 0.07} cor={d.camisa} toon={toon} />
            <Bola p={br.fim} r={0.12} cor={d.pele} toon={toon} />
          </group>
        );
      })}
      {/* pescoço + cabeça */}
      <Osso a={[0, QUADRIL_Y + TRONCO - 0.1, 0]} b={[0, QUADRIL_Y + TRONCO + 0.15, 0.02]} r={0.11} cor={d.pele} toon={toon} />
      <group position={[0, QUADRIL_Y + TRONCO + 0.62, 0.04]} rotation={[pose.cabeca ?? 0, 0, 0]}>
        <Cabeca d={d} r={rosto} toon={toon} />
      </group>
    </group>
  );
};

/** posição (no corpo em pé) dos ombros — útil pra calcular alvos */
export const OMBRO_3D_Y = QUADRIL_Y + TRONCO - 0.12;
