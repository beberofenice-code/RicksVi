// Detailed 3D PBR Las Vegas Vdara Hotel Pool Deck Environment for the callback twist (2010).
// Features travertine pool deck, shimmering turquoise swimming pool, curved glass Vdara tower
// with HDR sun glare, poolside loungers, umbrella, and blazing solar death-ray cone!
import * as THREE from "three";
import { createGlassFacadeMaps, createPoolDeckMaps } from "../pbrTextures";

export interface VegasPoolController {
  group: THREE.Group;
  keyLightPos: THREE.Vector3;
  update: (timeSec: number) => void;
  dispose: () => void;
}

export function buildVegasPoolEnvironment(): VegasPoolController {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  const deckMaps = createPoolDeckMaps(6, 6);
  const glassMaps = createGlassFacadeMaps(6, 12);
  [deckMaps, glassMaps].forEach((m) => {
    track(m.map);
    track(m.roughnessMap);
    track(m.normalMap);
  });

  // --- Blazing Desert Sun Lighting ---
  const hemi = new THREE.HemisphereLight("#9cd4ff", "#d4b88c", 1.0);
  group.add(hemi);

  const sun = new THREE.DirectionalLight("#fff5d4", 3.2);
  sun.position.set(-6.0, 12.0, -5.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 35;
  sun.shadow.camera.left = -8;
  sun.shadow.camera.right = 8;
  sun.shadow.camera.top = 8;
  sun.shadow.camera.bottom = -8;
  sun.shadow.bias = -0.0004;
  group.add(sun);

  const deckMat = track(
    new THREE.MeshStandardMaterial({
      map: deckMaps.map,
      roughnessMap: deckMaps.roughnessMap,
      normalMap: deckMaps.normalMap,
      roughness: 0.72,
    })
  );
  const deck = new THREE.Mesh(track(new THREE.PlaneGeometry(24, 24)), deckMat);
  deck.rotation.x = -Math.PI / 2;
  deck.receiveShadow = true;
  group.add(deck);

  // --- Shimmering Turquoise Swimming Pool ---
  const waterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#15b8d4",
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })
  );
  const poolWater = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 5.4)), waterMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(1.6, 0.02, -1.6);
  group.add(poolWater);

  // White stone pool coping border
  const copingMat = track(new THREE.MeshStandardMaterial({ color: "#f2ece0", roughness: 0.65 }));
  const copingFront = new THREE.Mesh(track(new THREE.BoxGeometry(7.6, 0.08, 0.35)), copingMat);
  copingFront.position.set(1.6, 0.04, 1.15);
  const copingLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.35, 0.08, 5.8)), copingMat);
  copingLeft.position.set(-2.05, 0.04, -1.6);
  group.add(copingFront, copingLeft);

  // --- Pool Lounger & Coral Patio Umbrella ---
  const loungerMat = track(new THREE.MeshStandardMaterial({ color: "#f7f4ee", roughness: 0.55 }));
  const frameMat = track(new THREE.MeshStandardMaterial({ color: "#c4c9d1", metalness: 0.75, roughness: 0.25 }));
  const lounger = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.16, 1.9)), loungerMat);
  lounger.position.set(-1.1, 0.26, 0.8);
  lounger.castShadow = true;
  lounger.receiveShadow = true;
  const backrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.14, 0.75)), loungerMat);
  backrest.position.set(-1.1, 0.55, -0.05);
  backrest.rotation.x = 0.65;
  backrest.castShadow = true;
  group.add(lounger, backrest);

  const umbrellaPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 10)), frameMat);
  umbrellaPole.position.set(-2.2, 1.25, 0.5);
  umbrellaPole.castShadow = true;
  const umbrellaTop = new THREE.Mesh(
    track(new THREE.ConeGeometry(1.35, 0.55, 8)),
    track(new THREE.MeshStandardMaterial({ color: "#e85d4a", roughness: 0.72 }))
  );
  umbrellaTop.position.set(-2.2, 2.45, 0.5);
  umbrellaTop.castShadow = true;
  group.add(umbrellaPole, umbrellaTop);

  // --- Curved Glass Vdara Hotel Tower (Background) ---
  const vGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      map: glassMaps.map,
      roughnessMap: glassMaps.roughnessMap,
      normalMap: glassMaps.normalMap,
      color: "#8cc8f2",
      emissive: new THREE.Color("#22486e"),
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.45,
      clearcoat: 1.0,
    })
  );
  const vdaraCurve = new THREE.Mesh(
    track(new THREE.CylinderGeometry(9.5, 9.5, 28, 32, 1, true, Math.PI * 0.72, Math.PI * 0.56)),
    vGlassMat
  );
  vdaraCurve.scale.set(1, 1, -0.5);
  vdaraCurve.position.set(0.5, 14, -10.5);
  group.add(vdaraCurve);

  // Blazing HDR Death-Ray Glare & Volumetric Beam
  const glare = new THREE.Mesh(
    track(new THREE.PlaneGeometry(2.4, 18)),
    track(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.45), transparent: true, opacity: 0.75 }))
  );
  glare.position.set(0.4, 14, -15.0);
  group.add(glare);

  const beam = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.45, 1.8, 19, 20, 1, true)),
    track(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.3, 1.15, 0.78),
        transparent: true,
        opacity: 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    )
  );
  beam.position.set(-0.3, 6.8, -5.5);
  beam.rotation.x = 0.65;
  group.add(beam);

  return {
    group,
    keyLightPos: sun.position.clone(),
    update(timeSec) {
      waterMat.roughness = 0.07 + 0.03 * Math.sin(timeSec * 3.5);
      (beam.material as THREE.MeshBasicMaterial).opacity = 0.20 + 0.06 * Math.sin(timeSec * 6.5);
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
