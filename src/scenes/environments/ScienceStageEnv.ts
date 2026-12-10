// Detailed 3D PBR Science Optics Stage for Professor Juniper's parabolic dish explanation.
// Features a curved reflective concave mirror dish, animated glowing HDR golden solar rays
// converging on a focal hotspot, wooden workbench foreground prop, and warm studio lamps.
import * as THREE from "three";
import { createPavementMaps } from "../pbrTextures";

export interface ScienceStageController {
  group: THREE.Group;
  keyLightPos: THREE.Vector3;
  update: (timeSec: number) => void;
  dispose: () => void;
}

export function buildScienceStageEnvironment(): ScienceStageController {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  const floorMaps = createPavementMaps(4, 4);
  track(floorMaps.map);
  track(floorMaps.roughnessMap);
  track(floorMaps.normalMap);

  // --- Studio Lighting ---
  const hemi = new THREE.HemisphereLight("#7fa8e8", "#241d18", 0.72);
  group.add(hemi);

  const keyLight = new THREE.DirectionalLight("#ffe8b8", 2.5);
  keyLight.position.set(4.5, 7.5, 4.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 24;
  keyLight.shadow.camera.left = -6;
  keyLight.shadow.camera.right = 6;
  keyLight.shadow.camera.top = 6;
  keyLight.shadow.camera.bottom = -6;
  keyLight.shadow.bias = -0.0004;
  group.add(keyLight);

  const focalLight = new THREE.PointLight("#ffbe3b", 4.0, 7, 1.5);
  focalLight.position.set(0.7, 1.15, 0.35);
  group.add(focalLight);

  // --- Studio Floor & Deep Navy Curved Backdrop ---
  const floor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(18, 18)),
    track(
      new THREE.MeshStandardMaterial({
        map: floorMaps.map,
        roughnessMap: floorMaps.roughnessMap,
        normalMap: floorMaps.normalMap,
        color: "#364054",
        roughness: 0.78,
      })
    )
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const backWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(16, 9, 0.4)),
    track(new THREE.MeshStandardMaterial({ color: "#1a2842", roughness: 0.85 }))
  );
  backWall.position.set(0, 4.5, -4.2);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Framed Chalkboard behind Juniper
  const boardFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.6, 2.9, 0.14)),
    track(new THREE.MeshStandardMaterial({ color: "#6e472b", roughness: 0.65 }))
  );
  boardFrame.position.set(0, 2.35, -3.95);
  const boardSurface = new THREE.Mesh(
    track(new THREE.PlaneGeometry(5.2, 2.55)),
    track(new THREE.MeshStandardMaterial({ color: "#1d382c", roughness: 0.92 }))
  );
  boardSurface.position.set(0, 2.35, -3.86);
  group.add(boardFrame, boardSurface);

  // --- Concave Parabolic Glass Mirror Model on Brass Stand ---
  const dishGroup = new THREE.Group();
  dishGroup.position.set(-1.05, 1.25, -0.8);
  dishGroup.rotation.y = 0.52;

  const mirrorMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#98c8f0",
      metalness: 0.85,
      roughness: 0.06,
      clearcoat: 1.0,
    })
  );
  const dishMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.2, 1.2, 2.3, 24, 1, true, -0.55, 1.1)),
    mirrorMat
  );
  dishMesh.scale.set(1, 1, -0.45);
  dishMesh.castShadow = true;
  dishGroup.add(dishMesh);

  const standMat = track(new THREE.MeshStandardMaterial({ color: "#b89044", metalness: 0.8, roughness: 0.25 }));
  const standPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.08, 1.25, 12)), standMat);
  standPost.position.y = -0.65;
  const standBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.48, 0.08, 18)), standMat);
  standBase.position.y = -1.22;
  dishGroup.add(standPost, standBase);
  group.add(dishGroup);

  // --- Animated Converging Golden HDR Solar Rays ---
  const rayMat = track(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.6, 2.0, 0.55),
      transparent: true,
      opacity: 0.82,
    })
  );
  const rays: THREE.Mesh[] = [];
  const focalPt = new THREE.Vector3(0.65, 1.92, -0.1);
  const startYs = [1.45, 1.75, 2.05, 2.35, 2.65];
  for (const sy of startYs) {
    const start = new THREE.Vector3(-0.95, sy, -0.65);
    const dir = focalPt.clone().sub(start);
    const len = dir.length();
    const ray = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, len, 10)), rayMat);
    ray.position.copy(start).addScaledVector(dir, 0.5);
    ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    rays.push(ray);
    group.add(ray);
  }

  // Glowing HDR Focal Point Orb
  const focalOrb = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.16, 18, 18)),
    track(new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.2, 0.65) }))
  );
  focalOrb.position.copy(focalPt);
  group.add(focalOrb);

  // Foreground Wooden Lab Desk (creates creamy near-foreground bokeh!)
  const desk = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.2, 0.85, 0.75)),
    track(new THREE.MeshStandardMaterial({ color: "#5c3b24", roughness: 0.68 }))
  );
  desk.position.set(0.6, 0.42, 2.35);
  desk.castShadow = true;
  desk.receiveShadow = true;
  group.add(desk);

  return {
    group,
    keyLightPos: keyLight.position.clone(),
    update(timeSec) {
      const pulse = 0.88 + 0.24 * Math.sin(timeSec * 8.0);
      focalOrb.scale.setScalar(pulse);
      focalLight.intensity = 3.5 + 1.2 * Math.sin(timeSec * 8.0);
      rays.forEach((r, idx) => {
        const s = 0.85 + 0.25 * Math.sin(timeSec * 7.0 + idx * 0.9);
        r.scale.set(s, 1, s);
      });
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
