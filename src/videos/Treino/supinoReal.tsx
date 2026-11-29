import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Easing, interpolate, random } from "remotion";
import * as THREE from "three";
import { Bola, OMBRO_3D_Y, Personagem3D, useToon, type Pose3D, type Rosto3D, type V3 } from "../../estilo3d/Lucas3D";
import { LUCAS, type Design } from "../../estilo2d/personagens";

/**
 * Supino em 3D de verdade (personagens com volume) — usado em C01, C03, C05, C11 e no fim do C12.
 * Mundo: banco ao longo de Z (cabeça em -Z), Y pra cima. Câmera = posição + alvo (sem useFrame).
 */
export const TOPO_BANCO = 0.85;
export const GY = TOPO_BANCO + 0.33;
export const GZ = 1.43;
export const BARRA_Z = GZ - (OMBRO_3D_Y - 0.03);
const ease = Easing.inOut(Easing.cubic);
export const kk = (t: number, a: number, b: number, v0: number, v1: number, e = ease) =>
  interpolate(t, [a, b], [v0, v1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });

export type Cam3D = { pos: V3; alvo: V3; fov?: number };

/** câmera em coordenadas "orbitais": ang (90 = lado +X, 0 = pés), raio, altura, alvo */
export const orbita = (ang: number, raio: number, alt: number, alvo: V3): Cam3D => {
  const a = (ang * Math.PI) / 180;
  return { pos: [alvo[0] + Math.sin(a) * raio, alt, alvo[2] + Math.cos(a) * raio], alvo };
};

/** câmera do gancho (C01 início = C12 fim): close lateral no braço/barra */
export const CAM_GANCHO = (barraY = GY + 0.45): Cam3D => orbita(84, 3.0, barraY + 1.0, [0, barraY - 0.4, BARRA_Z - 0.35]);
export const CAM_PLANO = (): Cam3D => orbita(36, 5.6, 4.4, [0, 1.25, -1.0]);
/** quadro do loop: barra vazia no suporte, centralizada (primeiro quadro do C01 = último do C12) */
export const CAM_LOOP = (): Cam3D => orbita(70, 2.7, GY + 1.75, [0, GY + 1.2, BARRA_Z - 0.4]);

const mix = (a: Cam3D, b: Cam3D, t: number): Cam3D => ({
  pos: [0, 1, 2].map((i) => a.pos[i] + (b.pos[i] - a.pos[i]) * t) as V3,
  alvo: [0, 1, 2].map((i) => a.alvo[i] + (b.alvo[i] - a.alvo[i]) * t) as V3,
  fov: a.fov,
});
/** órbita suave entre duas câmeras (interpola ângulo, não reta) */
export const orbitaEntre = (t: number, de: [number, number, number, V3], ate: [number, number, number, V3]): Cam3D => {
  const e = ease(Math.max(0, Math.min(1, t)));
  const alvo = [0, 1, 2].map((i) => de[3][i] + (ate[3][i] - de[3][i]) * e) as V3;
  return orbita(de[0] + (ate[0] - de[0]) * e, de[1] + (ate[1] - de[1]) * e, de[2] + (ate[2] - de[2]) * e, alvo);
};
export { mix };

const CameraRig: React.FC<{ cam: Cam3D }> = ({ cam }) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    c.position.set(...cam.pos);
    c.fov = cam.fov ?? 42;
    c.lookAt(...cam.alvo);
    c.updateProjectionMatrix();
  }, [c, cam.pos[0], cam.pos[1], cam.pos[2], cam.alvo[0], cam.alvo[1], cam.alvo[2], cam.fov]);
  return null;
};

const Academia3D: React.FC<{ toon: THREE.Texture; luz: number }> = ({ toon, luz }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[30, 30]} />
      <meshToonMaterial color="#1c1e28" gradientMap={toon} />
    </mesh>
    <mesh position={[0, 4, -5]}>
      <planeGeometry args={[30, 8]} />
      <meshToonMaterial color="#2b2f3f" gradientMap={toon} />
    </mesh>
    <mesh position={[-5, 4, 0]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[30, 8]} />
      <meshToonMaterial color="#2b2f3f" gradientMap={toon} />
    </mesh>
    {[
      [0, 1.05, -4.98, 0],
      [-4.98, 1.05, 0, Math.PI / 2],
    ].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} rotation={[0, r, 0]}>
        <planeGeometry args={[30, 0.14]} />
        <meshBasicMaterial color={luz > 0.5 ? "#f2c12e" : "#5c4c1a"} />
      </mesh>
    ))}
    <mesh position={[0.5, 2.55, -4.97]}>
      <planeGeometry args={[6.5, 2.6]} />
      <meshBasicMaterial color={luz > 0.5 ? "#7f9fb4" : "#2a3540"} />
    </mesh>
    {[-1.6, 0.6].map((x) => (
      <mesh key={x} position={[x, 2.55, -4.96]} rotation={[0, 0, 0.5]}>
        <planeGeometry args={[0.5, 3.2]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.25 * luz} />
      </mesh>
    ))}
    {[-3, -1, 1, 3].map((z) => (
      <mesh key={z} position={[-4.97, 2.6, z]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.6, 2.6]} />
        <meshToonMaterial color="#353a4d" gradientMap={toon} />
      </mesh>
    ))}
    {[-2.5, 0, 2.5].map((x) => (
      <mesh key={x} position={[x, 5.2, -4.9]}>
        <boxGeometry args={[1.4, 0.16, 0.1]} />
        <meshBasicMaterial color={luz > 0.5 ? "#f4f7ff" : "#555a6a"} />
      </mesh>
    ))}
    {/* suporte de anilhas no canto */}
    <group position={[-3.6, 0, -4.2]}>
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[0.1, 1.8, 0.1]} />
        <meshToonMaterial color="#4a4f60" gradientMap={toon} />
      </mesh>
      {CORES.map((c, i) => (
        <mesh key={c} position={[0.12, 0.5 + i * 0.32, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.3 - i * 0.03, 0.3 - i * 0.03, 0.06, 24]} />
          <meshToonMaterial color={c} gradientMap={toon} />
        </mesh>
      ))}
    </group>
  </group>
);

const CORES = ["#e8343f", "#2f6fd6", "#f2c12e", "#2e9e4f"];

const BancoEBarra: React.FC<{ toon: THREE.Texture; barra: V3; anilhas: number; anilhaEntra: number }> = ({ toon, barra, anilhas, anilhaEntra }) => (
  <group>
    <mesh position={[0, TOPO_BANCO - 0.08, -1.1]}>
      <boxGeometry args={[0.75, 0.16, 3.0]} />
      <meshToonMaterial color="#30354a" gradientMap={toon} />
    </mesh>
    <mesh position={[0, TOPO_BANCO - 0.08, -1.1]}>
      <boxGeometry args={[0.79, 0.2, 3.04]} />
      <meshBasicMaterial color="#1d1424" side={THREE.BackSide} />
    </mesh>
    {[-2.3, 0.1].map((z) => (
      <mesh key={z} position={[0, (TOPO_BANCO - 0.16) / 2, z]}>
        <boxGeometry args={[0.5, TOPO_BANCO - 0.16, 0.12]} />
        <meshToonMaterial color="#4a4f60" gradientMap={toon} />
      </mesh>
    ))}
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 1.2, 0, BARRA_Z - 1.05]}>
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[0.1, 2.5, 0.1]} />
          <meshToonMaterial color="#4a4f60" gradientMap={toon} />
        </mesh>
        <mesh position={[0, GY + 1.18, 0.52]}>
          <boxGeometry args={[0.08, 0.06, 1.05]} />
          <meshToonMaterial color="#5a6070" gradientMap={toon} />
        </mesh>
      </group>
    ))}
    <group position={barra} rotation={[0, 0, Math.PI / 2]}>
      <mesh>
        <cylinderGeometry args={[0.035, 0.035, 3.3, 16]} />
        <meshToonMaterial color="#c2c8d4" gradientMap={toon} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.055, 0.055, 3.3, 16]} />
        <meshBasicMaterial color="#1d1424" side={THREE.BackSide} />
      </mesh>
      {[-1, 1].map((s) =>
        new Array(anilhas).fill(0).map((_, i) => {
          const ultima = s > 0 && i === anilhas - 1;
          const y = s * (1.25 + i * 0.09) + (ultima ? (1 - anilhaEntra) * 1.4 : 0);
          return (
            <group key={`${s}${i}`} position={[0, y, 0]}>
              <mesh>
                <cylinderGeometry args={[0.42 - i * 0.04, 0.42 - i * 0.04, 0.07, 28]} />
                <meshToonMaterial color={CORES[i % 4]} gradientMap={toon} />
              </mesh>
              <mesh>
                <cylinderGeometry args={[0.44 - i * 0.04, 0.44 - i * 0.04, 0.09, 28]} />
                <meshBasicMaterial color="#1d1424" side={THREE.BackSide} />
              </mesh>
            </group>
          );
        }),
      )}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, s * 1.12, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.08, 16]} />
          <meshToonMaterial color="#9aa1b0" gradientMap={toon} />
        </mesh>
      ))}
    </group>
  </group>
);

/** pessoa em pé na cena 3D (ex.: a Bia chegando) */
export type Extra3D = { d: Design; pos: V3; rotY: number; pose: Pose3D; rosto: Rosto3D };

export const SupinoReal: React.FC<{
  frame: number; // frame (60 fps) — para tremida, respiração e piscadas
  cam: Cam3D;
  /** distância da barra ao peito (0.45 = embaixo, 1.15 = braço esticado) */
  dist: number;
  treme?: number;
  anilhas?: number;
  anilhaEntra?: number;
  musculo?: number;
  d?: Design;
  rosto: Rosto3D;
  noSuporte?: boolean;
  escura?: number;
  gota?: number; // 0..1 = gota de suor escorrendo
  extra?: Extra3D;
  /** "fundo" = só a academia; "frente" = banco/barra/personagens com fundo transparente (para desfocar o fundo à parte) */
  camada?: "tudo" | "fundo" | "frente";
}> = ({ frame, cam, dist, treme = 0, anilhas = 0, anilhaEntra = 1, musculo = 0, d = LUCAS, rosto, noSuporte, escura = 0, gota = -1, extra, camada = "tudo" }) => {
  const toon = useToon();
  const t2 = Math.floor(frame / 2);
  const jx = (random(`jx${t2}`) - 0.5) * treme;
  const jy = (random(`jy${t2}`) - 0.5) * treme;
  const dd = dist + jy;
  const pose: Pose3D = {
    maoE: [-0.56 + jx, OMBRO_3D_Y - 0.03, dd],
    maoD: [0.56 - jx, OMBRO_3D_Y - 0.03, dd],
    poloCotoveloE: [-1.6, OMBRO_3D_Y - 0.9, -0.5],
    poloCotoveloD: [1.6, OMBRO_3D_Y - 0.9, -0.5],
    peE: [-0.45, 0.72, -(GY - 0.12)],
    peD: [0.45, 0.78, -(GY - 0.12)],
    poloJoelho: [0, 0.6, 2],
    peFrente: [0, -1, 0],
    cabeca: -0.12,
    respira: Math.sin(frame * 0.06),
    musculo,
  };
  const barra: V3 = noSuporte ? [0, GY + 1.24, BARRA_Z - 0.12] : [0, GY + dd, BARRA_Z];
  const { width, height } = { width: 1080, height: 1920 };
  const luz = 1 - escura;
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} camera={{ fov: 42, near: 0.05, far: 100 }} gl={{ antialias: true, alpha: camada === "frente" }}>
        <CameraRig cam={cam} />
        {camada !== "frente" ? <color attach="background" args={[luz > 0.5 ? "#2b2f3f" : "#12141c"]} /> : null}
        <ambientLight intensity={0.55 * (0.35 + 0.65 * luz)} />
        <directionalLight position={[4, 7, 5]} intensity={1.15 * (0.25 + 0.75 * luz)} />
        <directionalLight position={[-5, 4, -6]} intensity={0.55} color="#9ad0ff" />
        {camada !== "frente" ? <Academia3D toon={toon} luz={luz} /> : null}
        {camada !== "fundo" ? <BancoEBarra toon={toon} barra={barra} anilhas={anilhas} anilhaEntra={anilhaEntra} /> : null}
        {camada !== "fundo" && !noSuporte ? (
          <group position={[0, GY, GZ]} rotation={[-Math.PI / 2, 0, 0]}>
            <Personagem3D d={d} pose={pose} rosto={rosto} />
          </group>
        ) : null}
        {camada !== "fundo" && gota >= 0 && !noSuporte ? <Bola p={[0.3, GY + 0.62 - gota * 0.35, GZ - 3.45 + gota * 0.1]} r={0.05} escala={[1, 1.4, 1]} cor="#9fd8ff" toon={toon} /> : null}
        {camada !== "fundo" && extra ? (
          <group position={extra.pos} rotation={[0, extra.rotY, 0]}>
            <Personagem3D d={extra.d} pose={extra.pose} rosto={extra.rosto} />
          </group>
        ) : null}
      </ThreeCanvas>
      {escura > 0 ? <AbsoluteFill style={{ background: "#05060c", opacity: escura * 0.35 }} /> : null}
    </AbsoluteFill>
  );
};
