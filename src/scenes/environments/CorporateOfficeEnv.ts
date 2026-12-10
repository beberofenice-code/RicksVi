// Detailed 3D PBR Corporate Skyscraper Interior for RicksVi Episode 3 ("Cat Becomes CEO").
// Supports two architectural modes:
//   - "interview": Sunlit walnut-and-glass HR interview room with panoramic city skyline,
//     animated sliding/shattering 3D coffee mug, leather chairs, laptop, and potted plant.
//   - "boardroom": 40th-floor dark-marble executive penthouse boardroom with mahogany table,
//     dynamic HDR stock-chart display, brass "MARLOWE - CEO" desk nameplate, knockable laptop,
//     falling gold celebration confetti, and animated HDR red laser dot!
// STRICT GUARDRAIL: ZERO black cartoon outlines on any 3D surface!
import * as THREE from "three";
import { createGlassFacadeMaps, createMarbleMaps, createWoodMaps } from "../pbrTextures";

export type OfficeScreenMode = "budget" | "approved" | "skyrocket";

export interface CorporateOfficeState {
  mode: "interview" | "boardroom";
  /** 0 = sitting on desk, 0..1 = sliding off desk edge, >=1 = shattered on floor */
  mugFallProgress?: number;
  /** True once Marlowe swats the boardroom laptop sideways */
  laptopKnocked?: boolean;
  /** Wall presentation screen state in boardroom */
  screenMode?: OfficeScreenMode;
  /** Show falling golden celebration confetti */
  confettiActive?: boolean;
  /** Show brass CEO nameplate & golden desk trophy */
  showCeoDesk?: boolean;
  /** Show animated glowing HDR red laser dot darting across the room */
  laserActive?: boolean;
}

export interface CorporateOfficeController {
  group: THREE.Group;
  keyLightPos: THREE.Vector3;
  update: (timeSec: number, state: CorporateOfficeState) => void;
  dispose: () => void;
}

function makeScreenTexture(mode: OfficeScreenMode): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d")!;

  // Dark corporate dashboard background
  const bg = g.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, "#0b1424");
  bg.addColorStop(1, "#13223b");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1024, 512);

  // Subtle dashboard grid
  g.strokeStyle = "rgba(110, 160, 220, 0.16)";
  g.lineWidth = 2;
  for (let x = 64; x < 1024; x += 96) {
    g.beginPath();
    g.moveTo(x, 48);
    g.lineTo(x, 464);
    g.stroke();
  }
  for (let y = 64; y < 512; y += 72) {
    g.beginPath();
    g.moveTo(48, y);
    g.lineTo(976, y);
    g.stroke();
  }

  g.font = "900 42px sans-serif";
  g.textAlign = "left";
  g.fillStyle = "#b8d0ee";
  g.fillText("APEX CORP  //  Q4 BOARDROOM", 56, 78);

  if (mode === "budget") {
    g.fillStyle = "#ff5a5a";
    g.font = "900 54px sans-serif";
    g.fillText("Q4 BUDGET: -12%", 56, 152);
    g.strokeStyle = "#ff4d4d";
    g.lineWidth = 12;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(72, 230);
    g.lineTo(260, 255);
    g.lineTo(440, 290);
    g.lineTo(640, 340);
    g.lineTo(900, 415);
    g.stroke();
  } else if (mode === "approved") {
    g.fillStyle = "#163d28";
    g.fillRect(110, 145, 804, 240);
    g.strokeStyle = "#4cff88";
    g.lineWidth = 10;
    g.strokeRect(110, 145, 804, 240);
    g.fillStyle = "#5cff96";
    g.font = "900 78px sans-serif";
    g.textAlign = "center";
    g.fillText("MERGER APPROVED!", 512, 265);
    g.fillStyle = "#e8fff0";
    g.font = "700 34px sans-serif";
    g.fillText("KEYBOARD INPUT CONFIRMED", 512, 336);
  } else {
    g.fillStyle = "#4cff88";
    g.font = "900 74px sans-serif";
    g.fillText("STOCK +400% !", 56, 166);
    // Glowing rising stock bars & line
    const bars = [80, 110, 145, 200, 275, 360];
    bars.forEach((bh, i) => {
      g.fillStyle = i >= 4 ? "#4cff88" : "#2db865";
      g.fillRect(110 + i * 135, 455 - bh, 76, bh);
    });
    g.strokeStyle = "#ffd84d";
    g.lineWidth = 14;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(96, 410);
    g.lineTo(250, 380);
    g.lineTo(420, 340);
    g.lineTo(590, 245);
    g.lineTo(890, 92);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeNameplateTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 140;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 512, 140);
  grad.addColorStop(0, "#d4a644");
  grad.addColorStop(0.5, "#ffe082");
  grad.addColorStop(1, "#b8872a");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 140);
  g.strokeStyle = "#5c3f10";
  g.lineWidth = 8;
  g.strokeRect(8, 8, 496, 124);
  g.fillStyle = "#1b1408";
  g.font = "900 50px sans-serif";
  g.textAlign = "center";
  g.fillText("MARLOWE", 256, 68);
  g.font = "800 32px sans-serif";
  g.fillText("CHIEF EXECUTIVE OFFICER", 256, 112);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function buildExecutiveChair(track: <T extends { dispose: () => void }>(o: T) => T, leatherColor: string, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const leatherMat = track(
    new THREE.MeshPhysicalMaterial({
      color: leatherColor,
      roughness: 0.38,
      metalness: 0.05,
      clearcoat: 0.25,
    })
  );
  const chromeMat = track(new THREE.MeshStandardMaterial({ color: "#cfd6df", metalness: 0.88, roughness: 0.18 }));

  const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.1, 0.64)), leatherMat);
  seat.position.y = 0.48;
  seat.castShadow = true;
  seat.receiveShadow = true;
  const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 0.86, 0.1)), leatherMat);
  back.position.set(0, 0.94, -0.28);
  back.castShadow = true;
  const headrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.24, 0.11)), leatherMat);
  headrest.position.set(0, 1.44, -0.28);
  headrest.castShadow = true;

  const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.045, 0.42, 12)), chromeMat);
  stem.position.y = 0.24;
  const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.36, 0.05, 16)), chromeMat);
  base.position.y = 0.03;

  g.add(seat, back, headrest, stem, base);
  g.scale.setScalar(scale);
  return g;
}

export function buildCorporateOfficeEnvironment(): CorporateOfficeController {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  // --- Procedural PBR Maps ---
  const warmWood = createWoodMaps(5, 5, false);
  const darkWood = createWoodMaps(3, 2, true);
  const marble = createMarbleMaps(6, 6);
  const skylineGlass = createGlassFacadeMaps(3, 6);
  for (const m of [warmWood, darkWood, marble, skylineGlass]) {
    track(m.map);
    track(m.roughnessMap);
    track(m.normalMap);
  }

  // --- Lighting ---
  const hemi = new THREE.HemisphereLight("#c4dcff", "#382c24", 0.9);
  group.add(hemi);

  const keyLight = new THREE.DirectionalLight("#fff1d6", 2.65);
  keyLight.position.set(5.5, 8.0, 4.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 28;
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -8;
  keyLight.shadow.bias = -0.0004;
  group.add(keyLight);

  const fillLight = new THREE.DirectionalLight("#98c0ff", 0.72);
  fillLight.position.set(-6, 5, 3);
  group.add(fillLight);

  const warmAccent = new THREE.PointLight("#ffcf7a", 2.2, 12, 1.5);
  warmAccent.position.set(0, 3.6, 0.4);
  group.add(warmAccent);

  // --- Floors (switchable between sunlit walnut interview & dark marble boardroom) ---
  const interviewFloor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(18, 18)),
    track(
      new THREE.MeshStandardMaterial({
        map: warmWood.map,
        roughnessMap: warmWood.roughnessMap,
        normalMap: warmWood.normalMap,
        roughness: 0.48,
      })
    )
  );
  interviewFloor.rotation.x = -Math.PI / 2;
  interviewFloor.receiveShadow = true;
  group.add(interviewFloor);

  const boardroomFloor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(18, 18)),
    track(
      new THREE.MeshStandardMaterial({
        map: marble.map,
        roughnessMap: marble.roughnessMap,
        normalMap: marble.normalMap,
        roughness: 0.22,
        metalness: 0.12,
      })
    )
  );
  boardroomFloor.rotation.x = -Math.PI / 2;
  boardroomFloor.position.y = 0.002;
  boardroomFloor.receiveShadow = true;
  group.add(boardroomFloor);

  // --- Ceiling & Recessed Linear Architectural Lights (HDR emissive for subtle bloom!) ---
  const ceiling = new THREE.Mesh(
    track(new THREE.PlaneGeometry(18, 18)),
    track(new THREE.MeshStandardMaterial({ color: "#e8ecf2", roughness: 0.85 }))
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.6;
  group.add(ceiling);

  const lightStripMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.4, 1.25) }));
  for (const lz of [-2.4, 0.6, 3.2]) {
    const strip = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.06, 0.18)), lightStripMat);
    strip.position.set(0, 4.54, lz);
    group.add(strip);
  }

  // --- Panoramic Floor-to-Ceiling Skyline Window Wall + Blurred Distant 3D Skyscrapers ---
  const mullionMat = track(new THREE.MeshStandardMaterial({ color: "#232933", metalness: 0.78, roughness: 0.28 }));
  for (const mx of [-5.2, -2.6, 0, 2.6, 5.2]) {
    const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 4.7, 0.14)), mullionMat);
    post.position.set(mx, 2.35, -4.4);
    group.add(post);
  }
  const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(14, 0.18, 0.18)), mullionMat);
  topRail.position.set(0, 4.52, -4.4);
  const botRail = new THREE.Mesh(track(new THREE.BoxGeometry(14, 0.22, 0.18)), mullionMat);
  botRail.position.set(0, 0.11, -4.4);
  group.add(topRail, botRail);

  // Side accent walls
  const leftWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.25, 4.7, 14)),
    track(new THREE.MeshStandardMaterial({ color: "#cfd6df", roughness: 0.78 }))
  );
  leftWall.position.set(-5.6, 2.35, 1.0);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  // Distant 3D City Skyscrapers outside window (creamy Bokeh background!)
  const towerMat = track(
    new THREE.MeshPhysicalMaterial({
      map: skylineGlass.map,
      roughnessMap: skylineGlass.roughnessMap,
      normalMap: skylineGlass.normalMap,
      color: "#7aa0c8",
      metalness: 0.65,
      roughness: 0.18,
      clearcoat: 0.85,
    })
  );
  const glowWinMat = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.55, 1.32, 0.85) }));
  const towerSpecs: [number, number, number, number, number][] = [
    [-8.5, 6.0, -13.5, 2.8, 16],
    [-4.2, 7.5, -16.0, 3.2, 20],
    [0.8, 8.5, -18.5, 3.6, 22],
    [5.6, 6.5, -14.5, 3.0, 17],
    [9.2, 5.5, -13.0, 2.6, 15],
  ];
  for (const [tx, ty, tz, tw, th] of towerSpecs) {
    const bldg = new THREE.Mesh(track(new THREE.BoxGeometry(tw, th, tw * 0.8)), towerMat);
    bldg.position.set(tx, ty - 2, tz);
    group.add(bldg);
    // Scattered glowing office windows for rich bokeh discs
    for (let wy = 1; wy < 6; wy++) {
      const strip = new THREE.Mesh(track(new THREE.PlaneGeometry(tw * 0.65, 0.22)), glowWinMat);
      strip.position.set(tx, wy * 1.45 - 0.8, tz + tw * 0.41);
      group.add(strip);
    }
  }

  // --- Potted Fiddle-Leaf Plant (depth & warmth) ---
  const pot = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.28, 0.22, 0.44, 16)),
    track(new THREE.MeshStandardMaterial({ color: "#d8d0c4", roughness: 0.65 }))
  );
  pot.position.set(-3.1, 0.22, -2.8);
  pot.castShadow = true;
  const stem = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.035, 0.045, 0.9, 10)),
    track(new THREE.MeshStandardMaterial({ color: "#5c422a", roughness: 0.85 }))
  );
  stem.position.set(-3.1, 0.72, -2.8);
  const foliageMat = track(new THREE.MeshStandardMaterial({ color: "#2d6b3c", roughness: 0.52 }));
  const foliage = new THREE.Group();
  foliage.position.set(-3.1, 1.35, -2.8);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 12, 10)), foliageMat);
    leaf.scale.set(1.2, 0.48, 0.9);
    leaf.position.set(Math.cos(a) * 0.22, (i % 2) * 0.24, Math.sin(a) * 0.22);
    leaf.castShadow = true;
    foliage.add(leaf);
  }
  group.add(pot, stem, foliage);

  // --- Conference / Executive Desk (Polished PBR Walnut / Mahogany) ---
  const deskGroup = new THREE.Group();
  const deskTopMat = track(
    new THREE.MeshPhysicalMaterial({
      map: darkWood.map,
      roughnessMap: darkWood.roughnessMap,
      normalMap: darkWood.normalMap,
      roughness: 0.24,
      clearcoat: 0.72,
      clearcoatRoughness: 0.16,
    })
  );
  const deskTop = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.1, 1.38)), deskTopMat);
  deskTop.position.set(0, 0.66, 0.25);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;

  const legMat = track(new THREE.MeshStandardMaterial({ color: "#242830", metalness: 0.72, roughness: 0.32 }));
  for (const lx of [-1.45, 1.45]) {
    const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.62, 1.1)), legMat);
    leg.position.set(lx, 0.31, 0.25);
    leg.castShadow = true;
    deskGroup.add(leg);
  }
  deskGroup.add(deskTop);
  group.add(deskGroup);

  // --- Leather Executive Chairs ---
  const ceoChair = buildExecutiveChair(track, "#5c3824", 1.08);
  ceoChair.position.set(0, 0, -0.82);
  group.add(ceoChair);

  const guestChair = buildExecutiveChair(track, "#3a4d68", 0.95);
  guestChair.position.set(-1.15, 0, 1.38);
  guestChair.rotation.y = Math.PI;
  group.add(guestChair);

  // --- 3D Laptop on Desk (placed cleanly to the right so it never blocks Marlowe's face!) ---
  const laptopGroup = new THREE.Group();
  laptopGroup.position.set(0.92, 0.72, 0.34);
  const aluMat = track(new THREE.MeshStandardMaterial({ color: "#c4ccd6", metalness: 0.82, roughness: 0.22 }));
  const lapBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.028, 0.36)), aluMat);
  lapBase.castShadow = true;
  const lapLid = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.34, 0.022)), aluMat);
  lapLid.position.set(0, 0.17, -0.18);
  lapLid.rotation.x = -0.18;
  lapLid.castShadow = true;
  const lapGlow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.49, 0.29)),
    track(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 0.95, 1.35) }))
  );
  lapGlow.position.set(0, 0.17, -0.165);
  lapGlow.rotation.x = -0.18;
  laptopGroup.add(lapBase, lapLid, lapGlow);
  group.add(laptopGroup);

  // --- 3D Animated Coffee Mug + Shattered Shards (for HR interview power move!) ---
  const mugGroup = new THREE.Group();
  const mugMat = track(new THREE.MeshPhysicalMaterial({ color: "#f8f9fc", roughness: 0.18, clearcoat: 0.9 }));
  const mugBody = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.068, 0.16, 18)), mugMat);
  mugBody.position.y = 0.08;
  mugBody.castShadow = true;
  const mugCoffee = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.066, 0.066, 0.02, 16)),
    track(new THREE.MeshStandardMaterial({ color: "#3d2212", roughness: 0.2 }))
  );
  mugCoffee.position.y = 0.145;
  mugGroup.add(mugBody, mugCoffee);
  mugGroup.position.set(-0.62, 0.715, 0.62);
  group.add(mugGroup);

  // Shattered mug puddle & ceramic shards on floor
  const shatterGroup = new THREE.Group();
  shatterGroup.position.set(-0.62, 0.01, 1.18);
  const puddle = new THREE.Mesh(
    track(new THREE.CircleGeometry(0.36, 20)),
    track(new THREE.MeshPhysicalMaterial({ color: "#361c0e", roughness: 0.08, clearcoat: 1.0 }))
  );
  puddle.rotation.x = -Math.PI / 2;
  shatterGroup.add(puddle);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const shard = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.025, 0.07)), mugMat);
    shard.position.set(Math.cos(a) * (0.14 + (i % 3) * 0.08), 0.015, Math.sin(a) * (0.14 + (i % 2) * 0.09));
    shard.rotation.y = a * 1.7;
    shatterGroup.add(shard);
  }
  shatterGroup.visible = false;
  group.add(shatterGroup);

  // --- Boardroom Presentation Wall Screen (Dynamic Stock Chart!) ---
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0, 2.38, -3.95);
  const screenBezel = new THREE.Mesh(
    track(new THREE.BoxGeometry(4.4, 2.28, 0.12)),
    track(new THREE.MeshStandardMaterial({ color: "#141820", metalness: 0.6, roughness: 0.32 }))
  );
  screenBezel.castShadow = true;
  const screenTextures: Record<OfficeScreenMode, THREE.CanvasTexture> = {
    budget: track(makeScreenTexture("budget")),
    approved: track(makeScreenTexture("approved")),
    skyrocket: track(makeScreenTexture("skyrocket")),
  };
  const screenMat = track(
    new THREE.MeshBasicMaterial({
      map: screenTextures.budget,
      color: new THREE.Color(1.22, 1.22, 1.22),
    })
  );
  const screenPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(4.2, 2.08)), screenMat);
  screenPlane.position.z = 0.07;
  screenGroup.add(screenBezel, screenPlane);
  group.add(screenGroup);

  // --- Brass "MARLOWE — CEO" Desk Nameplate ---
  const ceoDeskGroup = new THREE.Group();
  const nameplateTex = track(makeNameplateTexture());
  const plateBlock = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.76, 0.19, 0.14)),
    track(new THREE.MeshStandardMaterial({ color: "#3d2412", roughness: 0.42 }))
  );
  plateBlock.position.set(-0.48, 0.805, 0.72);
  plateBlock.castShadow = true;
  const plateFront = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.72, 0.16)),
    track(new THREE.MeshStandardMaterial({ map: nameplateTex, metalness: 0.65, roughness: 0.24 }))
  );
  plateFront.position.set(-0.48, 0.81, 0.795);
  ceoDeskGroup.add(plateBlock, plateFront);
  ceoDeskGroup.visible = false;
  group.add(ceoDeskGroup);

  // --- Falling Gold Celebration Confetti ---
  const confettiGroup = new THREE.Group();
  const confettiMatGold = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(1.85, 1.48, 0.35), side: THREE.DoubleSide }));
  const confettiMatGreen = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.65, 0.65), side: THREE.DoubleSide }));
  const confettiPieces: { mesh: THREE.Mesh; x0: number; y0: number; z0: number; sp: number; ph: number }[] = [];
  for (let i = 0; i < 42; i++) {
    const m = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.11, 0.065)),
      i % 3 === 0 ? confettiMatGreen : confettiMatGold
    );
    const x0 = ((i * 73) % 100) / 100 * 5.2 - 2.6;
    const y0 = 0.8 + ((i * 37) % 100) / 100 * 3.4;
    const z0 = ((i * 53) % 100) / 100 * 3.2 - 1.4;
    confettiGroup.add(m);
    confettiPieces.push({ mesh: m, x0, y0, z0, sp: 0.75 + (i % 5) * 0.22, ph: i * 0.7 });
  }
  confettiGroup.visible = false;
  group.add(confettiGroup);

  // --- Glowing HDR Red Laser Dot (Finale Gag!) ---
  const laserDot = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.028, 16, 16)),
    track(new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 0.05, 0.04) }))
  );
  const laserLight = new THREE.PointLight("#ff1414", 2.2, 2.2, 2);
  laserDot.add(laserLight);
  laserDot.visible = false;
  group.add(laserDot);

  return {
    group,
    keyLightPos: keyLight.position.clone(),
    update(timeSec, state) {
      const isBoard = state.mode === "boardroom";
      interviewFloor.visible = !isBoard;
      boardroomFloor.visible = isBoard;
      screenGroup.visible = isBoard;
      ceoDeskGroup.visible = Boolean(state.showCeoDesk);

      // Lighting mood shift
      keyLight.intensity = isBoard ? 2.45 : 2.75;
      keyLight.color.set(isBoard ? "#ffe3b0" : "#fff5e2");
      warmAccent.intensity = isBoard ? 2.9 : 1.7;

      // Boardroom stock screen
      if (isBoard && state.screenMode) {
        const targetTex = screenTextures[state.screenMode];
        if (screenMat.map !== targetTex) {
          screenMat.map = targetTex;
          screenMat.needsUpdate = true;
        }
      }

      // Coffee mug slide & shatter animation
      const mp = state.mugFallProgress ?? 0;
      if (isBoard) {
        mugGroup.visible = false;
        shatterGroup.visible = false;
      } else if (mp < 1.0) {
        mugGroup.visible = true;
        shatterGroup.visible = false;
        if (mp <= 0.65) {
          const u = mp / 0.65;
          mugGroup.position.set(-0.62, 0.715, 0.62 + u * 0.36);
          mugGroup.rotation.set(0, 0, 0);
        } else {
          const u = (mp - 0.65) / 0.35;
          mugGroup.position.set(-0.62, 0.715 - u * u * 0.7, 0.98 + u * 0.2);
          mugGroup.rotation.set(u * 2.1, 0, u * 0.9);
        }
      } else {
        mugGroup.visible = false;
        shatterGroup.visible = true;
      }

      // Knocked laptop
      if (state.laptopKnocked) {
        laptopGroup.position.set(1.06, 0.74, 0.42);
        laptopGroup.rotation.set(0.24, -0.82, -0.45);
      } else {
        laptopGroup.position.set(0.92, 0.72, 0.34);
        laptopGroup.rotation.set(0, 0, 0);
      }

      // Gold confetti
      confettiGroup.visible = Boolean(state.confettiActive);
      if (confettiGroup.visible) {
        for (const p of confettiPieces) {
          const y = ((p.y0 - timeSec * p.sp) % 3.6 + 3.6) % 3.6 + 0.5;
          p.mesh.position.set(p.x0 + Math.sin(timeSec * 2.8 + p.ph) * 0.22, y, p.z0);
          p.mesh.rotation.set(timeSec * 3.4 + p.ph, timeSec * 2.1, p.ph);
        }
      }

      // Glowing HDR red laser dot darting across the desk & front of Marlowe
      laserDot.visible = Boolean(state.laserActive);
      if (laserDot.visible) {
        laserDot.position.set(
          Math.sin(timeSec * 5.2) * 0.38,
          0.84 + Math.abs(Math.cos(timeSec * 4.2)) * 0.24,
          0.55 + Math.sin(timeSec * 3.1) * 0.14
        );
      }
    },
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
