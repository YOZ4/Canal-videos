import { Composition } from "remotion";
import "./estilo/fontes";
import { LucasSaiyajin } from "./videos/LucasSaiyajin";
import { Folha } from "./videos/Folha/Folha";
import { LutaV2, DURACAO as DUR_LV2 } from "./videos/Luta/LutaV2";
import { LutaV3, DURACAO as DUR_LV3 } from "./videos/Luta/LutaV3";
import { TreinoEstiloB, DURACAO_B } from "./videos/Treino/TreinoEstiloB";
import { FolhaTreino } from "./videos/Treino/FolhaTreino";
import { Supino3DReal, DURACAO as DUR_S3D } from "./videos/Teste3D/Supino3DReal";
import { Treino, DURACAO as DUR_TREINO } from "./videos/Treino/Treino";
import { TesteSupino } from "./videos/Treino/TesteSupino";
import { TesteCorrida2, DURACAO as DUR_CORR2 } from "./videos/Corrida/TesteCorrida2";
import { TesteCorrida, DURACAO as DUR_CORR } from "./videos/Corrida/TesteCorrida";
import { FolhaCorrida } from "./videos/Folha/FolhaCorrida";
import { ComparaEstilos } from "./videos/Folha/ComparaEstilos";
import { Cacadores, DURACAO as DUR_CAC } from "./videos/Cacadores/Cacadores";
import { LutaTeste, DURACAO as DUR_LUTA } from "./videos/Luta/LutaTeste";
import { FolhaPoses } from "./videos/Folha/FolhaPoses";
import { FolhaVistas } from "./videos/Folha/FolhaVistas";
import { Saiyajin2D, DURACAO as DUR_SAI } from "./videos/Saiyajin2D/Saiyajin2D";
import { SaiyajinV2, DURACAO as DUR_SAI2 } from "./videos/Saiyajin2D/SaiyajinV2";
import { SaiyajinV3, DURACAO as DUR_SAI3 } from "./videos/Saiyajin2D/SaiyajinV3";
import { TesteAnimacao, DURACAO as DUR_ANIM } from "./videos/TesteAnimacao/TesteAnimacao";
import { TesteEstilo, FIM } from "./videos/TesteEstilo/TesteEstilo";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="LutaV2" component={LutaV2} durationInFrames={DUR_LV2} fps={30} width={1080} height={1920} />
      <Composition id="LutaV3" component={LutaV3} durationInFrames={DUR_LV3} fps={30} width={1080} height={1920} />
      <Composition id="TreinoEstiloB" component={TreinoEstiloB} durationInFrames={DURACAO_B} fps={30} width={1080} height={1920} />
      <Composition id="Supino3DReal" component={Supino3DReal} durationInFrames={DUR_S3D} fps={60} width={1080} height={1920} />
      <Composition id="Treino" component={Treino} durationInFrames={DUR_TREINO} fps={60} width={1080} height={1920} />
      <Composition id="TesteSupino" component={TesteSupino} durationInFrames={1} fps={30} width={3240} height={1920} />
      <Composition id="FolhaTreino" component={FolhaTreino} durationInFrames={1} fps={30} width={3000} height={1300} />
      <Composition id="TesteCorrida2" component={TesteCorrida2} durationInFrames={DUR_CORR2} fps={30} width={1080} height={1920} />
      <Composition id="TesteCorrida" component={TesteCorrida} durationInFrames={DUR_CORR} fps={30} width={1080} height={1920} />
      <Composition id="FolhaCorrida" component={FolhaCorrida} durationInFrames={1} fps={30} width={3200} height={3000} />
      <Composition id="ComparaEstilos" component={ComparaEstilos} durationInFrames={1} fps={30} width={2160} height={1920} />
      <Composition id="Cacadores" component={Cacadores} durationInFrames={DUR_CAC} fps={30} width={1080} height={1920} />
      <Composition id="FolhaVistas" component={FolhaVistas} durationInFrames={1} fps={30} width={2400} height={2560} />
      <Composition id="LutaTeste" component={LutaTeste} durationInFrames={DUR_LUTA} fps={30} width={1080} height={1920} />
      <Composition id="SaiyajinV3" component={SaiyajinV3} durationInFrames={DUR_SAI3} fps={30} width={1080} height={1920} />
      <Composition id="SaiyajinV2" component={SaiyajinV2} durationInFrames={DUR_SAI2} fps={30} width={1080} height={1920} />
      <Composition id="FolhaPoses" component={FolhaPoses} durationInFrames={1} fps={30} width={3000} height={1400} />
      <Composition id="Saiyajin2D" component={Saiyajin2D} durationInFrames={DUR_SAI} fps={30} width={1080} height={1920} />
      <Composition id="TesteAnimacao" component={TesteAnimacao} durationInFrames={DUR_ANIM} fps={30} width={1080} height={1920} />
      <Composition id="Folha" component={Folha} durationInFrames={1} fps={30} width={1600} height={1500} />
      <Composition
        id="TesteEstilo"
        component={TesteEstilo}
        durationInFrames={FIM}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="LucasSaiyajin"
        component={LucasSaiyajin}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
