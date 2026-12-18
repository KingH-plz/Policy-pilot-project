import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface PolicyPilotRobot3DProps {
  className?: string;
}

/**
 * PolicyPilot shield silhouette matching the brand logo (angled top peak,
 * rounded upper shoulders, curved taper to the bottom point).
 */
function createPolicyPilotShieldShape(width: number, height: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = width * 0.5;
  const hh = height * 0.5;

  s.moveTo(0, hh);
  s.quadraticCurveTo(hw * 0.52, hh * 0.84, hw * 0.88, hh * 0.72);
  s.quadraticCurveTo(hw, hh * 0.68, hw, hh * 0.54);
  s.lineTo(hw, hh * 0.04);
  s.bezierCurveTo(hw, -hh * 0.42, hw * 0.62, -hh * 0.76, 0, -hh);
  s.bezierCurveTo(-hw * 0.62, -hh * 0.76, -hw, -hh * 0.42, -hw, hh * 0.04);
  s.lineTo(-hw, hh * 0.54);
  s.quadraticCurveTo(-hw, hh * 0.68, -hw * 0.88, hh * 0.72);
  s.quadraticCurveTo(-hw * 0.52, hh * 0.84, 0, hh);

  return s;
}

/**
 * Builds a smooth curved superellipse visor dome whose outer rim meets the
 * helmet shell cleanly with zero polygon intersection jaggedness.
 */
function createSmoothVisorGeometry(
  rxHelmet: number,
  ryHelmet: number,
  rzHelmet: number,
  visorHalfW: number,
  visorHalfH: number,
  centerY: number
): { visorGeo: THREE.BufferGeometry; bezelCurve: THREE.CatmullRomCurve3 } {
  const rings = 22;
  const segs = 96;
  const exp = 2 / 2.6;

  const evalSurfaceZ = (x: number, y: number, rNorm: number) => {
    const inside = Math.max(0.04, 1 - (x / rxHelmet) ** 2 - (y / ryHelmet) ** 2);
    const baseZ = rzHelmet * Math.sqrt(inside);
    const domeBulge = 0.014 * (1 - rNorm * rNorm * 0.72);
    return baseZ + domeBulge;
  };

  const boundaryPt = (theta: number) => {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const bx = visorHalfW * Math.sign(c) * Math.pow(Math.abs(c), exp);
    const by = centerY + visorHalfH * Math.sign(s) * Math.pow(Math.abs(s), exp);
    return { bx, by };
  };

  const positions: number[] = [];
  const indices: number[] = [];

  for (let ir = 0; ir <= rings; ir++) {
    const r = ir / rings;
    for (let is = 0; is <= segs; is++) {
      const theta = (is / segs) * Math.PI * 2;
      const { bx, by } = boundaryPt(theta);
      const x = r * bx;
      const y = centerY + r * (by - centerY);
      const z = evalSurfaceZ(x, y, r);
      positions.push(x, y, z);
    }
  }

  const stride = segs + 1;
  for (let ir = 0; ir < rings; ir++) {
    for (let is = 0; is < segs; is++) {
      const a = ir * stride + is;
      const b = (ir + 1) * stride + is;
      const c = (ir + 1) * stride + (is + 1);
      const d = ir * stride + (is + 1);
      indices.push(a, b, c, a, c, d);
    }
  }

  const visorGeo = new THREE.BufferGeometry();
  visorGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  visorGeo.setIndex(indices);
  visorGeo.computeVertexNormals();

  const bezelPts: THREE.Vector3[] = [];
  const bezelSteps = 72;
  for (let i = 0; i < bezelSteps; i++) {
    const theta = (i / bezelSteps) * Math.PI * 2;
    const { bx, by } = boundaryPt(theta);
    const bz = evalSurfaceZ(bx, by, 1) + 0.002;
    bezelPts.push(new THREE.Vector3(bx, by, bz));
  }
  const bezelCurve = new THREE.CatmullRomCurve3(bezelPts, true);

  return { visorGeo, bezelCurve };
}

function createRoundedCheckmarkGroup(
  scale: number,
  tubeRadius: number,
  mat: THREE.Material,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): THREE.Group {
  const g = new THREE.Group();
  const p0 = new THREE.Vector3(-0.115 * scale, 0.015 * scale, 0);
  const p1 = new THREE.Vector3(-0.025 * scale, -0.08 * scale, 0);
  const p2 = new THREE.Vector3(0.135 * scale, 0.105 * scale, 0);

  const seg1Curve = new THREE.LineCurve3(p0, p1);
  const seg2Curve = new THREE.LineCurve3(p1, p2);

  g.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(seg1Curve, 12, tubeRadius, 16, false)), mat));
  g.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(seg2Curve, 16, tubeRadius, 16, false)), mat));

  const capGeo = trackGeo(new THREE.SphereGeometry(tubeRadius, 20, 16));
  [p0, p1, p2].forEach((pt) => {
    const cap = new THREE.Mesh(capGeo, mat);
    cap.position.copy(pt);
    g.add(cap);
  });

  return g;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.04,
      size * 0.5,
      size * 0.5,
      size * 0.48
    );
    grad.addColorStop(0, 'rgba(37, 99, 235, 0.38)');
    grad.addColorStop(0.45, 'rgba(56, 189, 248, 0.16)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function PolicyPilotRobot3D({ className = '' }: PolicyPilotRobot3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 200);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.cursor = 'grab';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    const computeCameraZ = (aspect: number) =>
      Math.max(4.15, 4.15 * (1.72 / Math.max(aspect, 0.95)));
    let currentCameraZ = computeCameraZ(width / height);
    camera.position.set(0, 0.48, currentCameraZ);
    camera.lookAt(0, 0.36, 0);

    // Studio environment setup (material shaders are matte so no specular dots reflect)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Soft diffuse 3-point lighting with zero specular glare
    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x0f172a, 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xf8fafc, 1.55);
    keyLight.position.set(3.2, 4.8, 4.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -3;
      keyLight.shadow.camera.right = 3;
      keyLight.shadow.camera.top = 3;
      keyLight.shadow.camera.bottom = -3;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.78);
    fillLight.position.set(-4.0, 2.2, 2.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x0284c7, 0.88);
    rimLight.position.set(0.5, 2.6, -3.8);
    scene.add(rimLight);

    // Track disposables
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const shadowTex = createContactShadowTexture();
    shadowTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    textures.push(shadowTex);

    // Smooth matte materials (zero light reflection dots, zero rough surface lines)
    const whiteArmorMat = trackMat(
      new THREE.MeshLambertMaterial({
        color: 0xc8d3e0,
      })
    );

    const blueSuitMat = trackMat(
      new THREE.MeshLambertMaterial({
        color: 0x1e40af,
      })
    );

    const darkJointMat = trackMat(
      new THREE.MeshLambertMaterial({
        color: 0x0f172a,
      })
    );

    const visorMat = trackMat(
      new THREE.MeshLambertMaterial({
        color: 0x050914,
      })
    );

    const cyanGlowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
      })
    );

    // PolicyPilot Shield Logo materials matching the brand shield icon
    const logoBlueMat = trackMat(
      new THREE.MeshLambertMaterial({
        color: 0x2563eb,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.42,
      })
    );

    const logoEdgeBlueMat = trackMat(
      new THREE.MeshLambertMaterial({
        color: 0x60a5fa,
        emissive: 0x3b82f6,
        emissiveIntensity: 0.35,
      })
    );

    const logoInnerWhiteMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf1f5f9,
      })
    );

    const logoCheckBlueMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x2563eb,
      })
    );

    // Build Robot Hierarchy
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const shadowPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.75, 1.15)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
        })
      )
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -0.78, 0);
    stageGroup.add(shadowPlane);

    const robotRoot = new THREE.Group();
    stageGroup.add(robotRoot);

    // 1. Lower Hover Thruster / Pelvis Collar
    const lowerGroup = new THREE.Group();
    lowerGroup.position.set(0, -0.34, 0);
    robotRoot.add(lowerGroup);

    const pelvisMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.22, 0.22, 48)),
      whiteArmorMat
    );
    pelvisMesh.castShadow = !isSoftwareGl;
    lowerGroup.add(pelvisMesh);

    const thrusterCore = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.12, 0.08, 40)),
      darkJointMat
    );
    thrusterCore.position.y = -0.12;
    lowerGroup.add(thrusterCore);

    const hoverHalo = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.24, 0.022, 20, 56)),
      cyanGlowMat
    );
    hoverHalo.rotation.x = Math.PI / 2;
    hoverHalo.position.y = -0.18;
    lowerGroup.add(hoverHalo);

    // 2. Torso & Chest Shield Emblem
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.06, 0);
    robotRoot.add(torsoGroup);

    const waistBlue = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.31, 0.28, 0.24, 48)),
      blueSuitMat
    );
    waistBlue.position.y = -0.24;
    waistBlue.castShadow = !isSoftwareGl;
    torsoGroup.add(waistBlue);

    const chestArmor = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.46, 64, 48)),
      whiteArmorMat
    );
    chestArmor.scale.set(1.06, 0.96, 0.74);
    chestArmor.position.set(0, 0.06, 0.01);
    chestArmor.castShadow = !isSoftwareGl;
    torsoGroup.add(chestArmor);

    const collarRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.24, 0.042, 24, 56)),
      blueSuitMat
    );
    collarRing.rotation.x = Math.PI / 2.2;
    collarRing.position.set(0, 0.43, 0.02);
    torsoGroup.add(collarRing);

    // Chest PolicyPilot Shield Emblem
    const chestEmblem = new THREE.Group();
    chestEmblem.position.set(0, 0.08, 0.35);
    chestEmblem.rotation.x = -0.08;
    torsoGroup.add(chestEmblem);

    const chestOuterGeo = trackGeo(
      new THREE.ExtrudeGeometry(createPolicyPilotShieldShape(0.26, 0.29), {
        depth: 0.022,
        curveSegments: 32,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 5,
      })
    );
    chestOuterGeo.center();
    chestEmblem.add(new THREE.Mesh(chestOuterGeo, logoBlueMat));

    const chestInnerGeo = trackGeo(
      new THREE.ExtrudeGeometry(createPolicyPilotShieldShape(0.17, 0.195), {
        depth: 0.012,
        curveSegments: 28,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.005,
        bevelSegments: 4,
      })
    );
    chestInnerGeo.center();
    const chestInnerMesh = new THREE.Mesh(chestInnerGeo, logoInnerWhiteMat);
    chestInnerMesh.position.z = 0.014;
    chestEmblem.add(chestInnerMesh);

    const chestCheckGroup = createRoundedCheckmarkGroup(
      0.42,
      0.015,
      logoCheckBlueMat,
      trackGeo
    );
    chestCheckGroup.position.z = 0.026;
    chestEmblem.add(chestCheckGroup);

    // 3. Neck & Smooth Helmet Head
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.48, 0);
    torsoGroup.add(neckGroup);

    const neckCol = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 36)),
      darkJointMat
    );
    neckCol.position.y = 0.05;
    neckGroup.add(neckCol);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.38, 0.02);
    neckGroup.add(headGroup);

    const helmetRx = 0.445;
    const helmetRy = 0.403;
    const helmetRz = 0.403;

    const helmetShell = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.42, 72, 56)),
      whiteArmorMat
    );
    helmetShell.scale.set(helmetRx / 0.42, helmetRy / 0.42, helmetRz / 0.42);
    helmetShell.castShadow = !isSoftwareGl;
    headGroup.add(helmetShell);

    // Seamless curved superellipse visor + smooth molded bezel (no jagged seam)
    const { visorGeo, bezelCurve } = createSmoothVisorGeometry(
      helmetRx,
      helmetRy,
      helmetRz,
      0.305,
      0.215,
      -0.02
    );
    trackGeo(visorGeo);
    const visorMesh = new THREE.Mesh(visorGeo, visorMat);
    headGroup.add(visorMesh);

    const visorBezelMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(bezelCurve, 96, 0.016, 20, true)),
      whiteArmorMat
    );
    headGroup.add(visorBezelMesh);

    // Forehead LED strip nestled smoothly into helmet curve
    const foreheadLed = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.012, 0.11, 8, 16)),
      cyanGlowMat
    );
    foreheadLed.rotation.z = Math.PI / 2;
    foreheadLed.position.set(0, 0.315, 0.255);
    headGroup.add(foreheadLed);

    // Left & Right Ear Pods
    [-1, 1].forEach((side) => {
      const earPod = new THREE.Group();
      earPod.position.set(side * 0.435, 0, -0.01);
      earPod.rotation.z = side * (Math.PI / 2);

      const earOuter = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.14, 0.15, 0.07, 48)),
        whiteArmorMat
      );
      earPod.add(earOuter);

      const earRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.105, 0.016, 18, 48)),
        cyanGlowMat
      );
      earRing.rotation.x = Math.PI / 2;
      earRing.position.y = side * -0.036;
      earPod.add(earRing);

      const earCore = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 40)),
        blueSuitMat
      );
      earPod.add(earCore);

      headGroup.add(earPod);
    });

    // Helper for positioning facial LEDs smoothly along the curved visor
    const visorZAt = (x: number, y: number) => {
      const inside = Math.max(0.04, 1 - (x / helmetRx) ** 2 - (y / helmetRy) ** 2);
      return helmetRz * Math.sqrt(inside) + 0.014;
    };

    const leftEye = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.043, 32, 24)),
      cyanGlowMat
    );
    leftEye.scale.set(1.0, 1.12, 0.45);
    leftEye.position.set(-0.115, 0.035, visorZAt(-0.115, 0.035));
    headGroup.add(leftEye);

    const rightEye = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.043, 32, 24)),
      cyanGlowMat
    );
    rightEye.scale.set(1.0, 1.12, 0.45);
    rightEye.position.set(0.115, 0.035, visorZAt(0.115, 0.035));
    headGroup.add(rightEye);

    const smileCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.105, -0.072, visorZAt(-0.105, -0.072)),
      new THREE.Vector3(-0.052, -0.11, visorZAt(-0.052, -0.11)),
      new THREE.Vector3(0, -0.12, visorZAt(0, -0.12)),
      new THREE.Vector3(0.052, -0.11, visorZAt(0.052, -0.11)),
      new THREE.Vector3(0.105, -0.072, visorZAt(0.105, -0.072)),
    ]);
    const smileMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(smileCurve, 36, 0.019, 16, false)),
      cyanGlowMat
    );
    headGroup.add(smileMesh);

    const smileCapGeo = trackGeo(new THREE.SphereGeometry(0.019, 16, 14));
    [
      new THREE.Vector3(-0.105, -0.072, visorZAt(-0.105, -0.072)),
      new THREE.Vector3(0.105, -0.072, visorZAt(0.105, -0.072)),
    ].forEach((pt) => {
      const cap = new THREE.Mesh(smileCapGeo, cyanGlowMat);
      cap.position.copy(pt);
      headGroup.add(cap);
    });

    // 4. Right Arm (Holding PolicyPilot Shield Logo — viewer's left)
    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(-0.52, 0.25, 0.02);
    torsoGroup.add(rightArmGroup);

    const rShoulderBall = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.115, 36, 28)),
      blueSuitMat
    );
    rightArmGroup.add(rShoulderBall);

    const rPauldron = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.16, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      whiteArmorMat
    );
    rPauldron.rotation.z = 0.45;
    rPauldron.position.set(-0.03, 0.04, 0);
    rightArmGroup.add(rPauldron);

    const rUpperArm = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.088, 0.24, 16, 32)),
      whiteArmorMat
    );
    rUpperArm.position.set(-0.08, -0.18, 0.06);
    rUpperArm.rotation.set(-0.35, 0, -0.25);
    rUpperArm.castShadow = !isSoftwareGl;
    rightArmGroup.add(rUpperArm);

    const rForearmGroup = new THREE.Group();
    rForearmGroup.position.set(-0.15, -0.35, 0.14);
    rightArmGroup.add(rForearmGroup);

    const rElbow = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.082, 32, 24)),
      darkJointMat
    );
    rForearmGroup.add(rElbow);

    const rForearm = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.082, 0.24, 16, 32)),
      whiteArmorMat
    );
    rForearm.position.set(-0.14, 0.08, 0.18);
    rForearm.rotation.set(1.05, 0, 0.72);
    rForearm.castShadow = !isSoftwareGl;
    rForearmGroup.add(rForearm);

    const rPalm = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.04, 0.08, 12, 24)),
      whiteArmorMat
    );
    rPalm.scale.set(1.5, 0.6, 1.3);
    rPalm.position.set(-0.29, 0.17, 0.34);
    rPalm.rotation.set(0.15, -0.2, 0.12);
    rForearmGroup.add(rPalm);

    for (let f = 0; f < 4; f++) {
      const finger = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.016, 0.06, 10, 16)),
        whiteArmorMat
      );
      finger.position.set(-0.34 + f * 0.036, 0.19, 0.43);
      finger.rotation.x = 0.85;
      rForearmGroup.add(finger);
    }

    // Floating PolicyPilot Shield Logo above right hand (outer blue shield + inner white shield + rounded blue checkmark)
    const shieldGroup = new THREE.Group();
    shieldGroup.position.set(-0.34, 0.56, 0.38);
    rForearmGroup.add(shieldGroup);

    const outerBlueShieldGeo = trackGeo(
      new THREE.ExtrudeGeometry(createPolicyPilotShieldShape(0.6, 0.68), {
        depth: 0.042,
        curveSegments: 40,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.018,
        bevelSegments: 6,
      })
    );
    outerBlueShieldGeo.center();
    const outerBlueShieldMesh = new THREE.Mesh(outerBlueShieldGeo, logoBlueMat);
    shieldGroup.add(outerBlueShieldMesh);

    const outerRimShieldGeo = trackGeo(
      new THREE.ExtrudeGeometry(createPolicyPilotShieldShape(0.635, 0.715), {
        depth: 0.022,
        curveSegments: 40,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 5,
      })
    );
    outerRimShieldGeo.center();
    const outerRimShieldMesh = new THREE.Mesh(outerRimShieldGeo, logoEdgeBlueMat);
    outerRimShieldMesh.position.z = -0.014;
    shieldGroup.add(outerRimShieldMesh);

    const innerWhiteShieldGeo = trackGeo(
      new THREE.ExtrudeGeometry(createPolicyPilotShieldShape(0.4, 0.46), {
        depth: 0.022,
        curveSegments: 36,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 5,
      })
    );
    innerWhiteShieldGeo.center();
    const innerWhiteShieldMesh = new THREE.Mesh(innerWhiteShieldGeo, logoInnerWhiteMat);
    innerWhiteShieldMesh.position.z = 0.032;
    shieldGroup.add(innerWhiteShieldMesh);

    const logoCheckGroup = createRoundedCheckmarkGroup(
      1.08,
      0.032,
      logoCheckBlueMat,
      trackGeo
    );
    logoCheckGroup.position.set(0, -0.01, 0.056);
    shieldGroup.add(logoCheckGroup);

    // 5. Left Arm (Viewer's right)
    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(0.52, 0.25, 0.02);
    torsoGroup.add(leftArmGroup);

    const lShoulderBall = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.115, 36, 28)),
      blueSuitMat
    );
    leftArmGroup.add(lShoulderBall);

    const lPauldron = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.16, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      whiteArmorMat
    );
    lPauldron.rotation.z = -0.45;
    lPauldron.position.set(0.03, 0.04, 0);
    leftArmGroup.add(lPauldron);

    const lUpperArm = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.088, 0.24, 16, 32)),
      whiteArmorMat
    );
    lUpperArm.position.set(0.09, -0.19, 0.02);
    lUpperArm.rotation.set(0.12, 0, 0.24);
    lUpperArm.castShadow = !isSoftwareGl;
    leftArmGroup.add(lUpperArm);

    const lForearmGroup = new THREE.Group();
    lForearmGroup.position.set(0.14, -0.37, 0.05);
    leftArmGroup.add(lForearmGroup);

    const lElbow = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.082, 32, 24)),
      darkJointMat
    );
    lForearmGroup.add(lElbow);

    const lForearm = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.082, 0.22, 16, 32)),
      whiteArmorMat
    );
    lForearm.position.set(0.04, -0.17, 0.12);
    lForearm.rotation.set(-0.55, 0, -0.1);
    lForearm.castShadow = !isSoftwareGl;
    lForearmGroup.add(lForearm);

    const lHand = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.08, 32, 24)),
      blueSuitMat
    );
    lHand.position.set(0.06, -0.31, 0.21);
    lForearmGroup.add(lHand);

    // Pre-warm shaders when GPU WebGL is available
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer & click interactivity
    const pointerTarget = { x: 0, y: 0, active: false };
    let wavePulse = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerTarget.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerTarget.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointerTarget.active = true;
    };

    const onPointerLeave = () => {
      pointerTarget.active = false;
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    };

    const onPointerDown = () => {
      wavePulse = 1.0;
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    // ResizeObserver for responsive container fitting
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 180);
      camera.aspect = w / h;
      currentCameraZ = computeCameraZ(camera.aspect);
      camera.position.z = currentCameraZ;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation loop (figure-8 patrol around the Start a review panel)
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    let smoothHeadYaw = 0;
    let smoothHeadPitch = 0;
    let smoothBodyYaw = 0;
    let smoothLeftWave = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateAnimation(dt: number, t: number) {
      const halfHeight = Math.tan(THREE.MathUtils.degToRad(17)) * currentCameraZ;
      const halfWidth = halfHeight * camera.aspect;
      const minX = -(halfWidth - 1.56);
      const maxX = halfWidth - 0.94;
      const patrolCenter = (minX + maxX) * 0.5;
      const patrolAmp = Math.max(0.08, Math.min(0.62, (maxX - minX) * 0.42));

      const patrolX = patrolCenter + Math.sin(t * 0.72) * patrolAmp;
      const patrolZ = Math.sin(t * 1.44) * 0.24;
      const hoverY = 0.06 + Math.sin(t * 2.15) * 0.07;

      const vx = Math.cos(t * 0.72) * patrolAmp * 0.72;

      robotRoot.position.set(patrolX, hoverY, patrolZ);
      robotRoot.rotation.z = -vx * 0.14;
      robotRoot.rotation.x = Math.sin(t * 1.44) * 0.05;

      shadowPlane.position.x = patrolX;
      shadowPlane.position.z = patrolZ;
      const shadowScale = 1 - hoverY * 0.65;
      shadowPlane.scale.setScalar(Math.max(0.7, shadowScale));

      const desiredBodyYaw =
        vx * 0.28 + (pointerTarget.active ? pointerTarget.x * 0.35 : 0);
      smoothBodyYaw = THREE.MathUtils.damp(smoothBodyYaw, desiredBodyYaw, 5.5, dt);
      robotRoot.rotation.y = smoothBodyYaw;

      const desiredHeadYaw = pointerTarget.active
        ? pointerTarget.x * 0.42
        : Math.sin(t * 0.95) * 0.22;
      const desiredHeadPitch = pointerTarget.active
        ? -pointerTarget.y * 0.24
        : Math.sin(t * 1.3) * 0.07;

      smoothHeadYaw = THREE.MathUtils.damp(smoothHeadYaw, desiredHeadYaw, 7.0, dt);
      smoothHeadPitch = THREE.MathUtils.damp(smoothHeadPitch, desiredHeadPitch, 7.0, dt);
      headGroup.rotation.y = smoothHeadYaw;
      headGroup.rotation.x = smoothHeadPitch;

      const blinkCycle = t % 3.4;
      const blinkScale =
        blinkCycle > 3.24 ? Math.max(0.12, Math.abs(Math.cos((blinkCycle - 3.24) * 20))) : 1.0;
      leftEye.scale.y = 1.12 * blinkScale;
      rightEye.scale.y = 1.12 * blinkScale;

      if (wavePulse > 0.001) {
        wavePulse = THREE.MathUtils.damp(wavePulse, 0, 3.2, dt);
      } else {
        wavePulse = 0;
      }

      const targetWave = wavePulse > 0.05 ? 1.1 + Math.sin(t * 14) * 0.28 : 0;
      smoothLeftWave = THREE.MathUtils.damp(smoothLeftWave, targetWave, 9.0, dt);

      leftArmGroup.rotation.z = smoothLeftWave;
      leftArmGroup.rotation.x = -smoothLeftWave * 0.35 + Math.sin(t * 1.8) * 0.07;
      rightArmGroup.rotation.x = Math.sin(t * 1.6) * 0.06;

      // Held PolicyPilot shield logo hovers and tilts gently
      shieldGroup.position.y = 0.56 + Math.sin(t * 2.8) * 0.05;
      shieldGroup.rotation.y = Math.sin(t * 1.1) * 0.35 + wavePulse * Math.PI * 2;

      // Hover halo pulse
      const haloScale = 1 + Math.sin(t * 4.2) * 0.06;
      hoverHalo.scale.set(haloScale, haloScale, 1);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      updateAnimation(dt, elapsed);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={`relative select-none ${className}`}
      aria-label="Interactive 3D PolicyPilot robot moving above the Start a review panel"
      title="Move cursor or click the 3D PolicyPilot robot"
    />
  );
}
