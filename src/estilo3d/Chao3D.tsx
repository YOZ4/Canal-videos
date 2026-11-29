/**
 * Chão 3D sincronizado com a câmera 2D (técnica "personagens 2D sobre cenário 3D", ref. execução).
 *
 * Usa as MESMAS unidades do mundo SVG: o plano z = 0 do 3D coincide exatamente com o mundo 2D.
 *   ponto SVG (x, y)  ⇔  ponto 3D (x, CHAO_Y - y, 0)
 * A câmera 2D { x, y, zoom, rot } vira uma câmera perspectiva em (x, CHAO_Y - y, D) olhando para -z,
 * com D = f / zoom (f = distância focal em px). Assim um boneco 2D em CHAO_Y pisa exatamente no chão 3D,
 * e quando a câmera anda o chão ganha paralaxe/perspectiva de verdade (fundo e frente andam diferente).
 * Renderize entre o SVG do fundo (céu/prédios) e o SVG dos personagens. Precisa de --gl=swangle no render.
 */
import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { useToon } from "./Lucas3D";

export type Cam2D = { x: number; y: number; zoom: number; rot: number };

const FOV = 40;
const F_PX = 960 / Math.tan((FOV / 2) * (Math.PI / 180));

const Rig: React.FC<{ cam: Cam2D; chaoY: number }> = ({ cam, chaoY }) => {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    c.fov = FOV;
    c.near = 10;
    c.far = 40000;
    c.position.set(cam.x, chaoY - cam.y, F_PX / cam.zoom);
    c.rotation.set(0, 0, (cam.rot * Math.PI) / 180);
    c.updateProjectionMatrix();
  }, [c, cam.x, cam.y, cam.zoom, cam.rot, chaoY]);
  return null;
};

/** textura de lajotas (rejunte claro) feita em canvas */
const useLajota = (cor: string, rejunte: string, repX: number, repY: number) =>
  useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 128;
    const g = cv.getContext("2d")!;
    g.fillStyle = cor;
    g.fillRect(0, 0, 128, 128);
    // leve variação por lajota (não fica "jogo")
    g.fillStyle = "rgba(255,255,255,0.035)";
    g.fillRect(0, 0, 64, 64);
    g.fillRect(64, 64, 64, 64);
    g.strokeStyle = rejunte;
    g.lineWidth = 5;
    g.strokeRect(0, 0, 64, 64);
    g.strokeRect(64, 0, 64, 64);
    g.strokeRect(0, 64, 64, 64);
    g.strokeRect(64, 64, 64, 64);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
    t.anisotropy = 8;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [cor, rejunte, repX, repY]);

export type Luz3D = { x: number; y: number; z?: number; cor: string; forca: number };

/** poste 3D toon (cilindro + braço + luminária) */
const Poste: React.FC<{ x: number; z: number; toon: THREE.Texture }> = ({ x, z, toon }) => (
  <group position={[x, 0, z]}>
    <mesh position={[0, 380, 0]}>
      <cylinderGeometry args={[9, 12, 760, 10]} />
      <meshToonMaterial color="#1d1d2c" gradientMap={toon} />
    </mesh>
    <mesh position={[0, 770, 0]}>
      <boxGeometry args={[100, 26, 40]} />
      <meshToonMaterial color="#1d1d2c" gradientMap={toon} />
    </mesh>
    <mesh position={[0, 752, 0]}>
      <cylinderGeometry args={[34, 40, 10, 16]} />
      <meshBasicMaterial color="#ffe9a8" />
    </mesh>
    {/* poça de luz no chão */}
    <mesh position={[0, 1.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[300, 40]} />
      <meshBasicMaterial color="#ffe9a8" transparent opacity={0.1} depthWrite={false} />
    </mesh>
  </group>
);

export const Chao3D: React.FC<{
  cam: Cam2D;
  chaoY: number;
  /** profundidade do chão atrás dos personagens (unidades do mundo) */
  fundo?: number;
  postes?: number[];
  luzes?: Luz3D[];
  cor?: string;
  rejunte?: string;
}> = ({ cam, chaoY, fundo = 900, postes = [], luzes = [], cor = "#2b2942", rejunte = "#353251" }) => {
  const toon = useToon();
  const largura = 12000;
  const prof = fundo + 6000;
  const tex = useLajota(cor, rejunte, largura / 260, prof / 260);
  return (
    <ThreeCanvas width={1080} height={1920} style={{ position: "absolute", inset: 0 }} gl={{ antialias: true, alpha: true }}>
      <Rig cam={cam} chaoY={chaoY} />
      <ambientLight intensity={1.0} />
      <directionalLight position={[300, 900, 600]} intensity={0.6} />
      {luzes.map((l, i) =>
        l.forca > 0 ? <pointLight key={i} position={[l.x, chaoY - l.y, l.z ?? 120]} color={l.cor} intensity={l.forca * 4} distance={1400} decay={0} /> : null,
      )}
      {/* chão: começa `fundo` atrás dos bonecos e vem até depois da câmera */}
      <mesh position={[1100, 0, -fundo + prof / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[largura, prof]} />
        <meshLambertMaterial map={tex} />
      </mesh>
      {/* meio-fio no fundo (marca onde o chão termina) */}
      <mesh position={[1100, 12, -fundo]}>
        <boxGeometry args={[largura, 24, 20]} />
        <meshToonMaterial color="#3b3856" gradientMap={toon} />
      </mesh>
      {postes.map((x) => (
        <Poste key={x} x={x} z={-fundo + 120} toon={toon} />
      ))}
    </ThreeCanvas>
  );
};
