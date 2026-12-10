// Detailed 3D PBR London Eastcheap Street Environment for "The Fryscraper" (2013).
// ZERO cartoon outlines on 3D geometry. Features procedural PBR asphalt/pavement/brick/glass,
// glossy clearcoat Jaguar XJ with glowing heat hotspot, concave Walkie-Talkie skyscraper
// (with toggleable permanent sunshade), barber storefront with scorched mat, and volumetric sunbeam.
import * as THREE from "three";
import {
  createAsphaltMaps,
  createBrickMaps,
  createGlassFacadeMaps,
  createPavementMaps,
} from "../pbrTextures";

export interface LondonStreetController {
  group: THREE.Group;
  keyLightPos: THREE.Vector3;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  hotSpotLight: THREE.PointLight;
  beamMesh: THREE.Mesh;
  sunGlareMesh: THREE.Mesh;
  sunshadeGroup: THREE.Group;
  smokeGroup: THREE.Group;
  eggGroup: THREE.Group;
  update: (
    timeSec: number,
    opts?: {
      beamStrength?: number;
      overcast?: boolean;
      showSunshade?: boolean;
      showEgg?: boolean;
      smokeActive?: boolean;
    }
  ) => void;
  dispose: () => void;
}

export function buildLondonStreetEnvironment(): LondonStreetController {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  // --- Textures ---
  const asphalt = createAsphaltMaps(4, 8);
  const pavement = createPavementMaps(5, 8);
  const brick = createBrickMaps(3, 2);
  const glass = createGlassFacadeMaps(6, 12);
  [asphalt, pavement, brick, glass].forEach((m) => {
    track(m.map);
    track(m.roughnessMap);
    track(m.normalMap);
  });

  // --- Lighting ---
  const hemiLight = new THREE.HemisphereLight("#c9e4ff", "#6e5a46", 0.95);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight("#fff1d0", 2.9);
  sunLight.position.set(6.5, 11.5, -5.0);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 1.0;
  sunLight.shadow.camera.far = 35;
  sunLight.shadow.camera.left = -8;
  sunLight.shadow.camera.right = 8;
  sunLight.shadow.camera.top = 8;
  sunLight.shadow.camera.bottom = -8;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.025;
  group.add(sunLight);

  const hotSpotLight = new THREE.PointLight("#ffcf6e", 4.5, 9, 1.6);
  hotSpotLight.position.set(0.7, 1.4, 0.2);
  group.add(hotSpotLight);

  // --- Asphalt Road ---
  const roadMat = track(
    new THREE.MeshStandardMaterial({
      map: asphalt.map,
      roughnessMap: asphalt.roughnessMap,
      normalMap: asphalt.normalMap,
      roughness: 0.85,
      metalness: 0.05,
    })
  );
  const road = new THREE.Mesh(track(new THREE.PlaneGeometry(16, 32)), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(1.8, -0.01, -2);
  road.receiveShadow = true;
  group.add(road);

  // UK Double Yellow Lines along curb
  const yellowMat = track(new THREE.MeshStandardMaterial({ color: "#e5b82e", roughness: 0.75 }));
  for (const dx of [-0.55, -0.35]) {
    const line = new THREE.Mesh(track(new THREE.PlaneGeometry(0.08, 28)), yellowMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(dx, 0.004, -2);
    line.receiveShadow = true;
    group.add(line);
  }

  // --- Raised Flagstone Sidewalk ---
  const paveMat = track(
    new THREE.MeshStandardMaterial({
      map: pavement.map,
      roughnessMap: pavement.roughnessMap,
      normalMap: pavement.normalMap,
      roughness: 0.82,
      metalness: 0.04,
    })
  );
  const sidewalk = new THREE.Mesh(track(new THREE.BoxGeometry(5.8, 0.14, 30)), paveMat);
  sidewalk.position.set(-3.7, 0.07, -2);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  const curbMat = track(new THREE.MeshStandardMaterial({ color: "#8c8982", roughness: 0.78 }));
  const curb = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.16, 30)), curbMat);
  curb.position.set(-0.78, 0.08, -2);
  curb.receiveShadow = true;
  curb.castShadow = true;
  group.add(curb);

  // --- Brick Barber Shop Storefront (left side) ---
  const brickMat = track(
    new THREE.MeshStandardMaterial({
      map: brick.map,
      roughnessMap: brick.roughnessMap,
      normalMap: brick.normalMap,
      roughness: 0.88,
    })
  );
  const storefront = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 7.2, 18)), brickMat);
  storefront.position.set(-5.6, 3.6, -2.5);
  storefront.receiveShadow = true;
  storefront.castShadow = true;
  group.add(storefront);

  // Shop awning & dark glass window
  const awningMat = track(new THREE.MeshStandardMaterial({ color: "#7c2329", roughness: 0.72 }));
  const awning = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.14, 4.6)), awningMat);
  awning.position.set(-3.4, 3.05, 0.4);
  awning.rotation.z = -0.24;
  awning.castShadow = true;
  group.add(awning);

  const shopWinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#1b2836",
      roughness: 0.1,
      metalness: 0.15,
      clearcoat: 1.0,
    })
  );
  const shopWin = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 2.2, 3.8)), shopWinMat);
  shopWin.position.set(-3.88, 1.55, 0.4);
  group.add(shopWin);

  // Classic spinning Barber Pole
  const poleGroup = new THREE.Group();
  poleGroup.position.set(-3.72, 1.95, 2.55);
  const poleGlass = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 16)),
    track(new THREE.MeshStandardMaterial({ color: "#e8edf2", roughness: 0.25 }))
  );
  const poleStripe1 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.116, 0.116, 0.22, 16)),
    track(new THREE.MeshStandardMaterial({ color: "#c92a2a", roughness: 0.35 }))
  );
  poleStripe1.position.y = 0.16;
  const poleStripe2 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.116, 0.116, 0.22, 16)),
    track(new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.35 }))
  );
  poleStripe2.position.y = -0.16;
  const poleCapMat = track(new THREE.MeshStandardMaterial({ color: "#d4d8df", metalness: 0.85, roughness: 0.2 }));
  const capTop = new THREE.Mesh(track(new THREE.SphereGeometry(0.13, 14, 14)), poleCapMat);
  capTop.position.y = 0.44;
  const capBot = new THREE.Mesh(track(new THREE.SphereGeometry(0.13, 14, 14)), poleCapMat);
  capBot.position.y = -0.44;
  poleGroup.add(poleGlass, poleStripe1, poleStripe2, capTop, capBot);
  group.add(poleGroup);

  // Scorched Welcome Mat outside barber door
  const matMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.95, 0.03, 1.35)),
    track(new THREE.MeshStandardMaterial({ color: "#8c653c", roughness: 0.96 }))
  );
  matMesh.position.set(-3.1, 0.155, 1.8);
  matMesh.receiveShadow = true;
  group.add(matMesh);

  const burnHole = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.24, 18)),
    track(new THREE.MeshStandardMaterial({ color: "#121010", roughness: 0.98 }))
  );
  burnHole.rotation.x = -Math.PI / 2;
  burnHole.position.set(-3.05, 0.174, 1.82);
  group.add(burnHole);

  const emberRing = new THREE.Mesh(
    track(new THREE.RingGeometry(0.22, 0.28, 20)),
    track(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.75, 0.18) }))
  );
  emberRing.rotation.x = -Math.PI / 2;
  emberRing.position.set(-3.05, 0.175, 1.82);
  group.add(emberRing);

  // --- Glossy Clearcoat Dark-Green Jaguar XJ parked at curb ---
  const carGroup = new THREE.Group();
  carGroup.position.set(1.15, 0, -0.35);
  const carPaint = track(
    new THREE.MeshPhysicalMaterial({
      color: "#1f5a44",
      metalness: 0.48,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    })
  );
  const carGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: "#0e1824",
      roughness: 0.06,
      metalness: 0.2,
      clearcoat: 1.0,
    })
  );
  const chromeMat = track(new THREE.MeshStandardMaterial({ color: "#e4e9f0", metalness: 0.92, roughness: 0.12 }));
  const tireMat = track(new THREE.MeshStandardMaterial({ color: "#191a1f", roughness: 0.85 }));

  const lowerBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.88, 0.62, 4.55)), carPaint);
  lowerBody.position.set(0, 0.62, 0);
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  carGroup.add(lowerBody);

  const cabin = new THREE.Mesh(track(new THREE.BoxGeometry(1.62, 0.52, 2.25)), carGlass);
  cabin.position.set(0, 1.16, -0.18);
  cabin.castShadow = true;
  carGroup.add(cabin);

  const roof = new THREE.Mesh(track(new THREE.BoxGeometry(1.58, 0.08, 1.85)), carPaint);
  roof.position.set(0, 1.43, -0.18);
  carGroup.add(roof);

  // Chrome front grille & glowing headlights
  const grille = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.26, 0.08)), chromeMat);
  grille.position.set(0, 0.58, 2.28);
  carGroup.add(grille);

  const headLightMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.45, 1.55) }));
  for (const sx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.14, 0.08)), headLightMat);
    hl.position.set(sx, 0.64, 2.27);
    carGroup.add(hl);
  }

  // Drooping melted wing mirror on the street/sidewalk side (-x)
  const mirrorStem = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.08, 0.12)), carPaint);
  mirrorStem.position.set(-1.02, 0.96, 0.72);
  mirrorStem.rotation.z = 0.42;
  carGroup.add(mirrorStem);

  const mirrorMelt = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 14, 14)), carPaint);
  mirrorMelt.scale.set(1.1, 1.55, 0.9);
  mirrorMelt.position.set(-1.12, 0.86, 0.72);
  carGroup.add(mirrorMelt);

  // 4 wheels
  const wheelGeo = track(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 20));
  const rimGeo = track(new THREE.CylinderGeometry(0.21, 0.21, 0.26, 16));
  for (const [wx, wz] of [
    [-0.92, 1.38],
    [0.92, 1.38],
    [-0.92, -1.38],
    [0.92, -1.38],
  ]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.34, wz);
    w.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, 0.34, wz);
    carGroup.add(w, rim);
  }
  group.add(carGroup);

  // --- Concave Glass Walkie-Talkie Skyscraper (Background Hero) ---
  const towerGroup = new THREE.Group();
  towerGroup.position.set(2.4, 0, -14.5);

  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      map: glass.map,
      roughnessMap: glass.roughnessMap,
      normalMap: glass.normalMap,
      emissive: new THREE.Color("#294a6e"),
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.45,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    })
  );

  // Concave curved cylinder slice facing the street (curved like a giant spoon!)
  const facadeGeo = track(
    new THREE.CylinderGeometry(7.2, 5.4, 26, 28, 12, true, Math.PI * 0.76, Math.PI * 0.48)
  );
  // Invert inward curve by flipping along Z so the concave belly faces +Z (the street)
  const facade = new THREE.Mesh(facadeGeo, glassMat);
  facade.scale.set(1, 1, -0.55);
  facade.position.set(0, 13, 3.8);
  towerGroup.add(facade);

  const towerCore = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.6, 26.2, 4.2)),
    track(new THREE.MeshStandardMaterial({ color: "#3b5670", roughness: 0.45, metalness: 0.5 }))
  );
  towerCore.position.set(0, 13.1, -1.2);
  towerGroup.add(towerCore);

  // Blazing HDR sun glare strip on the concave glass facade (triggers Selective HDR Bloom!)
  const sunGlareMat = track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.4, 2.2, 1.55),
      transparent: true,
      opacity: 0.75,
    })
  );
  const sunGlareMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(1.9, 16.5)), sunGlareMat);
  sunGlareMesh.position.set(-0.3, 13.5, 0.95);
  towerGroup.add(sunGlareMesh);

  // Permanent Brise-Soleil Sunshade Louvers (toggled on during the fix shot!)
  const sunshadeGroup = new THREE.Group();
  const louverMat = track(new THREE.MeshStandardMaterial({ color: "#b6bec9", metalness: 0.72, roughness: 0.35 }));
  const louverGeo = track(new THREE.BoxGeometry(8.4, 0.22, 0.55));
  for (let i = 0; i < 18; i++) {
    const fin = new THREE.Mesh(louverGeo, louverMat);
    fin.position.set(0, 3.2 + i * 1.15, 1.25);
    sunshadeGroup.add(fin);
  }
  sunshadeGroup.visible = false;
  towerGroup.add(sunshadeGroup);
  group.add(towerGroup);

  // --- Volumetric Sunbeam Cone from Tower to Car/Pavement ---
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.3, 1.15, 0.78),
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const beamMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 2.2, 18, 20, 1, true)), beamMat);
  beamMesh.position.set(0.85, 6.4, -5.2);
  beamMesh.rotation.x = 0.62;
  beamMesh.rotation.z = -0.14;
  group.add(beamMesh);

  // --- Rising Translucent Heat Smoke Puffs over the Jaguar ---
  const smokeGroup = new THREE.Group();
  const smokeMat = track(
    new THREE.MeshBasicMaterial({
      color: "#d4d8de",
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })
  );
  const smokePuffs: THREE.Mesh[] = [];
  const puffGeo = track(new THREE.SphereGeometry(0.24, 12, 12));
  for (let i = 0; i < 8; i++) {
    const puff = new THREE.Mesh(puffGeo, smokeMat);
    smokePuffs.push(puff);
    smokeGroup.add(puff);
  }
  group.add(smokeGroup);

  // --- Sizzling Frying Pan & Egg on the Pavement ---
  const eggGroup = new THREE.Group();
  eggGroup.position.set(-1.55, 0.16, 1.25);
  const panBody = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.26, 0.22, 0.05, 20)),
    track(new THREE.MeshStandardMaterial({ color: "#22242a", metalness: 0.65, roughness: 0.35 }))
  );
  const panHandle = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.32, 0.03, 0.06)),
    track(new THREE.MeshStandardMaterial({ color: "#1c1d22", roughness: 0.5 }))
  );
  panHandle.position.set(0.35, 0.02, 0);
  const eggWhite = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.16, 0.17, 0.02, 18)),
    track(new THREE.MeshStandardMaterial({ color: "#fffdf5", roughness: 0.3 }))
  );
  eggWhite.position.y = 0.03;
  const eggYolk = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.065, 14, 14)),
    track(new THREE.MeshStandardMaterial({ color: "#ffb010", roughness: 0.2 }))
  );
  eggYolk.scale.set(1, 0.55, 1);
  eggYolk.position.y = 0.05;
  eggGroup.add(panBody, panHandle, eggWhite, eggYolk);
  group.add(eggGroup);

  // Neighboring background London buildings for skyline depth
  const sideBldgMat = track(new THREE.MeshStandardMaterial({ color: "#58606b", roughness: 0.78 }));
  const leftBldg = new THREE.Mesh(track(new THREE.BoxGeometry(7, 17, 8)), sideBldgMat);
  leftBldg.position.set(-7.5, 8.5, -15.5);
  const rightBldg = new THREE.Mesh(track(new THREE.BoxGeometry(8, 15, 8)), sideBldgMat);
  rightBldg.position.set(10.5, 7.5, -14.5);
  group.add(leftBldg, rightBldg);

  return {
    group,
    keyLightPos: sunLight.position.clone(),
    sunLight,
    hemiLight,
    hotSpotLight,
    beamMesh,
    sunGlareMesh,
    sunshadeGroup,
    smokeGroup,
    eggGroup,
    update(timeSec, opts = {}) {
      const overcast = opts.overcast ?? false;
      const beamStrength = opts.beamStrength ?? (overcast ? 0 : 1);
      sunLight.intensity = overcast ? 1.15 : 2.95;
      sunLight.color.set(overcast ? "#b8c7d9" : "#fff1d0");
      hemiLight.intensity = overcast ? 1.05 : 0.95;
      hotSpotLight.intensity = beamStrength * (4.2 + 0.6 * Math.sin(timeSec * 6));

      beamMesh.visible = beamStrength > 0.02;
      (beamMesh.material as THREE.MeshBasicMaterial).opacity = 0.08 * beamStrength;
      sunGlareMesh.visible = !overcast && !(opts.showSunshade ?? false);
      sunshadeGroup.visible = opts.showSunshade ?? false;
      eggGroup.visible = opts.showEgg ?? true;

      const smokeOn = opts.smokeActive ?? beamStrength > 0.25;
      smokeGroup.visible = smokeOn;
      if (smokeOn) {
        smokePuffs.forEach((p, i) => {
          const u = ((timeSec * 0.55 + i * 0.125) % 1 + 1) % 1;
          p.position.set(
            0.05 + Math.sin(timeSec * 2 + i * 1.3) * 0.22,
            0.95 + u * 2.1,
            0.35 + Math.cos(timeSec * 1.7 + i) * 0.18
          );
          const sc = 0.5 + u * 1.4;
          p.scale.set(sc, sc, sc);
        });
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
