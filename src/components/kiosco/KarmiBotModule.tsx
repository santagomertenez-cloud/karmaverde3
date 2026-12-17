import { useState, useEffect, useRef } from "react";
import * as THREE from "three";
import jsQR from "jsqr";
import {
  Recycle,
  QrCode,
  Plus,
  Trash2,
  CheckCircle2,
  UserCheck,
  Sparkles,
  Leaf,
  ArrowRight,
  RefreshCw,
  School,
  RotateCcw,
  Award,
  Volume2,
  VolumeX,
  ShieldCheck,
  Gift,
  Camera,
  CameraOff,
  Search,
  AlertCircle,
  Copy,
  Check,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { marcarUsado } from "@/lib/qr";
import {
  useStore,
  buscarAlumnoPorEmail,
  acreditarPuntosPorEmail,
  canjearPremioParaAlumno,
} from "@/lib/store";
import type { User } from "@/lib/types";
import { triggerConfetti } from "@/components/ui/confetti";
import { toast } from "sonner";

type MaterialId = "tapita_pp" | "botella_pet";
type ColorTapitaId = "rojo" | "azul" | "verde" | "amarillo" | "blanco";

const MATERIALES_CONFIG: Array<{
  id: MaterialId;
  nombre: string;
  subtitulo: string;
  puntos: number;
  pesoGramos: number;
  co2Gramos: number;
  tieneColores: boolean;
  badgeClass: string;
}> = [
  {
    id: "tapita_pp",
    nombre: "Tapita Plástica",
    subtitulo: "Polipropileno (PP)",
    puntos: 5,
    pesoGramos: 2.5,
    co2Gramos: 6,
    tieneColores: true,
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  {
    id: "botella_pet",
    nombre: "Botella PET",
    subtitulo: "Plástico aplastado",
    puntos: 15,
    pesoGramos: 28,
    co2Gramos: 45,
    tieneColores: false,
    badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
  },
];

const COLORES_TAPITAS: Array<{
  id: ColorTapitaId;
  nombre: string;
  hex: string;
  threeHex: number;
  ring: string;
  border?: boolean;
}> = [
  { id: "rojo", nombre: "Roja", hex: "#EF4444", threeHex: 0xef4444, ring: "ring-red-400" },
  { id: "azul", nombre: "Azul", hex: "#3B82F6", threeHex: 0x3b82f6, ring: "ring-blue-400" },
  { id: "verde", nombre: "Verde", hex: "#10B981", threeHex: 0x10b981, ring: "ring-emerald-400" },
  {
    id: "amarillo",
    nombre: "Amarilla",
    hex: "#F59E0B",
    threeHex: 0xf59e0b,
    ring: "ring-amber-400",
  },
  {
    id: "blanco",
    nombre: "Blanca",
    hex: "#F8FAFC",
    threeHex: 0xf8fafc,
    ring: "ring-slate-300",
    border: true,
  },
];

const PUNTOS_VERDES_ESCUELAS = [
  "E.E.S.T. N° 3 Roberto Arlt",
  "Colegio Belgrano Day",
  "Instituto San Martín",
  "Escuela Técnica N° 1",
];

function crearTexturaCarton() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#B88655";
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 5) {
    ctx.strokeStyle = y % 10 === 0 ? "rgba(92, 58, 28, 0.28)" : "rgba(224, 184, 136, 0.22)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.45 ? "rgba(78, 48, 22, 0.22)" : "rgba(238, 206, 162, 0.22)";
    ctx.fillRect(x, y, 2.5, 2);
  }

  ctx.strokeStyle = "rgba(72, 42, 18, 0.45)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();

  ctx.fillStyle = "rgba(196, 148, 88, 0.78)";
  ctx.fillRect(0, 18, 512, 38);
  ctx.fillRect(0, 456, 512, 38);
  ctx.fillRect(236, 0, 40, 512);

  ctx.save();
  ctx.translate(415, 115);
  ctx.strokeStyle = "#15803D";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#15803D";
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("♻", 0, 2);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function reproducirSonido(tipo: "lanzar" | "comer" | "celebrar", habilitado: boolean) {
  if (!habilitado || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (tipo === "lanzar") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.18);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (tipo === "comer") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.setValueAtTime(260, now + 0.08);
      osc.frequency.setValueAtTime(420, now + 0.16);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (tipo === "celebrar") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      osc.frequency.setValueAtTime(1046.5, now + 0.3);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.55);
    }
  } catch {
    // Audio bloqueado por políticas del navegador
  }
}

interface FeedEvent {
  uid: number;
  materialId: MaterialId;
  colorId: ColorTapitaId | null;
}

interface ProjectileState {
  mesh: THREE.Object3D;
  startPos: THREE.Vector3;
  progress: number;
}

interface ParticleState {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

interface SceneRefs {
  threeReady: boolean;
  scene: THREE.Scene | null;
  camera: THREE.PerspectiveCamera | null;
  renderer: THREE.WebGLRenderer | null;
  robotGroup: THREE.Group | null;
  headGroup: THREE.Group | null;
  jawPivot: THREE.Group | null;
  leftArmPivot: THREE.Group | null;
  rightArmPivot: THREE.Group | null;
  eyeMat: THREE.MeshBasicMaterial | null;
  activeProjectile: ProjectileState | null;
  particles: ParticleState[];
  chewTimer: number;
  celebrateTimer: number;
  estadoRobot: "idle" | "chewing" | "celebrating";
  cameraOrbit: {
    theta: number;
    phi: number;
    radius: number;
    isDragging: boolean;
    prevX: number;
    prevY: number;
  };
}

function RobotReciclado3D({
  eventoAlimentar,
  celebrando,
  totalItemsEnPanza,
  onAnimacionCompletada,
}: {
  eventoAlimentar: FeedEvent | null;
  celebrando: boolean;
  totalItemsEnPanza: number;
  onAnimacionCompletada?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onDoneRef = useRef(onAnimacionCompletada);
  onDoneRef.current = onAnimacionCompletada;

  const sceneStateRef = useRef<SceneRefs>({
    threeReady: false,
    scene: null,
    camera: null,
    renderer: null,
    robotGroup: null,
    headGroup: null,
    jawPivot: null,
    leftArmPivot: null,
    rightArmPivot: null,
    eyeMat: null,
    activeProjectile: null,
    particles: [],
    chewTimer: 0,
    celebrateTimer: 0,
    estadoRobot: "idle",
    cameraOrbit: { theta: 0, phi: 0.18, radius: 6.2, isDragging: false, prevX: 0, prevY: 0 },
  });

  useEffect(() => {
    let animationFrameId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let isMounted = true;
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xecfdf5);
    scene.fog = new THREE.FogExp2(0xecfdf5, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 1.9, 6.2);
    camera.lookAt(0, 1.35, 0);

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = "";
      container.appendChild(renderer.domElement);
    } catch {
      return;
    }

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xd1fae5, 0.9);
    hemiLight.position.set(0, 10, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
    dirLight.position.set(4.5, 8, 5.5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 20;
    scene.add(dirLight);

    const rimLight = new THREE.PointLight(0x10b981, 0.8, 12);
    rimLight.position.set(-4, 3, -3);
    scene.add(rimLight);

    const floorGeo = new THREE.CylinderGeometry(2.6, 2.8, 0.18, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xd1fae5,
      roughness: 0.6,
      metalness: 0.05,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -0.09;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const ringGeo = new THREE.RingGeometry(2.25, 2.42, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.01;
    scene.add(ringMesh);

    const robotGroup = new THREE.Group();
    scene.add(robotGroup);

    const texturaCarton = crearTexturaCarton();
    const matCarton = new THREE.MeshStandardMaterial({
      map: texturaCarton,
      roughness: 0.94,
      metalness: 0.0,
    });
    const matCartonOscuro = new THREE.MeshStandardMaterial({
      color: 0x7c4d25,
      roughness: 0.95,
    });
    const matPlasticoCeleste = new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.72,
      roughness: 0.18,
      metalness: 0.05,
      transmission: 0.25,
    });
    const matPlasticoBotella = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.82,
      roughness: 0.25,
    });
    const matTapitaAzul = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 });
    const matTapitaRoja = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
    const matTapitaVerde = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 });

    const crearPierna = (xOffset: number) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(xOffset, 0.85, 0);

      const tubo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 0.45, 20),
        matCartonOscuro,
      );
      tubo.position.y = -0.22;
      tubo.castShadow = true;
      legPivot.add(tubo);

      const rodilla = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.1, 20),
        matTapitaRoja,
      );
      rodilla.rotation.z = Math.PI / 2;
      rodilla.position.y = -0.45;
      legPivot.add(rodilla);

      const pie = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.62), matTapitaAzul);
      pie.position.set(0, -0.72, 0.1);
      pie.castShadow = true;
      legPivot.add(pie);

      return legPivot;
    };

    const leftLegPivot = crearPierna(-0.46);
    const rightLegPivot = crearPierna(0.46);
    robotGroup.add(leftLegPivot, rightLegPivot);

    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.55, 0);
    robotGroup.add(torsoGroup);

    const cajaCuerpo = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.35, 1.15), matCarton);
    cajaCuerpo.castShadow = true;
    cajaCuerpo.receiveShadow = true;
    torsoGroup.add(cajaCuerpo);

    const solapaIzq = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.35, 1.12), matCarton);
    solapaIzq.position.set(-0.75, 0.72, 0);
    solapaIzq.rotation.z = 0.35;
    torsoGroup.add(solapaIzq);

    const solapaDer = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.35, 1.12), matCarton);
    solapaDer.position.set(0.75, 0.72, 0);
    solapaDer.rotation.z = -0.35;
    torsoGroup.add(solapaDer);

    const solapaFrente = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.24), matCartonOscuro);
    solapaFrente.position.set(0, 0.69, 0.48);
    torsoGroup.add(solapaFrente);

    const cavidadBoca = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.56, 0.3),
      new THREE.MeshBasicMaterial({ color: 0x064e3b }),
    );
    cavidadBoca.position.set(0, -0.05, 0.46);
    torsoGroup.add(cavidadBoca);

    const marcoBoca = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.66, 0.08), matTapitaVerde);
    marcoBoca.position.set(0, -0.05, 0.56);
    torsoGroup.add(marcoBoca);

    const huecoInterior = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.52, 0.1),
      new THREE.MeshBasicMaterial({ color: 0x022c22 }),
    );
    huecoInterior.position.set(0, -0.05, 0.57);
    torsoGroup.add(huecoInterior);

    const jawPivot = new THREE.Group();
    jawPivot.position.set(0, -0.31, 0.61);
    const compuerta = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.5, 0.06), matCartonOscuro);
    compuerta.position.set(0, 0.25, 0);
    const manija = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b }),
    );
    manija.rotation.x = Math.PI / 2;
    manija.position.set(0, 0.36, 0.05);
    compuerta.add(manija);
    jawPivot.add(compuerta);
    torsoGroup.add(jawPivot);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.68, 0);
    robotGroup.add(headGroup);

    const cuelloCarton = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.28, 24),
      matCartonOscuro,
    );
    cuelloCarton.position.y = -0.36;
    headGroup.add(cuelloCarton);

    const cabezaBidon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.85), matPlasticoCeleste);
    cabezaBidon.castShadow = true;
    headGroup.add(cabezaBidon);

    const picoBidon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.28, 0.16, 24),
      matPlasticoBotella,
    );
    picoBidon.position.y = 0.45;
    headGroup.add(picoBidon);

    const tapaCabeza = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 0.14, 24),
      matTapitaVerde,
    );
    tapaCabeza.position.y = 0.56;
    headGroup.add(tapaCabeza);

    const antenaPalo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.036, 0.32, 12),
      matCartonOscuro,
    );
    antenaPalo.position.set(0.32, 0.52, 0);
    antenaPalo.rotation.z = -0.2;
    headGroup.add(antenaPalo);

    const antenaBola = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), matTapitaRoja);
    antenaBola.position.set(0.38, 0.68, 0);
    headGroup.add(antenaBola);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const crearOjo = (xPos: number) => {
      const ojoGroup = new THREE.Group();
      ojoGroup.position.set(xPos, 0.06, 0.43);

      const aro = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.06, 24),
        new THREE.MeshStandardMaterial({ color: 0xffffff }),
      );
      aro.rotation.x = Math.PI / 2;
      ojoGroup.add(aro);

      const led = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), eyeMat);
      led.position.z = 0.035;
      ojoGroup.add(led);

      return ojoGroup;
    };

    headGroup.add(crearOjo(-0.24), crearOjo(0.24));

    const crearBrazo = (lado: number) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(lado * 0.88, 1.98, 0);

      const hombro = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), matTapitaAzul);
      armPivot.add(hombro);

      const botellaBrazo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.17, 0.68, 20),
        matPlasticoBotella,
      );
      botellaBrazo.position.set(lado * 0.08, -0.36, 0);
      botellaBrazo.rotation.z = lado * -0.15;
      botellaBrazo.castShadow = true;
      armPivot.add(botellaBrazo);

      const mano = new THREE.Mesh(
        new THREE.TorusGeometry(0.13, 0.045, 12, 20, Math.PI * 1.4),
        matTapitaVerde,
      );
      mano.position.set(lado * 0.14, -0.76, 0.05);
      mano.rotation.z = lado * 0.5;
      armPivot.add(mano);

      return armPivot;
    };

    const leftArmPivot = crearBrazo(-1);
    const rightArmPivot = crearBrazo(1);
    robotGroup.add(leftArmPivot, rightArmPivot);

    sceneStateRef.current = {
      ...sceneStateRef.current,
      threeReady: true,
      scene,
      camera,
      renderer,
      robotGroup,
      headGroup,
      jawPivot,
      leftArmPivot,
      rightArmPivot,
      eyeMat,
    };

    const clock = new THREE.Clock();

    const animate = () => {
      if (!isMounted || !renderer) return;
      animationFrameId = requestAnimationFrame(animate);

      const dt = clock.getDelta();
      const elapsed = clock.getElapsedTime();
      const st = sceneStateRef.current;

      const { theta, phi, radius } = st.cameraOrbit;
      camera.position.x = radius * Math.sin(theta) * Math.cos(phi);
      camera.position.y = 1.45 + radius * Math.sin(phi);
      camera.position.z = radius * Math.cos(theta) * Math.cos(phi);
      camera.lookAt(0, 1.45, 0);

      let targetJawAngle = 0.08;
      let bodyBounceY = Math.sin(elapsed * 2.4) * 0.03;
      let headTiltZ = Math.sin(elapsed * 1.5) * 0.04;
      let leftArmZ = 0.12 + Math.sin(elapsed * 2.2) * 0.06;
      let rightArmZ = -0.12 - Math.sin(elapsed * 2.2) * 0.06;
      let leftArmX = 0;
      let rightArmX = 0;

      if (st.activeProjectile && st.eyeMat) {
        const proj = st.activeProjectile;
        proj.progress += dt * 2.3;

        const t = Math.min(proj.progress, 1);
        const startPos = proj.startPos;
        const endPos = new THREE.Vector3(0, 1.5, 0.58);

        proj.mesh.position.lerpVectors(startPos, endPos, t);
        proj.mesh.position.y += Math.sin(t * Math.PI) * 0.85;
        proj.mesh.rotation.x += dt * 8;
        proj.mesh.rotation.y += dt * 6;

        targetJawAngle = 1.25;
        headTiltZ = Math.sin(elapsed * 16) * 0.08;
        leftArmZ = 0.65;
        rightArmZ = -0.65;
        leftArmX = -0.5;
        rightArmX = -0.5;
        st.eyeMat.color.setHex(0xfbbf24);

        if (t >= 1) {
          scene.remove(proj.mesh);
          st.activeProjectile = null;
          st.estadoRobot = "chewing";
          st.chewTimer = 0.85;

          for (let i = 0; i < 18; i++) {
            const pGeo = new THREE.OctahedronGeometry(0.065, 0);
            const pMat = new THREE.MeshBasicMaterial({
              color: i % 2 === 0 ? 0x10b981 : 0xfacc15,
            });
            const pMesh = new THREE.Mesh(pGeo, pMat);
            pMesh.position.set(0, 1.55, 0.72);
            const vel = new THREE.Vector3(
              (Math.random() - 0.5) * 3.2,
              Math.random() * 2.6 + 0.8,
              Math.random() * 2.2 + 0.5,
            );
            scene.add(pMesh);
            st.particles.push({ mesh: pMesh, vel, life: 1.0 });
          }

          onDoneRef.current?.();
        }
      } else if (st.estadoRobot === "chewing" && st.eyeMat) {
        st.chewTimer -= dt;
        targetJawAngle = 0.15 + Math.abs(Math.sin(elapsed * 24)) * 0.65;
        bodyBounceY = Math.abs(Math.sin(elapsed * 18)) * 0.07;
        headTiltZ = Math.sin(elapsed * 20) * 0.12;
        st.eyeMat.color.setHex(0x34d399);

        if (st.chewTimer <= 0) {
          st.estadoRobot = "idle";
          st.eyeMat.color.setHex(0x10b981);
        }
      } else if (st.estadoRobot === "celebrating" && st.eyeMat) {
        st.celebrateTimer -= dt;
        bodyBounceY = Math.abs(Math.sin(elapsed * 10)) * 0.35;
        targetJawAngle = 0.85;
        leftArmZ = 2.4 + Math.sin(elapsed * 14) * 0.25;
        rightArmZ = -2.4 - Math.sin(elapsed * 14) * 0.25;
        st.eyeMat.color.setHex(0xfacc15);

        if (st.celebrateTimer <= 0) {
          st.estadoRobot = "idle";
          st.eyeMat.color.setHex(0x10b981);
        }
      }

      if (st.jawPivot && st.robotGroup && st.headGroup && st.leftArmPivot && st.rightArmPivot) {
        st.jawPivot.rotation.x += (targetJawAngle - st.jawPivot.rotation.x) * 0.22;
        st.robotGroup.position.y += (bodyBounceY - st.robotGroup.position.y) * 0.2;
        st.headGroup.rotation.z += (headTiltZ - st.headGroup.rotation.z) * 0.18;
        st.leftArmPivot.rotation.z += (leftArmZ - st.leftArmPivot.rotation.z) * 0.15;
        st.rightArmPivot.rotation.z += (rightArmZ - st.rightArmPivot.rotation.z) * 0.15;
        st.leftArmPivot.rotation.x += (leftArmX - st.leftArmPivot.rotation.x) * 0.15;
        st.rightArmPivot.rotation.x += (rightArmX - st.rightArmPivot.rotation.x) * 0.15;
      }

      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        p.life -= dt * 1.4;
        p.vel.y -= dt * 4.5;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += dt * 6;
        p.mesh.rotation.y += dt * 6;
        p.mesh.scale.setScalar(Math.max(0.01, p.life));

        if (p.life <= 0) {
          scene.remove(p.mesh);
          st.particles.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!containerRef.current || !sceneStateRef.current.renderer || !sceneStateRef.current.camera)
        return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      sceneStateRef.current.camera.aspect = w / h;
      sceneStateRef.current.camera.updateProjectionMatrix();
      sceneStateRef.current.renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      isMounted = false;
      window.removeEventListener("resize", handleResize);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (renderer) renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const st = sceneStateRef.current;
    if (!eventoAlimentar || !st.threeReady || !st.scene) return;

    if (st.activeProjectile) {
      st.scene.remove(st.activeProjectile.mesh);
    }

    let mesh: THREE.Object3D;
    if (eventoAlimentar.materialId === "tapita_pp") {
      const colorObj =
        COLORES_TAPITAS.find((c) => c.id === eventoAlimentar.colorId) ?? COLORES_TAPITAS[0];
      const capGroup = new THREE.Group();
      const cuerpoTapita = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.12, 24),
        new THREE.MeshStandardMaterial({ color: colorObj.threeHex, roughness: 0.35 }),
      );
      capGroup.add(cuerpoTapita);
      mesh = capGroup;
    } else {
      const bottleGroup = new THREE.Group();
      const cuerpo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.2, 0.62, 20),
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.85,
          roughness: 0.2,
        }),
      );
      const pico = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.14, 0.16, 16),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd }),
      );
      pico.position.y = 0.38;
      const tapa = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.07, 16),
        new THREE.MeshStandardMaterial({ color: 0x2563eb }),
      );
      tapa.position.y = 0.48;
      bottleGroup.add(cuerpo, pico, tapa);
      mesh = bottleGroup;
    }

    const startPos = new THREE.Vector3((Math.random() - 0.5) * 1.6, 0.75, 3.6);
    mesh.position.copy(startPos);
    mesh.castShadow = true;
    st.scene.add(mesh);

    st.activeProjectile = {
      mesh,
      startPos,
      progress: 0,
    };
  }, [eventoAlimentar]);

  useEffect(() => {
    if (celebrando && sceneStateRef.current.threeReady) {
      sceneStateRef.current.estadoRobot = "celebrating";
      sceneStateRef.current.celebrateTimer = 2.4;
    }
  }, [celebrando]);

  const handlePointerDown = (
    e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>,
  ) => {
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    sceneStateRef.current.cameraOrbit.isDragging = true;
    sceneStateRef.current.cameraOrbit.prevX = clientX;
    sceneStateRef.current.cameraOrbit.prevY = clientY;
  };

  const handlePointerMove = (
    e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>,
  ) => {
    const orbit = sceneStateRef.current.cameraOrbit;
    if (!orbit.isDragging) return;
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const deltaX = clientX - orbit.prevX;
    const deltaY = clientY - orbit.prevY;

    orbit.theta = Math.max(-1.1, Math.min(1.1, orbit.theta - deltaX * 0.008));
    orbit.phi = Math.max(0.02, Math.min(0.65, orbit.phi + deltaY * 0.006));
    orbit.prevX = clientX;
    orbit.prevY = clientY;
  };

  const handlePointerUp = () => {
    sceneStateRef.current.cameraOrbit.isDragging = false;
  };

  const resetVistaCamara = () => {
    sceneStateRef.current.cameraOrbit.theta = 0;
    sceneStateRef.current.cameraOrbit.phi = 0.18;
  };

  return (
    <div className="relative w-full h-[380px] sm:h-[440px] lg:h-[500px] rounded-3xl overflow-hidden border-2 border-emerald-200/80 bg-gradient-to-b from-emerald-50 to-teal-50/60 shadow-inner select-none">
      <div
        ref={containerRef}
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerUp}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      <div className="absolute top-3.5 left-3.5 bg-white/90 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-emerald-100 shadow-sm flex items-center gap-2.5 pointer-events-none">
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
        <div>
          <p className="text-xs font-black text-slate-800 leading-none">
            Karmi-Bot <span className="text-emerald-600 font-bold">3D</span>
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">
            Arrastrá para girarlo • ¡Listo para reciclar!
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={resetVistaCamara}
        title="Centrar vista del robot"
        className="absolute top-3.5 right-3.5 bg-white/90 hover:bg-white text-slate-700 p-2.5 rounded-xl border border-slate-200 shadow-sm transition-all cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
      </button>

      <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none">
        <div className="bg-amber-900/85 backdrop-blur-md text-amber-50 px-3.5 py-2 rounded-2xl border border-amber-700/60 shadow-md flex items-center gap-2">
          <span className="text-xs font-semibold">En la panza de cartón:</span>
          <span className="text-sm font-black text-amber-300 tabular-nums">
            {totalItemsEnPanza} {totalItemsEnPanza === 1 ? "residuo" : "residuos"}
          </span>
        </div>

        <div className="hidden sm:flex bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-emerald-100 text-[11px] font-semibold text-emerald-800">
          Cuerpo: Cartón Kraft • Cabeza: Bidón PET
        </div>
      </div>
    </div>
  );
}

function PanelAdminCanjes({
  puntoVerde,
  sonidoActivo,
}: {
  puntoVerde: string;
  sonidoActivo: boolean;
}) {
  const premios = useStore((s) => s.premios);
  const users = useStore((s) => s.users);

  const [entradaQR, setEntradaQR] = useState("");
  const [camaraActiva, setCamaraActiva] = useState(false);
  const [mensajeCamara, setMensajeCamara] = useState("");
  const [errorBusqueda, setErrorBusqueda] = useState("");
  const [buscandoAlumno, setBuscandoAlumno] = useState(false);
  const [canjeandoPremioId, setCanjeandoPremioId] = useState<string | null>(null);
  const [alumnoIdConsultado, setAlumnoIdConsultado] = useState<string | null>(null);
  const [ultimoCanjeExitoso, setUltimoCanjeExitoso] = useState<{
    premioNombre: string;
    costoPuntos: number;
    nuevoSaldo: number;
    alumnoNombre: string;
    codigoVoucher: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const alumnoConsultado: User | null = alumnoIdConsultado
    ? (() => {
        const u = users.find((x) => x.id === alumnoIdConsultado && x.rol === "alumno");
        if (!u) return null;
        const { password: _pw, ...pub } = u;
        return pub;
      })()
    : null;

  const extraerIdentificadorDeQR = (rawTexto: string) => {
    const limpio = rawTexto.trim();
    if (!limpio) return "";
    try {
      const parsed = JSON.parse(limpio) as Record<string, unknown>;
      return String(
        parsed.email ?? parsed.gmail ?? parsed.correo ?? parsed.gmailDestino ?? parsed.id ?? limpio,
      ).trim();
    } catch {
      return limpio;
    }
  };

  const buscarAlumno = async (rawTexto: string) => {
    const identificador = extraerIdentificadorDeQR(rawTexto);
    if (!identificador) {
      setErrorBusqueda("Escaneá o escribí el email del alumno.");
      setAlumnoIdConsultado(null);
      return;
    }

    setErrorBusqueda("");
    setUltimoCanjeExitoso(null);
    setBuscandoAlumno(true);

    try {
      const res = await buscarAlumnoPorEmail(identificador);
      if (!res.ok) {
        setErrorBusqueda(res.error);
        setAlumnoIdConsultado(null);
        toast.error(res.error);
        return;
      }

      setAlumnoIdConsultado(res.alumno.id);
      reproducirSonido("comer", sonidoActivo);
      toast.success(`Alumno encontrado: ${res.alumno.nombre}`);
    } finally {
      setBuscandoAlumno(false);
    }
  };

  const detenerCamara = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCamaraActiva(false);
  };

  const tickScanner = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (w && h) {
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, w, h);
          const img = ctx.getImageData(0, 0, w, h);
          const code = jsQR(img.data, w, h, { inversionAttempts: "dontInvert" });
          if (code?.data) {
            setEntradaQR(code.data);
            detenerCamara();
            void buscarAlumno(code.data);
            return;
          }
        }
      }
    }
    rafRef.current = requestAnimationFrame(tickScanner);
  };

  const iniciarCamaraQR = async () => {
    setMensajeCamara("");
    setErrorBusqueda("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setMensajeCamara("Tu navegador no soporta cámara. Ingresá el email del alumno abajo.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setCamaraActiva(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
        rafRef.current = requestAnimationFrame(tickScanner);
      }, 100);
    } catch {
      setMensajeCamara(
        "No se pudo acceder a la cámara. Podés ingresar directamente el email del alumno.",
      );
      setCamaraActiva(false);
    }
  };

  useEffect(() => {
    return () => detenerCamara();
  }, []);

  const handleCanjearPremio = async (premioId: string) => {
    if (!alumnoConsultado || canjeandoPremioId) return;
    setErrorBusqueda("");
    setCanjeandoPremioId(premioId);

    try {
      const res = await canjearPremioParaAlumno(alumnoConsultado.id, premioId, puntoVerde);
      if (!res.ok) {
        setErrorBusqueda(res.error);
        toast.error(res.error);
        return;
      }

      reproducirSonido("celebrar", sonidoActivo);
      triggerConfetti();
      setUltimoCanjeExitoso({
        premioNombre: res.ticket.premioNombre,
        costoPuntos: res.ticket.puntosGastados,
        nuevoSaldo: res.alumno.puntos,
        alumnoNombre: res.alumno.nombre,
        codigoVoucher: res.ticket.codigoVoucher,
      });
      toast.success(
        `Premio entregado a ${res.alumno.nombre}. Se descontaron ${res.ticket.puntosGastados} pts.`,
      );
    } finally {
      setCanjeandoPremioId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* COLUMNA IZQUIERDA (5 COLS): ESCÁNER / BUSCADOR DE ALUMNO */}
      <div className="lg:col-span-5 space-y-5">
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-lg shadow-slate-200/40 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 block">
                Panel de Entrega
              </span>
              <h2 className="text-lg font-black text-slate-900">Buscar o Escanear Alumno</h2>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <QrCode className="w-5 h-5" />
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Ingresá el email registrado del alumno o escaneá su código QR para consultar sus{" "}
            <strong>puntos</strong> y entregar un premio (se le descontarán los puntos al instante).
          </p>

          <div className="rounded-2xl overflow-hidden border-2 border-dashed border-emerald-200 bg-slate-900 relative min-h-[200px] flex flex-col items-center justify-center">
            <canvas ref={canvasRef} className="hidden" />
            {camaraActiva ? (
              <>
                <video ref={videoRef} playsInline muted className="w-full h-52 object-cover" />
                <div className="absolute inset-0 border-[28px] border-slate-950/45 pointer-events-none flex items-center justify-center">
                  <div className="w-36 h-36 border-2 border-emerald-400 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.15)]" />
                </div>
                <button
                  type="button"
                  onClick={detenerCamara}
                  className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow cursor-pointer"
                >
                  <CameraOff className="w-3.5 h-3.5" />
                  <span>Detener cámara</span>
                </button>
              </>
            ) : (
              <div className="p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                  <Camera className="w-6 h-6" />
                </div>
                <p className="text-xs text-slate-300 max-w-xs mx-auto">
                  Activá la cámara para leer el QR del alumno o buscá directamente por email abajo.
                </p>
                <button
                  type="button"
                  onClick={iniciarCamaraQR}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Abrir Cámara Escáner</span>
                </button>
              </div>
            )}
          </div>

          {mensajeCamara && (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
              {mensajeCamara}
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void buscarAlumno(entradaQR);
            }}
            className="space-y-2 pt-1"
          >
            <label className="text-xs font-bold text-slate-700 block">
              Email registrado o lectura QR del alumno:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={entradaQR}
                onChange={(e) => setEntradaQR(e.target.value)}
                placeholder="alumno@correo.com"
                className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
              />
              <button
                type="submit"
                disabled={buscandoAlumno}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>{buscandoAlumno ? "Buscando..." : "Consultar"}</span>
              </button>
            </div>
          </form>

          {errorBusqueda && (
            <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="font-semibold">{errorBusqueda}</p>
            </div>
          )}
        </div>
      </div>

      {/* COLUMNA DERECHA (7 COLS): PUNTOS DEL ALUMNO Y CATÁLOGO DE PREMIOS */}
      <div className="lg:col-span-7 space-y-5">
        {alumnoConsultado ? (
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-3xl p-5 sm:p-6 text-white shadow-lg shadow-emerald-200/70 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 text-white">
                <UserCheck className="w-3.5 h-3.5" /> Alumno Verificado
              </span>
              <h3 className="text-2xl font-black tracking-tight">{alumnoConsultado.nombre}</h3>
              <p className="text-xs text-emerald-100">
                {alumnoConsultado.email}
                {alumnoConsultado.escuela ? ` • ${alumnoConsultado.escuela}` : ""}
              </p>
            </div>

            <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl px-5 py-3 text-right">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100 block">
                Saldo Disponible
              </span>
              <span className="text-3xl font-black tabular-nums">{alumnoConsultado.puntos}</span>
              <span className="text-xs font-bold ml-1">pts</span>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-6 border border-dashed border-slate-300 text-center space-y-1.5">
            <p className="text-sm font-extrabold text-slate-700">
              Esperando búsqueda o lectura del alumno
            </p>
            <p className="text-xs text-slate-500">
              Una vez encontrado el alumno en la base de datos, verás su saldo actual y se
              habilitarán los premios que puede canjear.
            </p>
          </div>
        )}

        {ultimoCanjeExitoso && (
          <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs space-y-0.5">
                <p className="font-black text-emerald-950 text-sm">
                  ¡Premio entregado: {ultimoCanjeExitoso.premioNombre}! (
                  {ultimoCanjeExitoso.codigoVoucher})
                </p>
                <p className="text-emerald-800">
                  Se descontaron <strong>{ultimoCanjeExitoso.costoPuntos} pts</strong> a{" "}
                  <strong>{ultimoCanjeExitoso.alumnoNombre}</strong>. Nuevo saldo:{" "}
                  <strong>{ultimoCanjeExitoso.nuevoSaldo} pts</strong>.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-lg shadow-slate-200/40 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-amber-500" />
              <h3 className="text-base font-black text-slate-900">
                Catálogo de Premios del Punto Verde
              </h3>
            </div>
            <span className="text-xs font-bold text-slate-400">{premios.length} premios</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {premios.map((premio) => {
              const sinStock = premio.stock <= 0;
              const puedeCanjear =
                Boolean(alumnoConsultado) &&
                !sinStock &&
                (alumnoConsultado?.puntos ?? 0) >= premio.puntos;
              const faltanPuntos = alumnoConsultado
                ? Math.max(0, premio.puntos - alumnoConsultado.puntos)
                : null;

              return (
                <div
                  key={premio.id}
                  className={`rounded-2xl p-4 border-2 flex flex-col justify-between transition-all ${
                    puedeCanjear
                      ? "border-emerald-400 bg-emerald-50/40 shadow-sm"
                      : "border-slate-200 bg-slate-50/60"
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                        {premio.categoria ?? "Premio"} · Stock: {premio.stock}
                      </span>
                      <span className="text-sm font-black text-amber-600">{premio.puntos} pts</span>
                    </div>
                    <h4 className="text-sm font-black text-slate-900 leading-snug">
                      {premio.nombre}
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed">{premio.descripcion}</p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-200/70">
                    <button
                      type="button"
                      disabled={!puedeCanjear || canjeandoPremioId !== null}
                      onClick={() => void handleCanjearPremio(premio.id)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
                        puedeCanjear && canjeandoPremioId === null
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer"
                          : "bg-slate-200 text-slate-400 cursor-not-allowed"
                      }`}
                    >
                      <Award className="w-4 h-4" />
                      <span>
                        {canjeandoPremioId === premio.id
                          ? "Procesando..."
                          : sinStock
                            ? "Sin stock"
                            : !alumnoConsultado
                              ? "Consultá un alumno primero"
                              : puedeCanjear
                                ? `Entregar (-${premio.puntos} pts)`
                                : `Faltan ${faltanPuntos} pts`}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

interface TicketSesion {
  txId: string;
  puntoVerde: string;
  puntos: number;
  pesoGramos: number;
  co2Gramos: number;
  materialResumen: string;
  qrCodigo: string;
}

export function KarmiBotModule() {
  const user = useStore((s) => s.user);
  const [vistaActiva, setVistaActiva] = useState<"reciclaje" | "admin">("reciclaje");
  const [puntoVerde, setPuntoVerde] = useState(
    user?.escuela && PUNTOS_VERDES_ESCUELAS.includes(user.escuela)
      ? user.escuela
      : PUNTOS_VERDES_ESCUELAS[0],
  );
  const [materialSeleccionado, setMaterialSeleccionado] = useState<MaterialId>("tapita_pp");
  const [colorTapitaSeleccionado, setColorTapitaSeleccionado] = useState<ColorTapitaId>("azul");
  const [sonidoActivo, setSonidoActivo] = useState(true);

  const [cantidades, setCantidades] = useState<Record<MaterialId, number>>({
    tapita_pp: 0,
    botella_pet: 0,
  });

  const [tapitasPorColor, setTapitasPorColor] = useState<Record<ColorTapitaId, number>>({
    rojo: 0,
    azul: 0,
    verde: 0,
    amarillo: 0,
    blanco: 0,
  });

  const [eventoAlimentar, setEventoAlimentar] = useState<FeedEvent | null>(null);
  const [animandoIngreso, setAnimandoIngreso] = useState(false);

  const [modalReclamoAbierto, setModalReclamoAbierto] = useState(false);
  const [ticketActual, setTicketActual] = useState<TicketSesion | null>(null);
  const [emailAlumno, setEmailAlumno] = useState("");
  const [acreditadoDirecto, setAcreditadoDirecto] = useState(false);
  const [acreditandoPuntos, setAcreditandoPuntos] = useState(false);
  const [alumnoAcreditado, setAlumnoAcreditado] = useState<User | null>(null);
  const [errorEmail, setErrorEmail] = useState("");
  const [qrCopiado, setQrCopiado] = useState(false);

  const totalUnidades = cantidades.tapita_pp + cantidades.botella_pet;
  const totalPuntos = cantidades.tapita_pp * 5 + cantidades.botella_pet * 15;
  const totalPesoGramos = Math.round(cantidades.tapita_pp * 2.5 + cantidades.botella_pet * 28);
  const totalCo2Gramos = Math.round(cantidades.tapita_pp * 6 + cantidades.botella_pet * 45);

  const handleIngresarMaterial = () => {
    if (animandoIngreso) return;
    setAnimandoIngreso(true);

    reproducirSonido("lanzar", sonidoActivo);

    const payloadEvento: FeedEvent = {
      uid: Date.now() + Math.random(),
      materialId: materialSeleccionado,
      colorId: materialSeleccionado === "tapita_pp" ? colorTapitaSeleccionado : null,
    };

    setEventoAlimentar(payloadEvento);

    setTimeout(() => {
      reproducirSonido("comer", sonidoActivo);

      setCantidades((prev) => ({
        ...prev,
        [materialSeleccionado]: prev[materialSeleccionado] + 1,
      }));

      if (materialSeleccionado === "tapita_pp") {
        setTapitasPorColor((prev) => ({
          ...prev,
          [colorTapitaSeleccionado]: (prev[colorTapitaSeleccionado] || 0) + 1,
        }));
      }

      setAnimandoIngreso(false);
    }, 430);
  };

  const handleReclamarPuntos = () => {
    if (totalUnidades === 0) return;

    reproducirSonido("celebrar", sonidoActivo);

    const ahora = new Date();
    const txId = `KV-${ahora.getFullYear()}${String(ahora.getMonth() + 1).padStart(
      2,
      "0",
    )}${String(ahora.getDate()).padStart(2, "0")}-${Math.floor(100000 + Math.random() * 900000)}`;

    const partesMaterial: string[] = [];
    if (cantidades.tapita_pp > 0) partesMaterial.push(`${cantidades.tapita_pp}x Tapita PP`);
    if (cantidades.botella_pet > 0) partesMaterial.push(`${cantidades.botella_pet}x Botella PET`);
    const materialResumen = partesMaterial.join(" + ") || "Plástico reciclado";
    const exp = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const qrCodigo = JSON.stringify({
      app: "karmaverde",
      source: "karmibot",
      id: txId,
      material: materialResumen,
      mat: materialResumen,
      puntos: totalPuntos,
      pts: totalPuntos,
      pesoGramos: totalPesoGramos,
      puntoVerde,
      exp,
    });

    setTicketActual({
      txId,
      puntoVerde,
      puntos: totalPuntos,
      pesoGramos: totalPesoGramos,
      co2Gramos: totalCo2Gramos,
      materialResumen,
      qrCodigo,
    });
    setAcreditadoDirecto(false);
    setAlumnoAcreditado(null);
    setErrorEmail("");
    setEmailAlumno("");
    setQrCopiado(false);
    setModalReclamoAbierto(true);
  };

  const handleAcreditarDirecto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketActual || acreditandoPuntos) return;

    const emailLimpio = emailAlumno.trim().toLowerCase();
    if (!emailLimpio || !emailLimpio.includes("@")) {
      setErrorEmail("Alumno no encontrado en Karma Verde.");
      return;
    }

    setAcreditandoPuntos(true);
    try {
      const res = await acreditarPuntosPorEmail({
        email: emailLimpio,
        puntos: ticketActual.puntos,
        pesoGramos: ticketActual.pesoGramos,
        puntoVerde: ticketActual.puntoVerde,
        tipoPlastico: cantidades.botella_pet >= cantidades.tapita_pp ? "PET" : "PEAD",
      });

      if (!res.ok) {
        setErrorEmail(res.error);
        toast.error(res.error);
        return;
      }

      marcarUsado(ticketActual.txId);
      setErrorEmail("");
      setAlumnoAcreditado(res.alumno);
      setAcreditadoDirecto(true);
      triggerConfetti();
      toast.success(`¡+${ticketActual.puntos} pts cargados al perfil de ${res.alumno.nombre}!`);
    } finally {
      setAcreditandoPuntos(false);
    }
  };

  const reiniciarParaSiguienteAlumno = () => {
    setCantidades({ tapita_pp: 0, botella_pet: 0 });
    setTapitasPorColor({ rojo: 0, azul: 0, verde: 0, amarillo: 0, blanco: 0 });
    setModalReclamoAbierto(false);
    setTicketActual(null);
    setEmailAlumno("");
    setAcreditadoDirecto(false);
    setAlumnoAcreditado(null);
    setErrorEmail("");
    setQrCopiado(false);
  };

  const matActivoObj = MATERIALES_CONFIG.find((m) => m.id === materialSeleccionado);
  const colActivoObj = COLORES_TAPITAS.find((c) => c.id === colorTapitaSeleccionado);

  return (
    <div className="space-y-5">
      {/* Encabezado del Módulo Karmi-Bot 3D */}
      <div className="rounded-3xl bg-white border border-emerald-200/80 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-md shadow-emerald-200">
            <Recycle className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black tracking-tight text-slate-900">
                Karmi-Bot <span className="text-emerald-600">3D</span>
              </h1>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                Punto Verde
              </span>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
              <School className="w-3.5 h-3.5 text-emerald-600" />
              <span>Acreditación de puntos y entrega de premios</span>
            </p>
          </div>
        </div>

        <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200/80">
          <button
            type="button"
            onClick={() => setVistaActiva("reciclaje")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
              vistaActiva === "reciclaje"
                ? "bg-white text-emerald-700 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Recycle className="w-3.5 h-3.5" />
            <span>Recepción 3D</span>
          </button>
          <button
            type="button"
            onClick={() => setVistaActiva("admin")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
              vistaActiva === "admin"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin • Canje Premios</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
            <span className="text-xs font-medium text-slate-500 hidden sm:inline">Punto:</span>
            <select
              value={puntoVerde}
              onChange={(e) => setPuntoVerde(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
            >
              {PUNTOS_VERDES_ESCUELAS.map((esc) => (
                <option key={esc} value={esc}>
                  {esc}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setSonidoActivo(!sonidoActivo)}
            title={sonidoActivo ? "Silenciar efectos" : "Activar efectos de sonido"}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
          >
            {sonidoActivo ? (
              <Volume2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {vistaActiva === "admin" ? (
        <PanelAdminCanjes puntoVerde={puntoVerde} sonidoActivo={sonidoActivo} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <RobotReciclado3D
              eventoAlimentar={eventoAlimentar}
              celebrando={modalReclamoAbierto}
              totalItemsEnPanza={totalUnidades}
            />

            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white rounded-2xl p-3.5 border border-emerald-100 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase text-slate-400 block">
                    Karma Points
                  </span>
                  <span className="text-2xl font-black text-emerald-600 tabular-nums">
                    {totalPuntos}
                  </span>
                </div>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <Sparkles className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white rounded-2xl p-3.5 border border-amber-100 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase text-slate-400 block">
                    Material
                  </span>
                  <span className="text-xl font-extrabold text-amber-800 tabular-nums">
                    {totalPesoGramos} g
                  </span>
                </div>
                <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center text-amber-700">
                  <Recycle className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white rounded-2xl p-3.5 border border-teal-100 shadow-sm flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase text-slate-400 block">
                    CO₂ Evitado
                  </span>
                  <span className="text-xl font-extrabold text-teal-700 tabular-nums">
                    {totalCo2Gramos} g
                  </span>
                </div>
                <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600">
                  <Leaf className="w-5 h-5" />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-lg shadow-slate-200/40 space-y-5">
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                    1. Elegí qué vas a reciclar
                  </span>
                  <span className="text-xs font-bold text-slate-400">
                    +{matActivoObj?.puntos} pts c/u
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {MATERIALES_CONFIG.map((mat) => {
                    const seleccionado = materialSeleccionado === mat.id;
                    const cantEnSesion = cantidades[mat.id] || 0;
                    return (
                      <button
                        key={mat.id}
                        type="button"
                        onClick={() => setMaterialSeleccionado(mat.id)}
                        className={`relative p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                          seleccionado
                            ? "border-emerald-500 bg-emerald-50/70 shadow-sm"
                            : "border-slate-200 bg-white hover:border-emerald-300"
                        }`}
                      >
                        {cantEnSesion > 0 && (
                          <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center shadow">
                            {cantEnSesion}
                          </span>
                        )}
                        <span className="text-xs font-black text-slate-900 leading-tight block">
                          {mat.nombre}
                        </span>
                        <span
                          className={`mt-2 inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border w-fit ${mat.badgeClass}`}
                        >
                          +{mat.puntos} pts
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {materialSeleccionado === "tapita_pp" && (
                <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-3.5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-amber-950">2. Color de la tapita:</span>
                    <span className="text-xs font-extrabold text-emerald-700">
                      Tapita {colActivoObj?.nombre}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    {COLORES_TAPITAS.map((col) => {
                      const activo = colorTapitaSeleccionado === col.id;
                      const countColor = tapitasPorColor[col.id] || 0;
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => setColorTapitaSeleccionado(col.id)}
                          className={`relative flex-1 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                            col.border ? "border border-slate-300" : ""
                          } ${
                            activo
                              ? `scale-105 ring-2 ring-offset-2 ${col.ring} shadow-md`
                              : "opacity-85 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: col.hex }}
                          title={`Tapita ${col.nombre}`}
                        >
                          {countColor > 0 && (
                            <span
                              className={`text-xs font-black ${
                                col.id === "blanco" || col.id === "amarillo"
                                  ? "text-slate-900"
                                  : "text-white"
                              }`}
                            >
                              {countColor}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleIngresarMaterial}
                disabled={animandoIngreso}
                className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.98] disabled:opacity-75 text-white font-black text-base shadow-lg shadow-emerald-200 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
              >
                <Plus className="w-5 h-5 stroke-[3]" />
                <span>
                  {materialSeleccionado === "tapita_pp"
                    ? `Ingresar Tapita ${colActivoObj?.nombre}`
                    : `Ingresar ${matActivoObj?.nombre}`}
                </span>
              </button>

              <div className="border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Acumulado en esta sesión
                  </span>
                  {totalUnidades > 0 && (
                    <button
                      type="button"
                      onClick={reiniciarParaSiguienteAlumno}
                      className="text-xs font-bold text-rose-500 hover:text-rose-700 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Vaciar</span>
                    </button>
                  )}
                </div>

                {totalUnidades === 0 ? (
                  <div className="bg-slate-50 rounded-2xl p-4 text-center border border-dashed border-slate-200">
                    <p className="text-xs font-medium text-slate-500">
                      Tocá <strong>&quot;Ingresar&quot;</strong> para darle de comer a Karmi-Bot y
                      sumar puntos.
                    </p>
                  </div>
                ) : (
                  <div className="bg-slate-50 rounded-2xl p-3.5 space-y-2 border border-slate-200/70">
                    {MATERIALES_CONFIG.map((mat) => {
                      const cant = cantidades[mat.id];
                      if (!cant) return null;
                      return (
                        <div key={mat.id} className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-slate-700">
                            {cant}x {mat.nombre}
                          </span>
                          <span className="font-extrabold text-emerald-600">
                            +{cant * mat.puntos} pts
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleReclamarPuntos}
                disabled={totalUnidades === 0}
                className="w-full py-4 px-6 rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-slate-950 font-black text-base shadow-lg shadow-amber-200/80 flex items-center justify-center gap-2.5 active:scale-[0.98] transition-all cursor-pointer"
              >
                <Award className="w-5 h-5" />
                <span>Reclamar {totalPuntos} Karma Points</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {modalReclamoAbierto && ticketActual && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border-2 border-emerald-500 shadow-2xl space-y-5 my-auto">
            <div className="flex items-start justify-between border-b border-dashed border-slate-200 pb-4">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ¡Reciclaje Completado!
                </span>
                <h2 className="text-xl font-black text-slate-900 mt-1">{ticketActual.txId}</h2>
                <p className="text-xs text-slate-500">{ticketActual.puntoVerde}</p>
              </div>
              <div className="text-right bg-emerald-50 px-3 py-2 rounded-2xl border border-emerald-100">
                <span className="text-2xl font-black text-emerald-600 block leading-none">
                  +{ticketActual.puntos}
                </span>
                <span className="text-[10px] font-extrabold uppercase text-emerald-800">
                  Puntos
                </span>
              </div>
            </div>

            {!acreditadoDirecto && (
              <div className="rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/60 p-4 text-center space-y-3">
                <div className="flex items-center justify-center gap-1.5 text-xs font-black text-emerald-900">
                  <QrCode className="w-4 h-4 text-emerald-600" />
                  <span>QR del Robot para el Alumno</span>
                </div>
                <div className="inline-flex rounded-2xl bg-white p-3 shadow-sm border border-emerald-100">
                  <QRCodeSVG value={ticketActual.qrCodigo} size={168} level="M" />
                </div>
                <p className="text-[11px] text-emerald-900/80 leading-snug">
                  El alumno debe escanear este QR desde su cuenta (
                  <strong>Alumnos → Escanear QR del Robot</strong>) para sumar{" "}
                  <strong>+{ticketActual.puntos} pts</strong> ({ticketActual.materialResumen}).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(ticketActual.qrCodigo);
                    setQrCopiado(true);
                    toast.success("Código QR del robot copiado");
                    setTimeout(() => setQrCopiado(false), 2500);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                >
                  {qrCopiado ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>¡Código QR copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar código QR del Robot</span>
                    </>
                  )}
                </button>
              </div>
            )}

            <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200">
              {!acreditadoDirecto ? (
                <form onSubmit={(e) => void handleAcreditarDirecto(e)} className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    <span>Acreditá directo en el perfil del alumno registrado:</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      placeholder="alumno@correo.com"
                      value={emailAlumno}
                      onChange={(e) => {
                        setEmailAlumno(e.target.value);
                        if (errorEmail) setErrorEmail("");
                      }}
                      className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={acreditandoPuntos}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                    >
                      {acreditandoPuntos ? "Cargando..." : "Acreditar"}
                    </button>
                  </div>
                  {errorEmail && (
                    <div className="flex items-start gap-1.5 text-[11px] font-semibold text-rose-600 pt-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{errorEmail}</span>
                    </div>
                  )}
                </form>
              ) : (
                <div className="flex items-start gap-2.5 text-emerald-800 text-xs py-1">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-extrabold">
                      ¡Puntos acreditados a {alumnoAcreditado?.nombre}!
                    </p>
                    <p className="text-[11px] text-emerald-700">
                      Cuenta: <strong>{alumnoAcreditado?.email}</strong> • Saldo acumulado:{" "}
                      <strong>{alumnoAcreditado?.puntos} pts</strong>
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              {!acreditadoDirecto && (
                <button
                  type="button"
                  onClick={() => setModalReclamoAbierto(false)}
                  className="px-4 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm cursor-pointer"
                >
                  Volver
                </button>
              )}
              <button
                type="button"
                onClick={reiniciarParaSiguienteAlumno}
                className="flex-1 py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Siguiente Alumno</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
