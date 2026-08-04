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

  constructor(private canvas: HTMLCanvasElement) {
    this.engine = new Engine(this.canvas, true);
    this.scene = this.CreateScene();
    this.CreateTestBox();
    this.CreateController();
    this.CreateAudioEngine();
    this.CreateButton();
    this.CreatePointerObserver();

    this.engine.runRenderLoop(() => {
      this.scene.render();
    });


  }

  //load the skybox image by name

  getSkybox(name: string) {
    const cubemapfiles= [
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
      this.scene,
    );

    const framesPerSecond = 60;
    const gravity = -9.81;
    scene.gravity = new Vector3(0, gravity / framesPerSecond, 0);
    scene.collisionsEnabled = true;

    hemiLight.intensity = 2;

    const ground = MeshBuilder.CreateCylinder(
      "ground",
      { diameter: 10, height: 0.1 },
      this.scene,
    );

    ground.material = this.CreateGroundMaterial();

    ground.checkCollisions = true;

    const skybox = MeshBuilder.CreateBox("skyBox", { size: 100.0 }, this.scene);
    const skyboxMat = new StandardMaterial("skyBoxMat", this.scene);
    skyboxMat.backFaceCulling = false;
    skyboxMat.disableLighting = true;
    skybox.material = skyboxMat;
    skybox.infiniteDistance = true;
    skyboxMat.disableLighting = true;

    const files = this.getSkybox("taishan_mountain");
    
    skyboxMat.reflectionTexture = CubeTexture.CreateFromImages(
      files,
      this.scene,
    );
    skyboxMat.reflectionTexture.coordinatesMode = Texture.SKYBOX_MODE;

    return scene;
  }

  

  //function to create ground and edit its texture

  CreateGroundMaterial(): StandardMaterial {
    const groundMat = new StandardMaterial("groundMat", this.scene);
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

  async CreateTestBox(): Promise<void> {
    const models = await ImportMeshAsync("./models/tonytam.glb", this.scene);

    models.meshes.forEach((mesh) => {
      mesh.scaling = new Vector3(0.15, 0.15, 0.15
      );
      mesh.position = new Vector3(0, 0, 0);
      mesh.checkCollisions = true;
    });
  }

  //function to import the custom mp3 file, 3 in total

  async CreateAudioEngine(): Promise<void> {
    const audioEngine = await CreateAudioEngineAsync();
    this.audioEngine = audioEngine;
    this.mp3_1 = await CreateSoundAsync(
      "mp3_1",
      "./audio/mp3_1.mp3",
      { maxInstances: 1 },
      this.audioEngine,
    );
    this.mp3_2 = await CreateSoundAsync(
      "mp3_2",
      "./audio/mp3_2.mp3",
      { maxInstances: 1 },
      this.audioEngine,
    );
    this.mp3_3 = await CreateSoundAsync(
      "mp3_3",
      "./audio/mp3_3.mp3",
      { maxInstances: 1 },
      this.audioEngine,
    );

    this.mp3_bgm = await CreateSoundAsync(
      "mp3_bgm",
    "./audio/mp3_bgm.mp3",
    { maxInstances: 1 },
    this.audioEngine,
    );

    await this.audioEngine.unlockAsync();

    this.mp3_bgm.volume = 0.1;
    this.mp3_bgm.loop = true;
    if (!this.mp3_bgm.isPlaying) {
      this.mp3_bgm.play();
    }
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
    yellow.position = new Vector3(1.5, common_y, common_z

    );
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
    const pointerDown = (mesh: any) => {
      if (
        !mesh ||
        typeof mesh.name !== "string" ||
        mesh.name.indexOf("button") !== 0
      )
        return;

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
        this.mp3_1.stop();
        this.mp3_2.stop();
        this.mp3_3.stop();
        this.mp3_bgm.setVolume(0.1, { duration: 2, shape: AudioParameterRampShape.Logarithmic });
        soundToPlay && soundToPlay.play();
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
