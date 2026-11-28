import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Bola, OMBRO_3D_Y, Personagem3D, useToon, type Pose3D, type Rosto3D, type V3 } from "../../estilo3d/Lucas3D";
import { LUCAS } from "../../estilo2d/personagens";
import { PoeiraFlutuante } from "../../estilo2d/Acabamento";
import { Textura } from "../../estilo2d/chibi/RuaTexturizada";

/** Teste: supino com personagem 3D e câmera orbitando (sem efeito "papel") */
export const DURACAO = 540; // 9 s a 60 fps
const TROCA = 300; // 5 s: corta pra "1 ano depois"

const TOPO_BANCO = 0.85;
const GY = TOPO_BANCO + 0.33; // altura do corpo deitado
const GZ = 1.43; // quadril em z≈0
const BARRA_Z = GZ - (OMBRO_3D_Y - 0.03);
const ease = Easing.inOut(Easing.cubic);
const k = (f: number, a: number, b: number, v0: number, v1: number, e = ease) =>
  interpolate(f, [a, b], [v0, v1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });

const CameraRig: React.FC<{ pos: V3; alvo: V3; fov: number }> = ({ pos, alvo, fov }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    cam.position.set(...pos);
    cam.fov = fov;
    cam.lookAt(...alvo);
    cam.updateProjectionMatrix();
  }, [cam, pos[0], pos[1], pos[2], alvo[0], alvo[1], alvo[2], fov]);
  return null;
};

const Academia3D: React.FC<{ toon: THREE.Texture }> = ({ toon }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[30, 30]} />
      <meshToonMaterial color="#1c1e28" gradientMap={toon} />
    </mesh>
    {/* parede do fundo (atrás da cabeça) e lateral */}
    <mesh position={[0, 4, -5]}>
      <planeGeometry args={[30, 8]} />
      <meshToonMaterial color="#2b2f3f" gradientMap={toon} />
    </mesh>
    <mesh position={[-5, 4, 0]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[30, 8]} />
      <meshToonMaterial color="#2b2f3f" gradientMap={toon} />
    </mesh>
    {/* faixa amarela */}
    <mesh position={[0, 1.05, -4.98]}>
      <planeGeometry args={[30, 0.14]} />
      <meshBasicMaterial color="#f2c12e" />
    </mesh>
    <mesh position={[-4.98, 1.05, 0]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[30, 0.14]} />
      <meshBasicMaterial color="#f2c12e" />
    </mesh>
    {/* espelho grande na parede do fundo */}
    <mesh position={[0.5, 2.55, -4.97]}>
      <planeGeometry args={[6.5, 2.6]} />
      <meshBasicMaterial color="#7f9fb4" />
    </mesh>
    {[-1.6, 0.6].map((x) => (
      <mesh key={x} position={[x, 2.55, -4.96]} rotation={[0, 0, 0.5]}>
        <planeGeometry args={[0.5, 3.2]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.25} />
      </mesh>
    ))}
    {/* painéis na parede lateral */}
    {[-3, -1, 1, 3].map((z) => (
      <mesh key={z} position={[-4.97, 2.6, z]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.6, 2.6]} />
        <meshToonMaterial color="#353a4d" gradientMap={toon} />
      </mesh>
    ))}
    {/* lâmpadas */}
    {[-2.5, 0, 2.5].map((x) => (
      <mesh key={x} position={[x, 5.2, -4.9]}>
        <boxGeometry args={[1.4, 0.16, 0.1]} />
        <meshBasicMaterial color="#f4f7ff" />
      </mesh>
    ))}
  </group>
);

const CORES = ["#e8343f", "#2f6fd6", "#f2c12e", "#2e9e4f"];

const BancoEBarra: React.FC<{ toon: THREE.Texture; barraY: number; anilhas: number }> = ({ toon, barraY, anilhas }) => (
  <group>
    {/* banco */}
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
    {/* suporte (2 colunas + ganchos) */}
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
    {/* barra */}
    <group position={[0, barraY, BARRA_Z]} rotation={[0, 0, Math.PI / 2]}>
      <mesh>
        <cylinderGeometry args={[0.035, 0.035, 3.3, 16]} />
        <meshToonMaterial color="#c2c8d4" gradientMap={toon} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.035 + 0.02, 0.035 + 0.02, 3.3, 16]} />
        <meshBasicMaterial color="#1d1424" side={THREE.BackSide} />
      </mesh>
      {[-1, 1].map((s) =>
        new Array(anilhas).fill(0).map((_, i) => (
          <group key={`${s}${i}`} position={[0, s * (1.25 + i * 0.09), 0]}>
            <mesh>
              <cylinderGeometry args={[0.42 - i * 0.04, 0.42 - i * 0.04, 0.07, 28]} />
              <meshToonMaterial color={CORES[i % 4]} gradientMap={toon} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.44 - i * 0.04, 0.44 - i * 0.04, 0.09, 28]} />
              <meshBasicMaterial color="#1d1424" side={THREE.BackSide} />
            </mesh>
          </group>
        )),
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

const Cena: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const toon = useToon();
  const ano = frame >= TROCA;
  const f = ano ? frame - TROCA : frame;
  // barra: d = distância do peito (corpo deitado)
  const treme = ano ? 0 : 0.012;
  const t2 = Math.floor(frame / 2);
  const jx = (random(`jx${t2}`) - 0.5) * treme;
  const jy = (random(`jy${t2}`) - 0.5) * treme;
  const d = ano ? 0.75 + 0.38 * Math.sin(f * 0.07 + Math.PI / 2) : k(f, 0, 280, 0.45, 0.92) + jy;
  const mu = ano ? 1 : 0;
  // alvos (espaço do corpo em pé)
  const pose: Pose3D = {
    maoE: [-0.56 + jx, OMBRO_3D_Y - 0.03, d],
    maoD: [0.56 - jx, OMBRO_3D_Y - 0.03, d],
    poloCotoveloE: [-1.6, OMBRO_3D_Y - 0.9, -0.5],
    poloCotoveloD: [1.6, OMBRO_3D_Y - 0.9, -0.5],
    peE: [-0.45, 0.72, -(GY - 0.12)],
    peD: [0.45, 0.78, -(GY - 0.12)],
    poloJoelho: [0, 0.6, 2],
    peFrente: [0, -1, 0],
    cabeca: -0.12,
    respira: Math.sin(frame * 0.06),
    musculo: mu,
  };
  const pisca = (frame % 170) < 6;
  const rosto: Rosto3D = ano ? { olhos: pisca ? 0.1 : 0.85, sobrancelha: 10, boca: 0, olhar: [0, -0.3] } : { olhos: pisca ? 0.1 : 0.45, sobrancelha: 18, boca: 1 };
  const barraY = GY + d;
  // câmera: close lateral na barra → órbita até o plano 3/4 do banco
  const dur = ano ? 160 : 260;
  const i0 = ano ? 0 : 60;
  // começo: lado da cabeça (sem a coluna na frente); 1 ano: começa nos pés, alto, e gira pro lado
  const ang = ano ? k(f, i0, i0 + dur, 8, 34) : k(f, i0, i0 + dur, 84, 36); // graus (90 = lado +x; 0 = pés)
  const raio = ano ? k(f, i0, i0 + dur, 6.4, 5.2) : k(f, i0, i0 + dur, 3.0, 5.6);
  const alt = ano ? k(f, i0, i0 + dur, 5.2, 4.5) : k(f, i0, i0 + dur, barraY + 1.0, 4.4);
  const a = (ang * Math.PI) / 180;
  const centro: V3 = ano ? [0, 1.25, -1.0] : [0, k(f, i0, i0 + dur, barraY - 0.4, 1.25), k(f, i0, i0 + dur, BARRA_Z - 0.35, -1.0)];
  const pos: V3 = [Math.sin(a) * raio + centro[0], alt, Math.cos(a) * raio + centro[2]];
  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 42, near: 0.05, far: 100 }} gl={{ antialias: true }}>
      <CameraRig pos={pos} alvo={centro} fov={42} />
      <color attach="background" args={["#2b2f3f"]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 7, 5]} intensity={1.15} />
      <directionalLight position={[-5, 4, -6]} intensity={0.55} color="#9ad0ff" />
      <Academia3D toon={toon} />
      <BancoEBarra toon={toon} barraY={barraY} anilhas={ano ? 4 : 0} />
      <group position={[0, GY, GZ]} rotation={[-Math.PI / 2, 0, 0]}>
        <Personagem3D d={LUCAS} pose={pose} rosto={rosto} />
      </group>
      {!ano && frame > 180 ? <Bola p={[0.25, GY + 0.55 - Math.min(0.3, (frame - 180) * 0.004), GZ - 3.4]} r={0.05} escala={[1, 1.4, 1]} cor="#9fd8ff" toon={toon} /> : null}
    </ThreeCanvas>
  );
};

export const Supino3DReal: React.FC = () => {
  const frame = useCurrentFrame();
  const flash = interpolate(frame, [TROCA - 4, TROCA, TROCA + 12], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Cena />
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <svg width={1080} height={1920}>
          <PoeiraFlutuante quantidade={14} />
          <Textura />
        </svg>
      </AbsoluteFill>
      {frame >= TROCA ? (
        <div style={{ position: "absolute", top: 230, width: "100%", textAlign: "center" }}>
          <span style={{ fontFamily: "Fredoka", fontWeight: 700, fontSize: 52, color: "#fff", background: "#ff9b2f", padding: "10px 30px", borderRadius: 16, border: "5px solid #1d1424" }}>1 ANO DEPOIS</span>
        </div>
      ) : null}
      {flash > 0 ? <AbsoluteFill style={{ background: "#fffbe8", opacity: flash }} /> : null}
    </AbsoluteFill>
  );
};


