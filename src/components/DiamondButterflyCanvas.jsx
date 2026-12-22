import React, { useEffect, useRef } from 'react';

/**
 * Computes an organic biological butterfly forewing outline and curved 3D camber mesh.
 * UV maps cleanly across (u: [0..1] from body root to wingtip, v: [0..1] from trailing inner edge to costa).
 */
function createOrganicForewingGeometry(THREE, side = 1, segU = 22, segV = 18) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = trailing inner edge, 1 = leading costa edge
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU; // 0 = thorax root, 1 = wing apex/outer margin

      // Smooth outer envelope: wide graceful scalloped forewing
      const leadY = 0.08 + 0.96 * Math.pow(u, 0.72) + 0.06 * Math.sin(u * Math.PI);
      const trailY = -0.14 - 0.16 * Math.sin(u * Math.PI * 0.85) + 0.34 * Math.pow(u, 1.55);

      // Gentle outer margin scallop waves near outer boundary (u > 0.72)
      const scallop =
        u > 0.7
          ? Math.sin(v * Math.PI * 4) * 0.028 * ((u - 0.7) / 0.3)
          : 0;

      // Taper near root so wing joins anatomically at thorax
      const rootTaper = Math.min(1, u * 4.5 + 0.14);
      const chordSpan = (leadY - trailY) * rootTaper;
      const midY = (leadY + trailY) * 0.5;
      const y = midY + (v - 0.5) * chordSpan;

      // Spanwise outer curve: narrower at trailing tornus, sweeping to rounded apex near v ~ 0.82
      const spanShape =
        0.92 +
        0.34 * Math.sin(v * Math.PI * 0.88) -
        0.16 * Math.pow(1 - v, 2.2) +
        scallop;
      const x = u * spanShape * side;

      // Biological aerofoil camber + gentle cup curvature for natural light catching
      const chordCamber = Math.sin(v * Math.PI) * 0.065 * Math.sin(u * Math.PI);
      const tipCurl = -Math.pow(u, 2.1) * 0.045;
      const z = chordCamber + tipCurl + (1 - u) * 0.014;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      if (side > 0) {
        indices.push(a, b, d, a, d, c);
      } else {
        indices.push(a, d, b, a, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Computes an organic scalloped butterfly hindwing with subtle swallowtail lobe.
 */
function createOrganicHindwingGeometry(THREE, side = 1, segU = 20, segV = 18) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = inner abdominal tail edge, 1 = upper overlapping edge
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU; // 0 = root, 1 = scalloped outer margin

      const upperY = 0.04 - 0.14 * Math.pow(u, 1.1);
      const lowerY = -0.22 - 0.72 * Math.pow(u, 0.85);

      const rootTaper = Math.min(1, u * 4.2 + 0.15);
      const chordSpan = (upperY - lowerY) * rootTaper;
      const midY = (upperY + lowerY) * 0.5;
      const y = midY + (v - 0.5) * chordSpan;

      // Delicate hindwing outer scallop & graceful lower swallowtail curve
      const edgeScallop =
        u > 0.65
          ? Math.sin(v * Math.PI * 5) * 0.032 * ((u - 0.65) / 0.35)
          : 0;
      const tailExtend =
        v > 0.16 && v < 0.34 && u > 0.72
          ? Math.sin(((v - 0.16) / 0.18) * Math.PI) *
            0.13 *
            Math.pow((u - 0.72) / 0.28, 1.4)
          : 0;

      const spanShape =
        0.58 + 0.36 * Math.sin(v * Math.PI * 0.92) + edgeScallop + tailExtend;
      const x = u * spanShape * side;

      const camber =
        Math.sin(v * Math.PI) * 0.05 * Math.sin(u * Math.PI) -
        Math.pow(u, 2.0) * 0.038 -
        0.012;

      positions.push(x, y, camber);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      if (side > 0) {
        indices.push(a, b, d, a, d, c);
      } else {
        indices.push(a, d, b, a, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates high-resolution biological butterfly wing texture with fine venation,
 * velvety Grey Brown (#3A2420 / #442E2A) outer margins, soft Cream (#FEF7EC) pearls,
 * and luminous Blush Pink (#F4CBD7 / #F08CA9) iridised scales.
 */
function createRealisticWingTexture(THREE, isForewing = true) {
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // u maps left->right (0 = body root, 1 = wingtip), v maps bottom->top in Three.js UV
  // (in 2D canvas y=0 is v=1 leading edge, y=H is v=0 trailing edge)
  ctx.clearRect(0, 0, W, H);

  // Base gradient from velvety Grey Brown root -> warm Cream mid-cell -> Blush Pink outer field -> dark margin
  const baseGrad = ctx.createLinearGradient(0, H * 0.5, W, H * 0.42);
  baseGrad.addColorStop(0.0, '#3a221e');
  baseGrad.addColorStop(0.14, '#7d444d');
  baseGrad.addColorStop(0.28, '#f8e4ea');
  baseGrad.addColorStop(0.54, '#f4cbd7');
  baseGrad.addColorStop(0.76, '#ec98b4');
  baseGrad.addColorStop(0.89, '#442e2a');
  baseGrad.addColorStop(1.0, '#231614');

  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Sunlit cream iridescence glow in central wing disc
  const cellGlow = ctx.createRadialGradient(
    W * 0.42,
    H * (isForewing ? 0.44 : 0.52),
    12,
    W * 0.44,
    H * 0.5,
    W * 0.42
  );
  cellGlow.addColorStop(0.0, 'rgba(254, 247, 236, 0.92)');
  cellGlow.addColorStop(0.45, 'rgba(244, 203, 215, 0.48)');
  cellGlow.addColorStop(1.0, 'rgba(240, 140, 172, 0)');
  ctx.fillStyle = cellGlow;
  ctx.fillRect(0, 0, W, H);

  // Dark velvety leading costa edge on forewing
  if (isForewing) {
    const costaGrad = ctx.createLinearGradient(0, 0, 0, H * 0.24);
    costaGrad.addColorStop(0, '#2a1a17');
    costaGrad.addColorStop(0.55, 'rgba(68, 46, 42, 0.72)');
    costaGrad.addColorStop(1, 'rgba(68, 46, 42, 0)');
    ctx.fillStyle = costaGrad;
    ctx.fillRect(0, 0, W, H * 0.24);
  }

  // Fine biological butterfly scale grain (subtle stippling across wing membrane)
  for (let i = 0; i < 4200; i++) {
    const rx = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
    const ry = ((Math.sin(i * 78.233) * 28411.17) % 1 + 1) % 1;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(254, 247, 236, 0.08)' : 'rgba(68, 46, 42, 0.07)';
    ctx.fillRect(rx * W, ry * H, 2, 1.5);
  }

  // Organic radiating butterfly wing veins from root discal cell to outer margin
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const veinCount = isForewing ? 8 : 7;
  for (let i = 0; i < veinCount; i++) {
    const endV = 0.08 + (i / (veinCount - 1)) * 0.84;
    const startY = H * (0.36 + (i / (veinCount - 1)) * 0.28);
    const endY = H * endV;
    const ctrlX = W * 0.48;
    const ctrlY = startY * 0.55 + endY * 0.45 + (endV - 0.5) * 42;

    // Outer subtle dark vein stroke tapering toward edge
    ctx.strokeStyle = 'rgba(44, 28, 25, 0.78)';
    ctx.lineWidth = isForewing ? 5.2 - Math.abs(i - 3.5) * 0.45 : 4.6;
    ctx.beginPath();
    ctx.moveTo(0, startY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, W * 0.99, endY);
    ctx.stroke();

    // Inner chitin highlight line inside main veins near root
    ctx.strokeStyle = 'rgba(130, 82, 88, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, startY);
    ctx.quadraticCurveTo(ctrlX * 0.7, ctrlY * 0.7 + startY * 0.3, W * 0.65, endY);
    ctx.stroke();
  }

  // Cross-discal cell arch near 35% span
  ctx.strokeStyle = 'rgba(44, 28, 25, 0.82)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(W * 0.36, H * 0.25);
  ctx.quadraticCurveTo(W * 0.44, H * 0.48, W * 0.34, H * 0.72);
  ctx.stroke();
  ctx.restore();

  // Submarginal delicate Cream (#FEF7EC) & Blush pearls nestled in outer dark margin
  const spotCount = isForewing ? 7 : 6;
  for (let i = 0; i < spotCount; i++) {
    const sy = H * (0.12 + (i / (spotCount - 1)) * 0.76);
    const sx = W * (0.91 - Math.sin((i / (spotCount - 1)) * Math.PI) * 0.025);
    const radius = isForewing ? (i < 2 ? 11 : 8) : 9;

    ctx.fillStyle = 'rgba(254, 247, 236, 0.92)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, radius * 1.15, radius * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // Secondary outer pinpoint marginal pearl
    ctx.fillStyle = 'rgba(244, 203, 215, 0.78)';
    ctx.beginPath();
    ctx.arc(W * 0.965, sy, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft feathery edge vignette on far outer rim (u -> 1)
  const edgeFade = ctx.createLinearGradient(W * 0.95, 0, W, 0);
  edgeFade.addColorStop(0, 'rgba(35, 22, 20, 0)');
  edgeFade.addColorStop(0.75, 'rgba(35, 22, 20, 0.1)');
  edgeFade.addColorStop(1, 'rgba(35, 22, 20, 0.35)');
  ctx.fillStyle = edgeFade;
  ctx.fillRect(W * 0.94, 0, W * 0.06, H);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates warm daylight silk studio reflection map for gentle natural wing sheen.
 */
function createNaturalLightEnvTexture(THREE, renderer) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#fffaf4');
  grad.addColorStop(0.35, '#fbe8ee');
  grad.addColorStop(0.55, '#c993a6');
  grad.addColorStop(0.85, '#f6dfe7');
  grad.addColorStop(1, '#fff6ee');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  const eqTex = new THREE.CanvasTexture(canvas);
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  eqTex.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(eqTex);
  eqTex.dispose();
  pmrem.dispose();
  return envRT;
}

function cubicBezierVec3(out, p0, p1, p2, p3, t) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  out.x =
    uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x;
  out.y =
    uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y;
  out.z =
    uuu * p0.z + 3 * uu * t * p1.z + 3 * u * tt * p2.z + ttt * p3.z;
  return out;
}

export default function DiamondButterflyCanvas({
  stageRef,
  logoRef,
  introDone,
  motionPaused,
  onButterflyLand
}) {
  const canvasWrapRef = useRef(null);
  const pausedRef = useRef(motionPaused);
  const onLandRef = useRef(onButterflyLand);

  pausedRef.current = motionPaused;
  onLandRef.current = onButterflyLand;

  useEffect(() => {
    if (!introDone) return undefined;

    const wrapEl = canvasWrapRef.current;
    const stageEl = stageRef?.current;
    if (!wrapEl || !stageEl) return undefined;

    let disposed = false;
    let rafId = 0;
    let renderer = null;
    let envRT = null;
    let flightTimeline = null;
    let resizeObserver = null;
    let intersectionObserver = null;
    const disposables = [];

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    (async () => {
      try {
        const [THREE, animeMod] = await Promise.all([
          import('three'),
          import('animejs')
        ]);
        if (disposed || !canvasWrapRef.current || !stageRef?.current) return;

        const { createTimeline, cubicBezier } = animeMod;

        const isMobile = window.innerWidth < 768;
        const isNarrowPhone = window.innerWidth < 520;

        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: !isNarrowPhone,
          powerPreference: 'high-performance'
        });
        renderer.setPixelRatio(
          Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2)
        );
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;

        renderer.domElement.className = 'hero-diamond-webgl-canvas';
        renderer.domElement.setAttribute('aria-hidden', 'true');
        wrapEl.innerHTML = '';
        wrapEl.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        envRT = createNaturalLightEnvTexture(THREE, renderer);
        scene.environment = envRT.texture;

        const camZ = 10;
        const fov = 34;
        const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 40);
        camera.position.set(0, 0, camZ);
        camera.lookAt(0, 0, 0);

        // Warm natural daylight lighting rig
        const ambientLight = new THREE.AmbientLight(0xfff8f5, 1.35);
        const keyLight = new THREE.DirectionalLight(0xfffcf8, 2.0);
        keyLight.position.set(3.2, 5.4, 7.0);

        const fillLight = new THREE.DirectionalLight(0xf6dbe5, 0.95);
        fillLight.position.set(-4.5, -1.8, 5.2);

        scene.add(ambientLight, keyLight, fillLight);

        // Realistic painted wing textures + silk-scale velvet material
        const forewingTex = createRealisticWingTexture(THREE, true);
        const hindwingTex = createRealisticWingTexture(THREE, false);
        disposables.push(forewingTex, hindwingTex);

        const forewingMat = new THREE.MeshPhysicalMaterial({
          map: forewingTex,
          roughness: 0.38,
          metalness: 0.04,
          sheen: 0.9,
          sheenRoughness: 0.42,
          sheenColor: new THREE.Color(0xfff0f5),
          iridescence: 0.28,
          iridescenceIOR: 1.42,
          envMapIntensity: 0.72,
          side: THREE.DoubleSide
        });

        const hindwingMat = new THREE.MeshPhysicalMaterial({
          map: hindwingTex,
          roughness: 0.4,
          metalness: 0.04,
          sheen: 0.85,
          sheenRoughness: 0.45,
          sheenColor: new THREE.Color(0xfff0f5),
          iridescence: 0.24,
          iridescenceIOR: 1.4,
          envMapIntensity: 0.7,
          side: THREE.DoubleSide
        });

        // Velvety dark grey-brown anatomical chitin body material
        const bodyMat = new THREE.MeshStandardMaterial({
          color: 0x2e1e1b,
          roughness: 0.56,
          metalness: 0.12
        });

        const eyeMat = new THREE.MeshStandardMaterial({
          color: 0x160d0c,
          roughness: 0.18,
          metalness: 0.2
        });

        disposables.push(forewingMat, hindwingMat, bodyMat, eyeMat);

        // Anatomical curved wing & body geometries
        const forewingRGeo = createOrganicForewingGeometry(THREE, 1);
        const forewingLGeo = createOrganicForewingGeometry(THREE, -1);
        const hindwingRGeo = createOrganicHindwingGeometry(THREE, 1);
        const hindwingLGeo = createOrganicHindwingGeometry(THREE, -1);

        const thoraxGeo = new THREE.SphereGeometry(1, 16, 12);
        const abdomenGeo = new THREE.SphereGeometry(1, 16, 12);
        const headGeo = new THREE.SphereGeometry(1, 14, 10);
        const eyeGeo = new THREE.SphereGeometry(0.022, 10, 8);
        const legGeo = new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0.04, -0.05, -0.05),
            new THREE.Vector3(0.06, -0.1, -0.12)
          ]),
          6,
          0.0085,
          5,
          false
        );

        const antennaRCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.016, 0.24, 0.02),
          new THREE.Vector3(0.075, 0.41, 0.055),
          new THREE.Vector3(0.155, 0.55, 0.03)
        ]);
        const antennaLCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.016, 0.24, 0.02),
          new THREE.Vector3(-0.075, 0.41, 0.055),
          new THREE.Vector3(-0.155, 0.55, 0.03)
        ]);
        const antennaRGeo = new THREE.TubeGeometry(antennaRCurve, 12, 0.009, 6, false);
        const antennaLGeo = new THREE.TubeGeometry(antennaLCurve, 12, 0.009, 6, false);
        const clubGeo = new THREE.SphereGeometry(0.018, 8, 6);

        disposables.push(
          forewingRGeo,
          forewingLGeo,
          hindwingRGeo,
          hindwingLGeo,
          thoraxGeo,
          abdomenGeo,
          headGeo,
          eyeGeo,
          legGeo,
          antennaRGeo,
          antennaLGeo,
          clubGeo
        );

        const buildRealisticButterfly = () => {
          const root = new THREE.Group();

          // Anatomical thorax
          const thorax = new THREE.Mesh(thoraxGeo, bodyMat);
          thorax.scale.set(0.056, 0.16, 0.052);
          thorax.position.set(0, 0.04, 0.018);

          // Tapered slender abdomen extending downward between hindwings
          const abdomen = new THREE.Mesh(abdomenGeo, bodyMat);
          abdomen.scale.set(0.042, 0.29, 0.04);
          abdomen.position.set(0, -0.34, -0.005);

          // Head & compound eyes
          const head = new THREE.Mesh(headGeo, bodyMat);
          head.scale.set(0.048, 0.044, 0.044);
          head.position.set(0, 0.22, 0.022);

          const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
          eyeR.position.set(0.036, 0.228, 0.032);
          const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
          eyeL.position.set(-0.036, 0.228, 0.032);

          // Delicate clubbed antennae
          const antR = new THREE.Mesh(antennaRGeo, bodyMat);
          const antL = new THREE.Mesh(antennaLGeo, bodyMat);
          const clubR = new THREE.Mesh(clubGeo, bodyMat);
          clubR.scale.set(0.9, 1.4, 0.9);
          clubR.position.set(0.155, 0.55, 0.03);
          const clubL = new THREE.Mesh(clubGeo, bodyMat);
          clubL.scale.set(0.9, 1.4, 0.9);
          clubL.position.set(-0.155, 0.55, 0.03);

          // Perched legs tucked neatly beneath thorax so it physically grips the logo letters
          for (const side of [-1, 1]) {
            for (const rowY of [0.08, -0.01]) {
              const leg = new THREE.Mesh(legGeo, bodyMat);
              leg.scale.x = side;
              leg.position.set(0.02 * side, rowY, 0.0);
              root.add(leg);
            }
          }

          root.add(thorax, abdomen, head, eyeR, eyeL, antR, antL, clubR, clubL);

          // Separate forewing & hindwing hinges so hindwing naturally follows forewing with biological phase lag
          const fwPivotR = new THREE.Group();
          fwPivotR.position.set(0.018, 0.06, 0.02);
          fwPivotR.add(new THREE.Mesh(forewingRGeo, forewingMat));

          const hwPivotR = new THREE.Group();
          hwPivotR.position.set(0.016, -0.02, 0.012);
          hwPivotR.add(new THREE.Mesh(hindwingRGeo, hindwingMat));

          const fwPivotL = new THREE.Group();
          fwPivotL.position.set(-0.018, 0.06, 0.02);
          fwPivotL.add(new THREE.Mesh(forewingLGeo, forewingMat));

          const hwPivotL = new THREE.Group();
          hwPivotL.position.set(-0.016, -0.02, 0.012);
          hwPivotL.add(new THREE.Mesh(hindwingLGeo, hindwingMat));

          root.add(fwPivotR, hwPivotR, fwPivotL, hwPivotL);
          scene.add(root);

          return {
            root,
            fwPivotR,
            hwPivotR,
            fwPivotL,
            hwPivotL
          };
        };

        // Perch coordinates measured directly from opaque ink pixels of /images/hero-hershe-main-logo.png (645x303)
        const butterflySpecs = [
          {
            id: 'perch-h-crest',
            scaleFactor: 1.0,
            // Lands directly onto the tallest calligraphic top crest of the letter "h" (x=452, y=85)
            logoU: 0.701,
            logoV: 0.278,
            zPerch: 0.22,
            startOffset: { nx: 0.56, ny: 0.36, z: 1.65 },
            ctrl1Offset: { dx: 1.65, dy: 0.92, z: 1.25 },
            ctrl2Offset: { dx: 0.52, dy: 0.42, z: 0.62 },
            perchRot: { x: 0.36, y: -0.34, z: 0.38 },
            phaseOffset: 0.2
          },
          {
            id: 'perch-left-H',
            scaleFactor: 0.86,
            // Lands directly onto the second vertical top serif of the capital "H" (x=114, y=86), clear of the heart
            logoU: 0.176,
            logoV: 0.28,
            zPerch: 0.2,
            startOffset: { nx: -0.56, ny: 0.24, z: 1.55 },
            ctrl1Offset: { dx: -1.55, dy: 0.78, z: 1.15 },
            ctrl2Offset: { dx: -0.48, dy: 0.36, z: 0.55 },
            perchRot: { x: 0.34, y: 0.32, z: -0.32 },
            phaseOffset: 2.35
          }
        ];

        const actors = butterflySpecs.map((spec) => {
          const rig = buildRealisticButterfly();
          rig.root.visible = false;
          return {
            spec,
            rig,
            state: {
              progress: prefersReducedMotion ? 1 : 0,
              opacity: prefersReducedMotion ? 1 : 0,
              perchBlend: prefersReducedMotion ? 1 : 0
            },
            curve: {
              p0: new THREE.Vector3(),
              p1: new THREE.Vector3(),
              p2: new THREE.Vector3(),
              p3: new THREE.Vector3()
            },
            tempPos: new THREE.Vector3(),
            tempNext: new THREE.Vector3()
          };
        });

        let stageWorldW = 8;
        let stageWorldH = 5;

        const pixelToWorld = (px, py, stageW, stageH, zPlane, outVec) => {
          const dist = camZ - zPlane;
          const vH = 2 * dist * Math.tan((fov * Math.PI) / 360);
          const vW = vH * (stageW / Math.max(1, stageH));
          const nx = px / Math.max(1, stageW) - 0.5;
          const ny = 0.5 - py / Math.max(1, stageH);
          outVec.set(nx * vW, ny * vH, zPlane);
          return outVec;
        };

        const updateStageAndAnchors = () => {
          if (!stageRef?.current || !renderer) return;
          const sRect = stageRef.current.getBoundingClientRect();
          const sW = Math.max(1, sRect.width);
          const sH = Math.max(1, sRect.height);

          renderer.setSize(sW, sH, false);
          camera.aspect = sW / sH;
          camera.updateProjectionMatrix();

          stageWorldH = 2 * camZ * Math.tan((fov * Math.PI) / 360);
          stageWorldW = stageWorldH * (sW / sH);

          const lRect = logoRef?.current?.getBoundingClientRect();
          const hasLogoBox = lRect && lRect.width > 20 && lRect.height > 20;

          const logoLeft = hasLogoBox ? lRect.left - sRect.left : sW * 0.25;
          const logoTop = hasLogoBox ? lRect.top - sRect.top : sH * 0.2;
          const logoWidth = hasLogoBox ? lRect.width : sW * 0.5;
          const logoHeight = hasLogoBox ? lRect.height : sH * 0.35;

          // Compute exact logo width in Three.js world space at perch plane so butterfly proportions stay exact on all viewports
          const leftWorld = new THREE.Vector3();
          const rightWorld = new THREE.Vector3();
          pixelToWorld(logoLeft, logoTop, sW, sH, 0.22, leftWorld);
          pixelToWorld(logoLeft + logoWidth, logoTop, sW, sH, 0.22, rightWorld);
          const logoWorldWidth = Math.max(0.8, rightWorld.x - leftWorld.x);
          const wingScaleFromLogo = THREE.MathUtils.clamp(
            logoWorldWidth * (isMobile ? 0.088 : 0.072),
            0.14,
            0.34
          );

          for (const actor of actors) {
            const { spec, curve, rig } = actor;
            const finalScale = wingScaleFromLogo * spec.scaleFactor;
            rig.root.scale.setScalar(finalScale);

            const targetPx = logoLeft + logoWidth * spec.logoU;
            const targetPy = logoTop + logoHeight * spec.logoV;

            pixelToWorld(targetPx, targetPy, sW, sH, spec.zPerch, curve.p3);

            // Slight vertical seat offset so legs touch the pink letter edge right at p3
            curve.p3.y += finalScale * 0.08;

            curve.p0.set(
              spec.startOffset.nx * stageWorldW,
              spec.startOffset.ny * stageWorldH,
              spec.startOffset.z
            );
            curve.p1.set(
              curve.p3.x + spec.ctrl1Offset.dx * (logoWorldWidth * 0.35),
              curve.p3.y + spec.ctrl1Offset.dy * (logoWorldWidth * 0.35),
              spec.ctrl1Offset.z
            );
            curve.p2.set(
              curve.p3.x + spec.ctrl2Offset.dx * (logoWorldWidth * 0.28),
              curve.p3.y + spec.ctrl2Offset.dy * (logoWorldWidth * 0.28),
              spec.ctrl2Offset.z
            );
          }
        };

        updateStageAndAnchors();

        // Gentle pointer sensitivity only while hovering desktop hero (does not detach perched feet)
        const pointerTarget = { x: 0, y: 0 };
        const pointerCurrent = { x: 0, y: 0 };
        const canHoverFine =
          window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

        const handlePointerMove = (e) => {
          if (!canHoverFine || !stageRef.current) return;
          const r = stageRef.current.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) return;
          pointerTarget.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
          pointerTarget.y = ((e.clientY - r.top) / r.height - 0.5) * -2;
        };

        if (canHoverFine && !prefersReducedMotion) {
          window.addEventListener('pointermove', handlePointerMove, {
            passive: true
          });
        }

        let isInViewport = true;
        let isTabVisible = !document.hidden;
        const startClock = performance.now();

        const evaluateSceneAtTime = (nowMs) => {
          const elapsed = (nowMs - startClock) * 0.001;

          pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.05;
          pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.05;

          for (const actor of actors) {
            const { spec, rig, state, curve, tempPos, tempNext } = actor;
            if (state.opacity <= 0.01) {
              rig.root.visible = false;
              continue;
            }
            rig.root.visible = true;

            const t = THREE.MathUtils.clamp(state.progress, 0, 1);
            const b = state.perchBlend;

            cubicBezierVec3(
              tempPos,
              curve.p0,
              curve.p1,
              curve.p2,
              curve.p3,
              t
            );

            // Biological butterfly flight mechanics:
            // Downstroke lifts body on every wingbeat, with organic horizontal flutter,
            // smoothly damping to ZERO at touchdown so feet grip the exact logo letter!
            const inFlightWeight = 1 - b;
            const wingFreq = 13.5; // ~4.3 wingbeats/sec in active flight
            const wingPhase = elapsed * wingFreq + spec.phaseOffset;

            // Asymmetric power stroke + brief glide cadence
            const powerBeat =
              Math.sin(wingPhase) + 0.24 * Math.sin(wingPhase * 2);

            const bobY =
              prefersReducedMotion || pausedRef.current
                ? 0
                : (-powerBeat * 0.055 + Math.sin(elapsed * 2.4 + spec.phaseOffset) * 0.04) *
                  inFlightWeight *
                  Math.sin(t * Math.PI);
            const flutterX =
              prefersReducedMotion || pausedRef.current
                ? 0
                : Math.cos(elapsed * 3.1 + spec.phaseOffset) *
                  0.045 *
                  inFlightWeight *
                  Math.sin(t * Math.PI);

            rig.root.position.set(
              tempPos.x + flutterX,
              tempPos.y + bobY,
              tempPos.z
            );

            // Orient smoothly along flight vector, settling naturally onto logo edge perch angle
            const tAhead = Math.min(1, t + 0.025);
            cubicBezierVec3(
              tempNext,
              curve.p0,
              curve.p1,
              curve.p2,
              curve.p3,
              tAhead
            );
            const dx = tempNext.x - tempPos.x;
            const dy = tempNext.y - tempPos.y;
            const flightHeadingZ = Math.atan2(dy, dx) - Math.PI * 0.5;
            const flightPitchX = 0.55 + Math.sin(wingPhase) * 0.14;
            const flightRollY = THREE.MathUtils.clamp(-dx * 1.4, -0.58, 0.58);

            const pxTilt = pointerCurrent.y * 0.045 * b;
            const pyTilt = pointerCurrent.x * 0.06 * b;

            rig.root.rotation.set(
              THREE.MathUtils.lerp(flightPitchX, spec.perchRot.x + pxTilt, b),
              THREE.MathUtils.lerp(flightRollY, spec.perchRot.y + pyTilt, b),
              THREE.MathUtils.lerp(flightHeadingZ * 0.45, spec.perchRot.z, b)
            );

            // Real butterfly wing kinematics:
            // Active asymmetric flight stroke -> natural basking open/close cycle when perched
            let fwAngle = 0.34;
            let hwAngle = 0.3;

            if (!prefersReducedMotion && !pausedRef.current) {
              const flightAngle = 0.18 + powerBeat * 0.72;
              const flightLagAngle =
                0.15 +
                (Math.sin(wingPhase - 0.24) +
                  0.24 * Math.sin((wingPhase - 0.24) * 2)) *
                  0.64;

              // Calm sunlight basking cycle: slowly parts wings wide, rests, then folds partway
              const baskCycle =
                Math.sin(elapsed * 0.85 + spec.phaseOffset) * 0.24 +
                Math.sin(elapsed * 0.38 + spec.phaseOffset * 1.7) * 0.11;
              const perchAngle = THREE.MathUtils.clamp(0.46 + baskCycle, 0.14, 0.88);
              const perchLagAngle = THREE.MathUtils.clamp(
                perchAngle - 0.06 + Math.cos(elapsed * 0.85 + spec.phaseOffset) * 0.03,
                0.1,
                0.84
              );

              fwAngle = THREE.MathUtils.lerp(flightAngle, perchAngle, b);
              hwAngle = THREE.MathUtils.lerp(flightLagAngle, perchLagAngle, b);
            }

            rig.fwPivotR.rotation.y = -fwAngle;
            rig.fwPivotL.rotation.y = fwAngle;
            rig.hwPivotR.rotation.y = -hwAngle;
            rig.hwPivotL.rotation.y = hwAngle;
          }

          renderer.render(scene, camera);
        };

        if (!prefersReducedMotion) {
          const gracefulFlightEase = cubicBezier(0.18, 0.92, 0.28, 1);
          const settleEase = cubicBezier(0.22, 1, 0.36, 1);

          flightTimeline = createTimeline({
            defaults: { ease: gracefulFlightEase }
          });

          actors.forEach((actor, index) => {
            const startAt = 950 + index * 480;
            const flightDur = 2300 + index * 200;

            flightTimeline.add(
              actor.state,
              { opacity: [0, 1], duration: 360, ease: settleEase },
              startAt
            );

            flightTimeline.add(
              actor.state,
              {
                progress: [0, 1],
                duration: flightDur,
                ease: gracefulFlightEase
              },
              startAt
            );

            flightTimeline.add(
              actor.state,
              {
                perchBlend: [0, 1],
                duration: 720,
                ease: settleEase
              },
              startAt + flightDur - 640
            );

            if (index === 0) {
              flightTimeline.call(() => {
                if (!disposed) {
                  onLandRef.current?.();
                }
              }, startAt + flightDur - 80);
            }
          });
        }

        const shouldAnimateLoop = () =>
          !disposed &&
          !prefersReducedMotion &&
          isInViewport &&
          isTabVisible &&
          !pausedRef.current;

        const tick = (now) => {
          rafId = 0;
          if (disposed) return;
          evaluateSceneAtTime(now);
          if (shouldAnimateLoop()) {
            rafId = window.requestAnimationFrame(tick);
          }
        };

        const ensureLoopState = () => {
          if (disposed) return;
          if (flightTimeline) {
            if (pausedRef.current || !isInViewport || !isTabVisible) {
              flightTimeline.pause();
            } else if (flightTimeline.paused && !flightTimeline.completed) {
              flightTimeline.play();
            }
          }
          if (shouldAnimateLoop() && !rafId) {
            rafId = window.requestAnimationFrame(tick);
          } else {
            evaluateSceneAtTime(performance.now());
          }
        };

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            if (disposed) return;
            updateStageAndAnchors();
            evaluateSceneAtTime(performance.now());
          });
          resizeObserver.observe(stageEl);
          if (logoRef?.current) {
            resizeObserver.observe(logoRef.current);
          }
        }

        if (typeof IntersectionObserver !== 'undefined') {
          intersectionObserver = new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              isInViewport = entry.isIntersecting;
              ensureLoopState();
            },
            { threshold: 0.02 }
          );
          intersectionObserver.observe(stageEl);
        }

        const handleVisibilityChange = () => {
          isTabVisible = !document.hidden;
          ensureLoopState();
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);

        wrapEl.__syncLoopState = ensureLoopState;
        ensureLoopState();

        wrapEl.__cleanupListeners = () => {
          window.removeEventListener('pointermove', handlePointerMove);
          document.removeEventListener(
            'visibilitychange',
            handleVisibilityChange
          );
        };
      } catch {
        /* graceful fallback */
      }
    })();

    return () => {
      disposed = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
      if (wrapEl.__cleanupListeners) {
        wrapEl.__cleanupListeners();
        delete wrapEl.__cleanupListeners;
      }
      delete wrapEl.__syncLoopState;

      if (flightTimeline) {
        flightTimeline.pause();
        flightTimeline.revert();
        flightTimeline = null;
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (intersectionObserver) {
        intersectionObserver.disconnect();
      }
      for (const item of disposables) {
        item?.dispose?.();
      }
      envRT?.dispose?.();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement?.parentNode) {
          renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
      }
    };
  }, [introDone, stageRef, logoRef]);

  useEffect(() => {
    const wrapEl = canvasWrapRef.current;
    wrapEl?.__syncLoopState?.();
  }, [motionPaused]);

  return (
    <div
      ref={canvasWrapRef}
      className="hero-butterfly-canvas-layer"
      aria-hidden="true"
    />
  );
}
