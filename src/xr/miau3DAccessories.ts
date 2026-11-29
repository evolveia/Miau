import * as THREE from 'three';

export const SUPPORTED_3D_HAT_IDS = [
  'hat_party',
  'hat_crown',
  'hat_wizard',
  'hat_flower',
  'hat_beret',
  'hat_bunny',
  'hat_pirate',
  'hat_astronaut',
  'hat_jurassic',
  'hat_hogwarts',
  'hat_cyberpunk',
  'hat_city',
  'hat_marvel',
  'hat_dc',
  'hat_halloween',
  'hat_natal',
] as const;

export const SUPPORTED_3D_ACCESSORY_IDS = [
  'acc_bowtie',
  'acc_bell',
  'acc_scarf',
  'acc_glasses',
  'acc_cape',
  'acc_jurassic',
  'acc_hogwarts',
  'acc_cyberpunk',
  'acc_city',
  'acc_marvel',
  'acc_dc',
  'acc_halloween',
  'acc_natal',
] as const;

export interface SharedMiau3DMaterials {
  whiteMat: THREE.MeshStandardMaterial;
  darkMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
}

export function buildMissingMiau3DHatsAndAccessories(
  hatGroups: Record<string, THREE.Group>,
  accGroups: Record<string, THREE.Group>,
  shared: SharedMiau3DMaterials
): void {
  const { whiteMat, darkMat, goldMat } = shared;

  // ==========================
  // MISSING HATS (8)
  // ==========================

  // 1. hat_jurassic: Explorer safari hat with green band and dino emblem
  const jurassicHat = new THREE.Group();
  const safariTan = new THREE.MeshStandardMaterial({
    color: 0xc2955e,
    roughness: 0.65,
  });
  const safariBrimMat = new THREE.MeshStandardMaterial({
    color: 0xa37a4c,
    roughness: 0.7,
  });
  const safariGreen = new THREE.MeshStandardMaterial({
    color: 0x65a30d,
    roughness: 0.45,
  });
  const jBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.132, 0.014, 24),
    safariBrimMat
  );
  const jCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    safariTan
  );
  jCrown.position.y = 0.004;
  const jBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.009, 8, 24),
    safariGreen
  );
  jBand.rotation.x = Math.PI / 2;
  jBand.position.y = 0.015;
  const jBadge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.008, 16),
    goldMat
  );
  jBadge.rotation.x = Math.PI / 2;
  jBadge.position.set(0, 0.036, 0.066);
  jurassicHat.add(jBrim, jCrown, jBand, jBadge);
  jurassicHat.position.set(0, 0.178, 0.02);
  hatGroups['hat_jurassic'] = jurassicHat;

  // 2. hat_hogwarts: Crinkled brown Sorting Hat with crimson band & buckle
  const hogwartsHat = new THREE.Group();
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.72,
  });
  const leatherDarkMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.78,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.5,
  });
  const hBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.125, 0.012, 24),
    leatherDarkMat
  );
  const hConeLower = new THREE.Mesh(
    new THREE.ConeGeometry(0.075, 0.12, 16),
    leatherMat
  );
  hConeLower.position.y = 0.06;
  const hConeTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.04, 0.08, 14),
    leatherMat
  );
  hConeTip.position.set(0.026, 0.135, -0.008);
  hConeTip.rotation.z = -0.52;
  const hBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.009, 8, 24),
    crimsonMat
  );
  hBand.rotation.x = Math.PI / 2;
  hBand.position.y = 0.016;
  const hBuckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.018, 0.012),
    goldMat
  );
  hBuckle.position.set(0, 0.018, 0.07);
  hogwartsHat.add(hBrim, hConeLower, hConeTip, hBand, hBuckle);
  hogwartsHat.position.set(0, 0.18, 0.02);
  hatGroups['hat_hogwarts'] = hogwartsHat;

  // 3. hat_cyberpunk: Neon cyan/magenta cyber headset & brow visor
  const cyberHat = new THREE.Group();
  const cyberSlate = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.5,
    roughness: 0.3,
  });
  const neonCyan = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 0.8,
    roughness: 0.2,
  });
  const neonPink = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xec4899,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  const cArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.118, 0.012, 10, 28, Math.PI),
    cyberSlate
  );
  const cGlowStrip = new THREE.Mesh(
    new THREE.TorusGeometry(0.121, 0.0045, 8, 28, Math.PI * 0.85),
    neonCyan
  );
  cGlowStrip.rotation.z = Math.PI * 0.075;
  const cCrest = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.032, 0.04),
    cyberSlate
  );
  cCrest.position.set(0, 0.115, 0.03);
  const cCrestBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.088, 0.008, 0.012),
    neonPink
  );
  cCrestBar.position.set(0, 0.115, 0.052);
  const cPodL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.018, 16),
    neonCyan
  );
  cPodL.rotation.z = Math.PI / 2;
  cPodL.position.set(-0.122, 0.006, 0);
  const cPodR = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.018, 16),
    neonPink
  );
  cPodR.rotation.z = Math.PI / 2;
  cPodR.position.set(0.122, 0.006, 0);
  cyberHat.add(cArch, cGlowStrip, cCrest, cCrestBar, cPodL, cPodR);
  cyberHat.position.set(0, 0.085, 0.02);
  hatGroups['hat_cyberpunk'] = cyberHat;

  // 4. hat_city: Street blue baseball cap with yellow emblem & front visor
  const cityCap = new THREE.Group();
  const capBlue = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.45,
  });
  const capBrimBlue = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.45,
  });
  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    capBlue
  );
  const capBill = new THREE.Mesh(
    new THREE.BoxGeometry(0.115, 0.012, 0.092),
    capBrimBlue
  );
  capBill.position.set(0, 0.004, 0.082);
  capBill.rotation.x = 0.08;
  const capButton = new THREE.Mesh(
    new THREE.SphereGeometry(0.012, 10, 10),
    goldMat
  );
  capButton.position.set(0, 0.088, 0);
  const capPatch = new THREE.Mesh(
    new THREE.BoxGeometry(0.044, 0.024, 0.01),
    goldMat
  );
  capPatch.position.set(0, 0.036, 0.078);
  cityCap.add(capDome, capBill, capButton, capPatch);
  cityCap.position.set(0, 0.165, 0.02);
  hatGroups['hat_city'] = cityCap;

  // 5. hat_marvel: Crimson & gold star hero helmet
  const marvelHelm = new THREE.Group();
  const heroRed = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.45,
    roughness: 0.25,
  });
  const mDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    heroRed
  );
  const mFaceplate = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.056, 0.024),
    goldMat
  );
  mFaceplate.position.set(0, 0.034, 0.076);
  const mStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.016, 0),
    whiteMat
  );
  mStar.scale.set(1, 1, 0.45);
  mStar.position.set(0, 0.038, 0.09);
  marvelHelm.add(mDome, mFaceplate, mStar);
  marvelHelm.position.set(0, 0.168, 0.02);
  hatGroups['hat_marvel'] = marvelHelm;

  // 6. hat_dc: Night bat cowl with pointed bat ears & gold crest
  const dcCowl = new THREE.Group();
  const batSlate = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.35,
    roughness: 0.38,
  });
  const dDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    batSlate
  );
  const dEarGeo = new THREE.ConeGeometry(0.022, 0.088, 8);
  const dEarL = new THREE.Mesh(dEarGeo, batSlate);
  dEarL.position.set(-0.074, 0.072, 0.01);
  dEarL.rotation.z = 0.22;
  const dEarR = new THREE.Mesh(dEarGeo, batSlate);
  dEarR.position.set(0.074, 0.072, 0.01);
  dEarR.rotation.z = -0.22;
  const dCrest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.008, 16),
    goldMat
  );
  dCrest.rotation.x = Math.PI / 2;
  dCrest.scale.set(1.25, 0.78, 1);
  dCrest.position.set(0, 0.036, 0.084);
  const dBatIcon = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.008, 0.006),
    darkMat
  );
  dBatIcon.position.set(0, 0.036, 0.089);
  dcCowl.add(dDome, dEarL, dEarR, dCrest, dBatIcon);
  dcCowl.position.set(0, 0.166, 0.02);
  hatGroups['hat_dc'] = dcCowl;

  // 7. hat_halloween: Glowing jack-o'-lantern pumpkin hat
  const halloweenHat = new THREE.Group();
  const pumpkinMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.55,
  });
  const stemGreen = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.65,
  });
  const glowYellow = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const pBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.076, 20, 16),
    pumpkinMat
  );
  pBody.scale.set(1.18, 0.72, 1.1);
  const pStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.011, 0.015, 0.038, 10),
    stemGreen
  );
  pStem.position.set(0.005, 0.064, 0);
  pStem.rotation.z = -0.2;
  const pEyeGeo = new THREE.ConeGeometry(0.012, 0.018, 3);
  const pEyeL = new THREE.Mesh(pEyeGeo, glowYellow);
  pEyeL.position.set(-0.026, 0.014, 0.078);
  const pEyeR = new THREE.Mesh(pEyeGeo, glowYellow);
  pEyeR.position.set(0.026, 0.014, 0.078);
  const pSmile = new THREE.Mesh(
    new THREE.BoxGeometry(0.044, 0.01, 0.01),
    glowYellow
  );
  pSmile.position.set(0, -0.014, 0.078);
  halloweenHat.add(pBody, pStem, pEyeL, pEyeR, pSmile);
  halloweenHat.position.set(0, 0.2, 0.02);
  hatGroups['hat_halloween'] = halloweenHat;

  // 8. hat_natal: Santa hat with fluffy white trim & pompom
  const natalHat = new THREE.Group();
  const santaRed = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.55,
  });
  const nTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.074, 0.019, 12, 24),
    whiteMat
  );
  nTrim.rotation.x = Math.PI / 2;
  const nCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.068, 0.145, 20),
    santaRed
  );
  nCone.position.set(0.018, 0.065, -0.005);
  nCone.rotation.z = -0.32;
  const nPom = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), whiteMat);
  nPom.position.set(0.046, 0.132, -0.01);
  natalHat.add(nTrim, nCone, nPom);
  natalHat.position.set(0, 0.184, 0.02);
  hatGroups['hat_natal'] = natalHat;

  // ==========================
  // MISSING ACCESSORIES (8)
  // ==========================

  // 1. acc_jurassic: Brown leather collar with twin dinosaur fangs & green gem
  const jurassicAcc = new THREE.Group();
  const jCord = new THREE.Mesh(
    new THREE.TorusGeometry(0.152, 0.013, 10, 28),
    leatherDarkMat
  );
  jCord.rotation.x = Math.PI / 2;
  jCord.position.set(0, -0.076, 0.02);
  const fangMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.35,
  });
  const fangGeo = new THREE.ConeGeometry(0.012, 0.036, 10);
  const fangL = new THREE.Mesh(fangGeo, fangMat);
  fangL.rotation.x = Math.PI;
  fangL.rotation.z = 0.18;
  fangL.position.set(-0.018, -0.105, 0.165);
  const fangR = new THREE.Mesh(fangGeo, fangMat);
  fangR.rotation.x = Math.PI;
  fangR.rotation.z = -0.18;
  fangR.position.set(0.018, -0.105, 0.165);
  const jGem = new THREE.Mesh(
    new THREE.SphereGeometry(0.011, 10, 10),
    safariGreen
  );
  jGem.position.set(0, -0.088, 0.171);
  jurassicAcc.add(jCord, fangL, fangR, jGem);
  accGroups['acc_jurassic'] = jurassicAcc;

  // 2. acc_hogwarts: Round wire glasses + red/gold Gryffindor scarf
  const hogwartsAcc = new THREE.Group();
  const wireRimL = new THREE.Mesh(
    new THREE.TorusGeometry(0.031, 0.0045, 8, 20),
    darkMat
  );
  wireRimL.position.set(-0.06, 0.032, 0.172);
  const wireRimR = new THREE.Mesh(
    new THREE.TorusGeometry(0.031, 0.0045, 8, 20),
    darkMat
  );
  wireRimR.position.set(0.06, 0.032, 0.172);
  const wireBridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.003, 0.003, 0.056, 8),
    darkMat
  );
  wireBridge.rotation.z = Math.PI / 2;
  wireBridge.position.set(0, 0.034, 0.173);
  const hScarfCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.152, 0.022, 10, 28),
    crimsonMat
  );
  hScarfCollar.rotation.x = Math.PI / 2;
  hScarfCollar.position.set(0, -0.075, 0.02);
  const hScarfTail = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.095, 0.018),
    crimsonMat
  );
  hScarfTail.position.set(0.048, -0.122, 0.146);
  hScarfTail.rotation.z = -0.16;
  const hStripe1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, 0.014, 0.021),
    goldMat
  );
  hStripe1.position.set(0.048, -0.105, 0.146);
  hStripe1.rotation.z = -0.16;
  const hStripe2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, 0.014, 0.021),
    goldMat
  );
  hStripe2.position.set(0.052, -0.14, 0.146);
  hStripe2.rotation.z = -0.16;
  hogwartsAcc.add(
    wireRimL,
    wireRimR,
    wireBridge,
    hScarfCollar,
    hScarfTail,
    hStripe1,
    hStripe2
  );
  accGroups['acc_hogwarts'] = hogwartsAcc;

  // 3. acc_cyberpunk: Glowing holographic cyan/pink AR visor
  const cyberAcc = new THREE.Group();
  const holoMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.72,
    roughness: 0.1,
    metalness: 0.25,
  });
  const visorPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.19, 0.052, 0.014),
    holoMat
  );
  visorPlate.position.set(0, 0.032, 0.175);
  const visorFrameTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.194, 0.008, 0.018),
    cyberSlate
  );
  visorFrameTop.position.set(0, 0.058, 0.175);
  const visorHudLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.007, 0.018),
    neonPink
  );
  visorHudLine.position.set(-0.046, 0.034, 0.176);
  cyberAcc.add(visorPlate, visorFrameTop, visorHudLine);
  accGroups['acc_cyberpunk'] = cyberAcc;

  // 4. acc_city: Indigo & neon-cyan DJ headphones around neck
  const cityAcc = new THREE.Group();
  const djIndigo = new THREE.MeshStandardMaterial({
    color: 0x4f46e5,
    roughness: 0.35,
  });
  const djBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.156, 0.014, 10, 28, Math.PI * 1.25),
    djIndigo
  );
  djBand.rotation.x = Math.PI / 2;
  djBand.rotation.z = -Math.PI * 0.125;
  djBand.position.set(0, -0.072, 0.02);
  const cupGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.024, 18);
  const cupL = new THREE.Mesh(cupGeo, neonCyan);
  cupL.rotation.z = Math.PI / 2;
  cupL.position.set(-0.148, -0.068, 0.088);
  const cupR = new THREE.Mesh(cupGeo, neonCyan);
  cupR.rotation.z = Math.PI / 2;
  cupR.position.set(0.148, -0.068, 0.088);
  cityAcc.add(djBand, cupL, cupR);
  accGroups['acc_city'] = cityAcc;

  // 5. acc_marvel: Crimson hero cape + glowing sky-blue chest arc reactor
  const marvelAcc = new THREE.Group();
  const mCape = new THREE.Mesh(
    new THREE.ConeGeometry(0.225, 0.25, 16, 1, true, 0.3, Math.PI * 1.4),
    crimsonMat
  );
  mCape.material.side = THREE.DoubleSide;
  mCape.position.set(0, -0.08, -0.05);
  mCape.rotation.y = Math.PI;
  const mClasp = new THREE.Mesh(
    new THREE.TorusGeometry(0.148, 0.011, 8, 24),
    goldMat
  );
  mClasp.rotation.x = Math.PI / 2;
  mClasp.position.set(0, -0.064, 0.02);
  const reactorOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.012, 18),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    })
  );
  reactorOuter.rotation.x = Math.PI / 2;
  reactorOuter.position.set(0, -0.09, 0.165);
  const reactorCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.015, 14),
    whiteMat
  );
  reactorCore.rotation.x = Math.PI / 2;
  reactorCore.position.set(0, -0.09, 0.166);
  marvelAcc.add(mCape, mClasp, reactorOuter, reactorCore);
  accGroups['acc_marvel'] = marvelAcc;

  // 6. acc_dc: Dark midnight cape + golden bat utility collar & emblem
  const dcAcc = new THREE.Group();
  const dcDarkCloth = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const dCape = new THREE.Mesh(
    new THREE.ConeGeometry(0.225, 0.25, 16, 1, true, 0.3, Math.PI * 1.4),
    dcDarkCloth
  );
  dCape.position.set(0, -0.08, -0.05);
  dCape.rotation.y = Math.PI;
  const dCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.15, 0.013, 8, 26),
    goldMat
  );
  dCollar.rotation.x = Math.PI / 2;
  dCollar.position.set(0, -0.072, 0.02);
  const dMedal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.01, 16),
    goldMat
  );
  dMedal.rotation.x = Math.PI / 2;
  dMedal.scale.set(1.25, 0.75, 1);
  dMedal.position.set(0, -0.09, 0.165);
  const dBat = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.01, 0.008),
    darkMat
  );
  dBat.position.set(0, -0.09, 0.171);
  dcAcc.add(dCape, dCollar, dMedal, dBat);
  accGroups['acc_dc'] = dcAcc;

  // 7. acc_halloween: Royal purple vampire cape + bat-wing bow tie & ruby gem
  const halloweenAcc = new THREE.Group();
  const vampPurple = new THREE.MeshStandardMaterial({
    color: 0x4c1d95,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  const vampCollarViolet = new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    roughness: 0.5,
  });
  const hCape = new THREE.Mesh(
    new THREE.ConeGeometry(0.225, 0.245, 16, 1, true, 0.3, Math.PI * 1.4),
    vampPurple
  );
  hCape.position.set(0, -0.08, -0.05);
  hCape.rotation.y = Math.PI;
  const hCollarFlap = new THREE.Mesh(
    new THREE.TorusGeometry(0.154, 0.015, 8, 24),
    vampCollarViolet
  );
  hCollarFlap.rotation.x = Math.PI / 2;
  hCollarFlap.position.set(0, -0.068, 0.02);
  const batTieGeo = new THREE.ConeGeometry(0.024, 0.044, 4);
  const batTieL = new THREE.Mesh(batTieGeo, darkMat);
  batTieL.rotation.z = -Math.PI / 2;
  batTieL.position.set(-0.026, -0.088, 0.16);
  const batTieR = new THREE.Mesh(batTieGeo, darkMat);
  batTieR.rotation.z = Math.PI / 2;
  batTieR.position.set(0.026, -0.088, 0.16);
  const ruby = new THREE.Mesh(
    new THREE.SphereGeometry(0.013, 12, 12),
    crimsonMat
  );
  ruby.position.set(0, -0.088, 0.166);
  halloweenAcc.add(hCape, hCollarFlap, batTieL, batTieR, ruby);
  accGroups['acc_halloween'] = halloweenAcc;

  // 8. acc_natal: Evergreen festive collar + red bow + golden sleigh bell
  const natalAcc = new THREE.Group();
  const pineGreen = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.5,
  });
  const nStrap = new THREE.Mesh(
    new THREE.TorusGeometry(0.152, 0.015, 10, 28),
    pineGreen
  );
  nStrap.rotation.x = Math.PI / 2;
  nStrap.position.set(0, -0.078, 0.02);
  const nBowL = new THREE.Mesh(
    new THREE.ConeGeometry(0.022, 0.04, 10),
    santaRed
  );
  nBowL.rotation.z = -Math.PI / 2;
  nBowL.position.set(-0.024, -0.084, 0.162);
  const nBowR = new THREE.Mesh(
    new THREE.ConeGeometry(0.022, 0.04, 10),
    santaRed
  );
  nBowR.rotation.z = Math.PI / 2;
  nBowR.position.set(0.024, -0.084, 0.162);
  const nBell = new THREE.Mesh(
    new THREE.SphereGeometry(0.021, 14, 14),
    goldMat
  );
  nBell.position.set(0, -0.104, 0.166);
  natalAcc.add(nStrap, nBowL, nBowR, nBell);
  accGroups['acc_natal'] = natalAcc;
}
