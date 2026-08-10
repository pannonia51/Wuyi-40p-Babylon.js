import {
  Scene,
  Engine,
  Vector3,
  HemisphericLight,
  MeshBuilder,
  ImportMeshAsync,
  StandardMaterial,
  Texture,
  ArcRotateCamera,
  CubeTexture,
  CreateAudioEngineAsync,
  CreateSoundAsync,
  Color3,
  PointerEventTypes,
  AudioParameterRampShape,
} from "@babylonjs/core";
import "@babylonjs/loaders";
//import { registerBuiltInLoaders } from "@babylonjs/loaders/dynamic";

export class StandardMaterials {
  scene: Scene;
  engine: Engine;
  audioEngine: any;
  mp3_1: any;
  mp3_2: any;
  mp3_3: any;
  mp3_bgm: any;
  audioInitPromise: Promise<void> | null = null;
  audioUnlocked = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private modelName: string = "1st grp 1",
    private onStatus?: (message: string) => void,
  ) {
    this.engine = new Engine(this.canvas, true);
    this.scene = this.CreateScene();
    this.CreateTestBox(this.modelName);
    this.CreateController();
    this.CreateButton();
    this.CreatePointerObserver();

    this.engine.runRenderLoop(() => {
      this.scene.render();
    });
  }

  private resolveModelName(name?: string): string {
    const normalizedName = (name ?? this.modelName ?? "")
      .toString()
      .trim()
      .replace(/^['"]|['"]$/g, "");

    return normalizedName || "1st grp 1";
  }

  //load the skybox image by name

  getSkybox(name: string) {
    const cubemapfiles = [
      `./texture/skybox/${name}/nx.png`,
      `./texture/skybox/${name}/py.png`,
      `./texture/skybox/${name}/nz.png`,
      `./texture/skybox/${name}/px.png`,
      `./texture/skybox/${name}/ny.png`,
      `./texture/skybox/${name}/pz.png`,
    ];

    return cubemapfiles;
  }

  //Put the scene elements here
  CreateScene(): Scene {
    const scene = new Scene(this.engine);
    scene.useRightHandedSystem = true;
    const hemiLight = new HemisphericLight(
      "hemiLight",
      new Vector3(-1, 3, 3),
      scene,
    );

    const framesPerSecond = 60;
    const gravity = -9.81;
    scene.gravity = new Vector3(0, gravity / framesPerSecond, 0);
    scene.collisionsEnabled = true;

    hemiLight.intensity = 2;

    const ground = MeshBuilder.CreateCylinder(
      "ground",
      { diameter: 10, height: 0.1 },
      scene,
    );

    ground.material = this.CreateGroundMaterial(scene);

    ground.checkCollisions = true;

    const skybox = MeshBuilder.CreateBox("skyBox", { size: 100.0 }, scene);
    const skyboxMat = new StandardMaterial("skyBoxMat", scene);
    skyboxMat.backFaceCulling = false;
    skyboxMat.disableLighting = true;
    skybox.material = skyboxMat;
    skybox.infiniteDistance = true;
    skyboxMat.disableLighting = true;

    const files = this.getSkybox("polyu");

    skyboxMat.reflectionTexture = CubeTexture.CreateFromImages(
      files,
      scene,
    );
    skyboxMat.reflectionTexture.coordinatesMode = Texture.SKYBOX_MODE;

    return scene;
  }

  //function to create ground and edit its texture

  CreateGroundMaterial(scene: Scene): StandardMaterial {
    const groundMat = new StandardMaterial("groundMat", scene);
    const uvScale = 5;
    const texArray: Texture[] = [];

    const diffuseTex = new Texture(
      "./texture/mapping/brick_diffuse.jpg",
      this.scene,
    );
    groundMat.diffuseTexture = diffuseTex;
    texArray.push(diffuseTex);

    const normalTex = new Texture(
      "./texture/mapping/brick_normal.jpg",
      this.scene,
    );
    groundMat.bumpTexture = normalTex;
    texArray.push(normalTex);

    const aoTex = new Texture(
      "./texture/mapping/brick_ao.jpg", 
      this.scene);
    groundMat.ambientTexture = aoTex;
    texArray.push(aoTex);

    const roughnessTex = new Texture(
      "./texture/mapping/brick_rough.jpg",
      this.scene,
    );
    groundMat.specularTexture = roughnessTex;
    texArray.push(roughnessTex);

    texArray.forEach((tex) => {
      tex.uScale = uvScale;
      tex.vScale = uvScale;
    });

    return groundMat;
  }

  //function to import the custom speaker box file 

  getSpeakerBox(name: string) {
    const safeName = this.resolveModelName(name);
    const boxDir = `./models/${encodeURIComponent(safeName)}/speakerBox.glb`;

    return boxDir;
  }

  async CreateTestBox(modelName: string = this.modelName): Promise<void> {
    const resolvedName = this.resolveModelName(modelName);
    const fallbackName = "1st grp 1";

    try {
      this.onStatus?.(`Loading ${resolvedName}...`);
      const models = await ImportMeshAsync(this.getSpeakerBox(resolvedName), this.scene);

      models.meshes.forEach((mesh) => {
        mesh.scaling = new Vector3(0.15, 0.15, 0.15);
        mesh.checkCollisions = true;
      });

      this.onStatus?.(`Loaded ${resolvedName}`);
    } catch (error) {
      console.warn(`Failed to load ${resolvedName}`, error);
      this.onStatus?.(`Unable to load ${resolvedName}. Using ${fallbackName}.`);

      try {
        const fallbackModels = await ImportMeshAsync(this.getSpeakerBox(fallbackName), this.scene);

        fallbackModels.meshes.forEach((mesh) => {
          mesh.scaling = new Vector3(0.15, 0.15, 0.15);
          mesh.checkCollisions = true;
        });
      } catch (fallbackError) {
        console.warn(`Failed to load fallback model ${fallbackName}`, fallbackError);
        this.onStatus?.(`Unable to load ${fallbackName}.`);
      }
    }
  }

  //function to import the custom mp3 file, 3 in total

  private getAudioPaths(modelName: string) {
    const resolvedName = this.resolveModelName(modelName);
    const perModelBase = `./audio/${encodeURIComponent(resolvedName)}`;
    const sharedBase = "./audio";

    return {
      mp3_1: `${perModelBase}/mp3_1.mp3`,
      mp3_2: `${perModelBase}/mp3_2.mp3`,
      mp3_3: `${perModelBase}/mp3_3.mp3`,
      mp3_bgm: `${perModelBase}/mp3_bgm.mp3`,
      fallback: {
        mp3_1: `${sharedBase}/mp3_1.mp3`,
        mp3_2: `${sharedBase}/mp3_2.mp3`,
        mp3_3: `${sharedBase}/mp3_3.mp3`,
        mp3_bgm: `${sharedBase}/mp3_bgm.mp3`,
      },
    };
  }

  private async createAudioWithFallback(
    soundName: string,
    preferredPath: string,
    fallbackPath: string,
    audioEngine: any,
  ) {
    try {
      return await CreateSoundAsync(soundName, preferredPath, { maxInstances: 1 }, audioEngine);
    } catch (error) {
      console.warn(`Failed to load ${preferredPath}, using fallback ${fallbackPath}`, error);
      return await CreateSoundAsync(soundName, fallbackPath, { maxInstances: 1 }, audioEngine);
    }
  }

  async CreateAudioEngine(modelName: string = this.modelName): Promise<void> {
    const audioEngine = await CreateAudioEngineAsync();
    this.audioEngine = audioEngine;

    const audioPaths = this.getAudioPaths(modelName);

    this.mp3_1 = await this.createAudioWithFallback(
      "mp3_1",
      audioPaths.mp3_1,
      audioPaths.fallback.mp3_1,
      this.audioEngine,
    );
    this.mp3_2 = await this.createAudioWithFallback(
      "mp3_2",
      audioPaths.mp3_2,
      audioPaths.fallback.mp3_2,
      this.audioEngine,
    );
    this.mp3_3 = await this.createAudioWithFallback(
      "mp3_3",
      audioPaths.mp3_3,
      audioPaths.fallback.mp3_3,
      this.audioEngine,
    );

    this.mp3_bgm = await this.createAudioWithFallback(
      "mp3_bgm",
      audioPaths.mp3_bgm,
      audioPaths.fallback.mp3_bgm,
      this.audioEngine,
    );

    await this.audioEngine.unlockAsync();
    this.mp3_bgm.volume = 0;
    this.mp3_bgm.loop = true;
    this.audioUnlocked = true;
  }

  //the click-and-play mechanism of button

  CreateButton(): void {
    // Create three buttons (red, blue, yellow) that share the same click effect
    const buttonMatRed = new StandardMaterial("buttonMatRed", this.scene);
    const buttonMatBlue = new StandardMaterial("buttonMatBlue", this.scene);
    const buttonMatYellow = new StandardMaterial("buttonMatYellow", this.scene);

    buttonMatRed.diffuseColor = new Color3(0.8, 0.1, 0.1); // red
    buttonMatBlue.diffuseColor = new Color3(0.1, 0.1, 0.8); // blue
    buttonMatYellow.diffuseColor = new Color3(0.8, 0.8, 0.1); // yellow

     const common_y = 2.5;
    const common_z = 0.5;

    const red = MeshBuilder.CreateCylinder(
      "button_red",
      { diameter: 0.35, height: 0.25 },
      this.scene,
    );
    red.position = new Vector3(-1.6, common_y, common_z);
    red.isPickable = true;
    red.material = buttonMatRed;
    red.metadata = {
      originalDiffuse: buttonMatRed.diffuseColor.clone(),
      originalEmissive: (buttonMatRed as any).emissiveColor
        ? (buttonMatRed as any).emissiveColor.clone()
        : new Color3(0, 0, 0),
    };

    const blue = MeshBuilder.CreateCylinder(
      "button_blue",
      { diameter: 0.35, height: 0.25 },
      this.scene,
    );
    blue.position = new Vector3(-0.05, common_y, common_z);
    blue.isPickable = true;
    blue.material = buttonMatBlue;
    blue.metadata = {
      originalDiffuse: buttonMatBlue.diffuseColor.clone(),
      originalEmissive: (buttonMatBlue as any).emissiveColor
        ? (buttonMatBlue as any).emissiveColor.clone()
        : new Color3(0, 0, 0),
    };

    const yellow = MeshBuilder.CreateCylinder(
      "button_yellow",
      { diameter: 0.35, height: 0.25 },
      this.scene,
    );
    yellow.position = new Vector3(1.5, common_y, common_z);
    yellow.isPickable = true;
    yellow.material = buttonMatYellow;
    yellow.metadata = {
      originalDiffuse: buttonMatYellow.diffuseColor.clone(),
      originalEmissive: (buttonMatYellow as any).emissiveColor
        ? (buttonMatYellow as any).emissiveColor.clone()
        : new Color3(0, 0, 0),
    };
  }

  //Camera setting

  CreateController(): void {
    const camera = new ArcRotateCamera(
      "camera",
      -Math.PI / 2,
      Math.PI / 2.5,
      10,
      new Vector3(0, 1, 0),
      this.scene,
    );
    camera.attachControl(this.canvas, false);
    camera.wheelPrecision = 75;
  }

  //The pointer that makes clicking mechanism possible

  CreatePointerObserver(): void {
    const pointerDown = async (mesh: any) => {
      if (
        !mesh ||
        typeof mesh.name !== "string" ||
        mesh.name.indexOf("button") !== 0
      )
        return;

      // initialize audio on first user gesture to satisfy browser autoplay rules
      if (!this.audioUnlocked) {
        if (!this.audioInitPromise) {
          this.audioInitPromise = this.CreateAudioEngine().catch((error) => {
            console.warn("Audio init failed", error);
            this.onStatus?.("Audio loading failed");
          });
        }
        try {
          await this.audioInitPromise;
        } catch {
          // ignore; continue to try playback after gesture
        }
      }

      // select sound based on which button was clicked
      let soundToPlay: any = null;
      if (mesh.name === "button_blue")
        soundToPlay = this.mp3_1; // blue -> mp3_1
      else if (mesh.name === "button_yellow")
        soundToPlay = this.mp3_2; // yellow -> mp3_2
      else if (mesh.name === "button_red") soundToPlay = this.mp3_3; // red -> mp3_3
      // fallback to mp3_1 if mapping missing
      if (!soundToPlay) soundToPlay = this.mp3_1;

      try {
        if (this.mp3_1) this.mp3_1.stop();
        if (this.mp3_2) this.mp3_2.stop();
        if (this.mp3_3) this.mp3_3.stop();
        if (this.mp3_bgm) {
          this.mp3_bgm.setVolume(0.1, {
            duration: 2,
            shape: AudioParameterRampShape.Logarithmic,
          });
        }
        if (soundToPlay) {
          soundToPlay.play();
        }
      } catch (e) {
        console.warn("play failed", e);
      }
      try {
        const mat = mesh.material as StandardMaterial | undefined;
        if (mat) {
          // load original colors from metadata if present
          const originalDiffuse =
            mesh.metadata && mesh.metadata.originalDiffuse
              ? (mesh.metadata.originalDiffuse as Color3).clone()
              : mat.diffuseColor
              ? mat.diffuseColor.clone()
              : new Color3(0, 0, 0);
          const originalEmissive =
            mesh.metadata && mesh.metadata.originalEmissive
              ? (mesh.metadata.originalEmissive as Color3).clone()
              : (mat as any).emissiveColor
              ? (mat as any).emissiveColor.clone()
              : new Color3(0, 0, 0);

          // flash white briefly, then restore (200ms)
          mat.diffuseColor = new Color3(1, 1, 1);
          (mat as any).emissiveColor = new Color3(1, 1, 1);

          setTimeout(() => {
            try {
              mat.diffuseColor = originalDiffuse;
              (mat as any).emissiveColor = originalEmissive;
            } catch (err) {
              console.warn("restore material failed", err);
            }
          }, 200);
        }
      } catch (err) {
        console.warn("pointerDown material change failed", err);
      }
    };

    this.scene.onPointerObservable.add((pointerInfo) => {
      switch (pointerInfo.type) {
        case PointerEventTypes.POINTERDOWN:
          if (pointerInfo.pickInfo?.hit) {
            pointerDown(pointerInfo.pickInfo.pickedMesh);
          }
          break;
      }
    });
  }
}
