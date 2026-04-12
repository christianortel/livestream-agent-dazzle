import * as THREE from "https://unpkg.com/three@0.165.0/build/three.module.js";

const MOOD_PRESETS = {
  sleeping: {
    tint: "#9898dc",
    rim: "#cbc8ff",
    aura: "#d3cbff",
    eyeScaleY: 0.16,
    eyeScaleX: 0.9,
    browLeft: -0.12,
    browRight: 0.12,
    mouthScaleX: 0.64,
    mouthScaleY: 0.2,
    mouthY: -0.62,
    headTiltX: 0.1,
    headTiltY: -0.1,
    bob: 0.04,
    blinkStrength: 0.15,
    cheekOpacity: 0.18,
    lightness: 1,
  },
  idle: {
    tint: "#8f92d9",
    rim: "#d0cdff",
    aura: "#cbcbff",
    eyeScaleY: 0.88,
    eyeScaleX: 1,
    browLeft: 0,
    browRight: 0,
    mouthScaleX: 0.84,
    mouthScaleY: 0.36,
    mouthY: -0.68,
    headTiltX: 0,
    headTiltY: 0,
    bob: 0.06,
    blinkStrength: 1,
    cheekOpacity: 0.22,
    lightness: 1,
  },
  thinking: {
    tint: "#88a0ec",
    rim: "#d2e0ff",
    aura: "#8ce4ff",
    eyeScaleY: 0.74,
    eyeScaleX: 0.94,
    browLeft: -0.22,
    browRight: 0.24,
    mouthScaleX: 0.72,
    mouthScaleY: 0.22,
    mouthY: -0.66,
    headTiltX: -0.05,
    headTiltY: 0.12,
    bob: 0.08,
    blinkStrength: 1,
    cheekOpacity: 0.2,
    lightness: 1.08,
  },
  talking: {
    tint: "#87b8ff",
    rim: "#d8f0ff",
    aura: "#89ffe8",
    eyeScaleY: 0.82,
    eyeScaleX: 0.96,
    browLeft: -0.04,
    browRight: 0.06,
    mouthScaleX: 0.82,
    mouthScaleY: 0.78,
    mouthY: -0.68,
    headTiltX: 0.02,
    headTiltY: 0.03,
    bob: 0.1,
    blinkStrength: 1,
    cheekOpacity: 0.24,
    lightness: 1.1,
  },
  excited: {
    tint: "#f4b55c",
    rim: "#ffe3ac",
    aura: "#ffb86f",
    eyeScaleY: 0.92,
    eyeScaleX: 1.08,
    browLeft: 0.14,
    browRight: -0.14,
    mouthScaleX: 1.06,
    mouthScaleY: 0.86,
    mouthY: -0.64,
    headTiltX: -0.02,
    headTiltY: 0.02,
    bob: 0.12,
    blinkStrength: 1,
    cheekOpacity: 0.34,
    lightness: 1.16,
  },
  angry: {
    tint: "#d76774",
    rim: "#ffb0a4",
    aura: "#ff7070",
    eyeScaleY: 0.56,
    eyeScaleX: 0.88,
    browLeft: 0.4,
    browRight: -0.4,
    mouthScaleX: 0.72,
    mouthScaleY: 0.18,
    mouthY: -0.72,
    headTiltX: 0.02,
    headTiltY: -0.03,
    bob: 0.08,
    blinkStrength: 1,
    cheekOpacity: 0.08,
    lightness: 0.96,
  },
  sad: {
    tint: "#7390d8",
    rim: "#bfd2ff",
    aura: "#86a9ff",
    eyeScaleY: 0.62,
    eyeScaleX: 0.92,
    browLeft: -0.24,
    browRight: 0.24,
    mouthScaleX: 0.66,
    mouthScaleY: 0.18,
    mouthY: -0.8,
    headTiltX: 0.08,
    headTiltY: 0,
    bob: 0.05,
    blinkStrength: 0.9,
    cheekOpacity: 0.14,
    lightness: 0.98,
  },
};

const MOUTH_CUES = {
  rest: {
    scaleX: 1,
    scaleY: 1,
    yOffset: 0,
    rotateX: 0,
  },
  open: {
    scaleX: 0.92,
    scaleY: 1.28,
    yOffset: -0.01,
    rotateX: 0.05,
  },
  wide: {
    scaleX: 1.18,
    scaleY: 0.9,
    yOffset: 0.015,
    rotateX: -0.02,
  },
  round: {
    scaleX: 0.74,
    scaleY: 1.5,
    yOffset: -0.015,
    rotateX: 0.08,
  },
  tight: {
    scaleX: 0.62,
    scaleY: 0.7,
    yOffset: 0.02,
    rotateX: -0.06,
  },
  smile: {
    scaleX: 1.14,
    scaleY: 0.78,
    yOffset: 0.028,
    rotateX: -0.04,
  },
};

function hexToColor(value, fallback) {
  const color = new THREE.Color();
  try {
    color.set(value || fallback);
    return color;
  } catch {
    color.set(fallback);
    return color;
  }
}

function lerp(current, next, factor) {
  return current + (next - current) * factor;
}

export class AvatarScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(26, 16 / 9, 0.1, 100);
    this.camera.position.set(0, 0.28, 7.4);

    this.clock = new THREE.Clock();
    this.theme = {
      face: "#8f92d9",
      accent: "#93ff67",
      glow: "#d3c7ff",
      ink: "#16171d",
    };

    this.currentMood = "sleeping";
    this.targetPreset = { ...MOOD_PRESETS.sleeping };
    this.visual = { ...MOOD_PRESETS.sleeping };
    this.speechActivity = 0;
    this.targetSpeechActivity = 0;
    this.mouthCue = { shape: "rest", strength: 0 };
    this.targetMouthCue = { shape: "rest", strength: 0 };
    this.mouthVisual = { ...MOUTH_CUES.rest };

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.buildLights();
    this.buildAvatar();
    this.resize();
    this.renderFrame = this.renderFrame.bind(this);
    this.raf = requestAnimationFrame(this.renderFrame);
  }

  buildLights() {
    const ambient = new THREE.HemisphereLight(0xf8fbff, 0x251b3b, 1.55);
    this.scene.add(ambient);

    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    this.keyLight.position.set(1.8, 2.2, 3.4);
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.PointLight(0xa1e7ff, 1.15, 24, 2);
    this.fillLight.position.set(-2.8, 0.8, 2.6);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.PointLight(0xffb588, 1.2, 30, 2);
    this.rimLight.position.set(2.6, -0.4, 1.8);
    this.scene.add(this.rimLight);
  }

  buildAvatar() {
    this.headGroup = new THREE.Group();
    this.root.add(this.headGroup);

    const headGeometry = new THREE.SphereGeometry(2.38, 64, 64);
    this.headMaterial = new THREE.MeshStandardMaterial({
      color: hexToColor(this.theme.face, "#8f92d9"),
      roughness: 0.24,
      metalness: 0.04,
      emissive: hexToColor(this.theme.glow, "#d3c7ff"),
      emissiveIntensity: 0.11,
    });
    this.head = new THREE.Mesh(headGeometry, this.headMaterial);
    this.head.scale.set(1.22, 1.04, 0.98);
    this.headGroup.add(this.head);

    const shellGeometry = new THREE.SphereGeometry(2.48, 48, 48);
    this.shellMaterial = new THREE.MeshBasicMaterial({
      color: hexToColor(this.theme.glow, "#d3c7ff"),
      transparent: true,
      opacity: 0.1,
      side: THREE.BackSide,
    });
    this.shell = new THREE.Mesh(shellGeometry, this.shellMaterial);
    this.shell.scale.set(1.28, 1.08, 1.04);
    this.headGroup.add(this.shell);

    const eyeGeometry = new THREE.SphereGeometry(0.24, 32, 32);
    const eyeMaterial = new THREE.MeshStandardMaterial({
      color: 0x131319,
      roughness: 0.32,
      metalness: 0.02,
    });
    this.leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    this.rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial.clone());
    this.leftEye.position.set(-0.82, 0.32, 2.05);
    this.rightEye.position.set(0.82, 0.32, 2.05);
    this.leftEye.scale.set(1, this.visual.eyeScaleY, 0.62);
    this.rightEye.scale.set(1, this.visual.eyeScaleY, 0.62);

    const browGeometry = new THREE.CapsuleGeometry(0.06, 0.52, 6, 12);
    const browMaterial = new THREE.MeshStandardMaterial({
      color: hexToColor(this.theme.ink, "#16171d"),
      roughness: 0.38,
      metalness: 0,
    });
    this.leftBrow = new THREE.Mesh(browGeometry, browMaterial);
    this.rightBrow = new THREE.Mesh(browGeometry, browMaterial.clone());
    this.leftBrow.position.set(-0.86, 0.92, 2.05);
    this.rightBrow.position.set(0.86, 0.92, 2.05);
    this.leftBrow.rotation.z = this.visual.browLeft;
    this.rightBrow.rotation.z = this.visual.browRight;

    const mouthGeometry = new THREE.TorusGeometry(0.42, 0.08, 14, 32, Math.PI);
    this.mouthMaterial = new THREE.MeshStandardMaterial({
      color: hexToColor(this.theme.ink, "#16171d"),
      roughness: 0.42,
      metalness: 0,
    });
    this.mouth = new THREE.Mesh(mouthGeometry, this.mouthMaterial);
    this.mouth.position.set(0, this.visual.mouthY, 2.04);
    this.mouth.rotation.set(Math.PI * 0.09, Math.PI, 0);
    this.mouth.scale.set(this.visual.mouthScaleX, this.visual.mouthScaleY, 1);

    const cheekGeometry = new THREE.SphereGeometry(0.2, 24, 24);
    this.cheekMaterial = new THREE.MeshBasicMaterial({
      color: 0xffb1c9,
      transparent: true,
      opacity: this.visual.cheekOpacity,
    });
    this.leftCheek = new THREE.Mesh(cheekGeometry, this.cheekMaterial);
    this.rightCheek = new THREE.Mesh(cheekGeometry, this.cheekMaterial.clone());
    this.leftCheek.position.set(-1.18, -0.18, 2.02);
    this.rightCheek.position.set(1.18, -0.18, 2.02);
    this.leftCheek.scale.set(1.4, 0.74, 0.28);
    this.rightCheek.scale.set(1.4, 0.74, 0.28);
    this.headGroup.add(this.leftCheek, this.rightCheek);

    this.sparkles = Array.from({ length: 5 }, (_, index) => {
      const geometry = new THREE.IcosahedronGeometry(0.06 + index * 0.01, 0);
      const material = new THREE.MeshBasicMaterial({
        color: hexToColor(this.theme.accent, "#93ff67"),
        transparent: true,
        opacity: index < 2 ? 0.48 : 0.2,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(-1.8 + index * 0.9, 1.5 - (index % 2) * 0.5, 0.3 - index * 0.04);
      this.scene.add(mesh);
      return mesh;
    });
  }

  setTheme(theme = {}) {
    this.theme = {
      ...this.theme,
      ...theme,
    };
  }

  setMood(mood) {
    this.currentMood = MOOD_PRESETS[mood] ? mood : "idle";
    this.targetPreset = {
      ...MOOD_PRESETS[this.currentMood],
    };
  }

  setSpeechActivity(level = 0) {
    const numeric = Number(level);
    this.targetSpeechActivity = Number.isFinite(numeric) ? Math.max(0, Math.min(1, numeric)) : 0;
  }

  setMouthCue(shape = "rest", strength = 0) {
    const normalizedShape = MOUTH_CUES[shape] ? shape : "rest";
    const numeric = Number(strength);
    this.targetMouthCue = {
      shape: normalizedShape,
      strength: Number.isFinite(numeric) ? Math.max(0, Math.min(1, numeric)) : 0,
    };
  }

  resize() {
    const width = this.canvas.clientWidth || 1280;
    const height = this.canvas.clientHeight || 720;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  updatePreset(delta, elapsed) {
    const blend = 1 - Math.exp(-delta * 5.2);
    Object.keys(this.visual).forEach((key) => {
      this.visual[key] = lerp(this.visual[key], this.targetPreset[key], blend);
    });

    const tint = hexToColor(this.targetPreset.tint || this.theme.face, this.theme.face);
    const aura = hexToColor(this.targetPreset.aura || this.theme.glow, this.theme.glow);
    const rim = hexToColor(this.targetPreset.rim || this.theme.accent, this.theme.accent);
    const ink = hexToColor(this.theme.ink, "#16171d");

    this.headMaterial.color.lerp(tint, blend);
    this.headMaterial.emissive.lerp(aura, blend * 0.8);
    this.headMaterial.emissiveIntensity = lerp(this.headMaterial.emissiveIntensity, 0.11 * this.visual.lightness, blend);
    this.shellMaterial.color.lerp(aura, blend);
    this.shellMaterial.opacity = lerp(this.shellMaterial.opacity, 0.1 + (this.currentMood === "excited" ? 0.12 : 0), blend);
    this.fillLight.color.lerp(aura, blend);
    this.rimLight.color.lerp(rim, blend);
    this.leftBrow.material.color.lerp(ink, blend);
    this.rightBrow.material.color.lerp(ink, blend);
    this.mouthMaterial.color.lerp(ink, blend);

    const blinkCycle = this.currentMood === "sleeping" ? 0.18 : 0.65 + Math.sin(elapsed * 0.32) * 0.08;
    this.speechActivity = lerp(this.speechActivity, this.targetSpeechActivity, 1 - Math.exp(-delta * 12));
    this.mouthCue.strength = lerp(this.mouthCue.strength, this.targetMouthCue.strength, 1 - Math.exp(-delta * 14));
    this.mouthCue.shape = this.mouthCue.strength < 0.05 ? "rest" : this.targetMouthCue.shape;
    const cuePreset = MOUTH_CUES[this.mouthCue.shape] || MOUTH_CUES.rest;
    this.mouthVisual.scaleX = lerp(this.mouthVisual.scaleX, lerp(1, cuePreset.scaleX, this.mouthCue.strength), blend * 1.4);
    this.mouthVisual.scaleY = lerp(this.mouthVisual.scaleY, lerp(1, cuePreset.scaleY, this.mouthCue.strength), blend * 1.4);
    this.mouthVisual.yOffset = lerp(this.mouthVisual.yOffset, lerp(0, cuePreset.yOffset, this.mouthCue.strength), blend * 1.4);
    this.mouthVisual.rotateX = lerp(this.mouthVisual.rotateX, lerp(0, cuePreset.rotateX, this.mouthCue.strength), blend * 1.4);
    const speakingBoost =
      this.speechActivity > 0
        ? 1 + this.speechActivity * 1.2 + Math.max(0, Math.sin(elapsed * (9 + this.speechActivity * 4))) * this.speechActivity * 0.28
        : this.currentMood === "talking"
          ? 1.08 + Math.sin(elapsed * 8) * 0.1
          : 1;
    const bob = Math.sin(elapsed * 1.5) * this.visual.bob;
    const sway = Math.sin(elapsed * 0.9) * 0.08;
    const sparkleBoost = this.currentMood === "excited" ? 1 : this.currentMood === "thinking" ? 0.65 : 0.35;

    this.headGroup.rotation.x = this.visual.headTiltX + bob * 0.2;
    this.headGroup.rotation.y = this.visual.headTiltY + sway * 0.16;
    this.headGroup.position.y = bob * 0.22;

    this.leftEye.scale.set(
      this.visual.eyeScaleX,
      Math.max(0.06, this.visual.eyeScaleY * blinkCycle),
      0.62,
    );
    this.rightEye.scale.set(
      this.visual.eyeScaleX,
      Math.max(0.06, this.visual.eyeScaleY * blinkCycle),
      0.62,
    );
    this.leftEye.position.y = 0.32 + Math.sin(elapsed * 1.3) * 0.02;
    this.rightEye.position.y = 0.32 + Math.sin(elapsed * 1.3 + 0.12) * 0.02;

    this.leftBrow.rotation.z = this.visual.browLeft;
    this.rightBrow.rotation.z = this.visual.browRight;
    this.leftBrow.position.y = 0.92 + Math.sin(elapsed * 1.8) * 0.01;
    this.rightBrow.position.y = 0.92 + Math.sin(elapsed * 1.8 + 0.18) * 0.01;

    this.mouth.position.y = this.visual.mouthY + this.mouthVisual.yOffset;
    this.mouth.rotation.x = Math.PI * 0.09 + this.mouthVisual.rotateX;
    this.mouth.scale.set(
      Math.max(0.46, (this.visual.mouthScaleX - this.speechActivity * 0.04) * this.mouthVisual.scaleX),
      Math.max(0.1, this.visual.mouthScaleY * speakingBoost * this.mouthVisual.scaleY),
      1,
    );

    this.leftCheek.material.opacity = lerp(this.leftCheek.material.opacity, this.visual.cheekOpacity, blend);
    this.rightCheek.material.opacity = lerp(this.rightCheek.material.opacity, this.visual.cheekOpacity, blend);

    this.sparkles.forEach((sparkle, index) => {
      sparkle.rotation.x += delta * (0.8 + index * 0.1);
      sparkle.rotation.y += delta * (1.1 + index * 0.08);
      sparkle.position.y = 1.45 - (index % 2) * 0.42 + Math.sin(elapsed * (1 + index * 0.12) + index) * 0.08;
      sparkle.material.opacity = 0.12 + sparkleBoost * (0.16 + (index < 2 ? 0.12 : 0));
    });
  }

  renderFrame() {
    const delta = this.clock.getDelta();
    const elapsed = this.clock.elapsedTime;
    this.updatePreset(delta, elapsed);
    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame(this.renderFrame);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.renderer.dispose();
  }
}
