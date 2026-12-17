import React, { useState, useEffect, useRef } from 'react';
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
  AlertCircle
} from 'lucide-react';

// ============================================================================
// CONFIGURACIÓN DE MATERIALES Y PUNTUACIÓN (KARMA POINTS)
// ============================================================================
const MATERIALES_CONFIG = [
  {
    id: 'tapita_pp',
    nombre: 'Tapita Plástica',
    subtitulo: 'Polipropileno (PP)',
    puntos: 5,
    pesoGramos: 2.5,
    co2Gramos: 6,
    tieneColores: true,
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  {
    id: 'botella_pet',
    nombre: 'Botella PET',
    subtitulo: 'Plástico aplastado',
    puntos: 15,
    pesoGramos: 28,
    co2Gramos: 45,
    tieneColores: false,
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
  },
];

const COLORES_TAPITAS = [
  { id: 'rojo', nombre: 'Roja', hex: '#EF4444', threeHex: 0xef4444, ring: 'ring-red-400' },
  { id: 'azul', nombre: 'Azul', hex: '#3B82F6', threeHex: 0x3b82f6, ring: 'ring-blue-400' },
  { id: 'verde', nombre: 'Verde', hex: '#10B981', threeHex: 0x10b981, ring: 'ring-emerald-400' },
  { id: 'amarillo', nombre: 'Amarilla', hex: '#F59E0B', threeHex: 0xf59e0b, ring: 'ring-amber-400' },
  { id: 'blanco', nombre: 'Blanca', hex: '#F8FAFC', threeHex: 0xf8fafc, ring: 'ring-slate-300', border: true },
];

const PUNTOS_VERDES_ESCUELAS = [
  'E.E.S.T. N° 3 - Malvinas Argentinas',
  'E.E.S.T. N° 1 - Grand Bourg',
  'E.E.S. N° 14 - Los Polvorines',
  'Punto Verde Central - Tortuguitas',
];

// ============================================================================
// CATÁLOGO DE PREMIOS PARA CANJE EN CENTROS DE RECICLADO
// ============================================================================
const CATALOGO_PREMIOS = [
  {
    id: 'premio_lapicera_eco',
    nombre: 'Lapicera Ecológica de Cartón',
    descripcion: 'Birome biodegradable hecha con cartón reciclado.',
    costoPuntos: 30,
    categoria: 'Útiles Escolares',
    stock: 25,
  },
  {
    id: 'premio_cuaderno_a5',
    nombre: 'Cuaderno A5 Hojas Recicladas',
    descripcion: '80 hojas rayadas 100% fibra reciclada.',
    costoPuntos: 80,
    categoria: 'Útiles Escolares',
    stock: 15,
  },
  {
    id: 'premio_botella_deportiva',
    nombre: 'Botella Reutilizable Karma Verde',
    descripcion: 'Botella térmica libre de BPA de 600 ml.',
    costoPuntos: 150,
    categoria: 'Eco-Vida',
    stock: 10,
  },
  {
    id: 'premio_kit_geometria',
    nombre: 'Set de Geometría Reciclado',
    descripcion: 'Regla, escuadra y transportador en plástico recuperado.',
    costoPuntos: 120,
    categoria: 'Útiles Escolares',
    stock: 12,
  },
  {
    id: 'premio_plantin_nativo',
    nombre: 'Maceta Biodegradable + Plantín',
    descripcion: 'Especie nativa para huerta escolar o casa.',
    costoPuntos: 60,
    categoria: 'Naturaleza',
    stock: 20,
  },
  {
    id: 'premio_mochila_tela',
    nombre: 'Mochila / Bolsa Tote de Lienzo',
    descripcion: 'Bolsa reforzada estampada Karma Verde.',
    costoPuntos: 220,
    categoria: 'Eco-Vida',
    stock: 6,
  },
];

// ============================================================================
// GENERADOR DE CÓDIGO QR SVG DETERMINÍSTICO + API FALLBACK
// ============================================================================
const QRCodeDisplay = ({ payloadString, size = 180 }) => {
  const [imgError, setImgError] = useState(false);

  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(
    payloadString
  )}&bgcolor=ffffff&color=064e3b&margin=8`;

  const generateFallbackMatrix = (str) => {
    const gridSize = 21;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    const matrix = [];
    for (let r = 0; r < gridSize; r++) {
      const row = [];
      for (let c = 0; c < gridSize; c++) {
        const isTopLeft = r < 7 && c < 7;
        const isTopRight = r < 7 && c >= gridSize - 7;
        const isBottomLeft = r >= gridSize - 7 && c < 7;

        if (isTopLeft || isTopRight || isBottomLeft) {
          const lr = isBottomLeft ? r - (gridSize - 7) : r;
          const lc = isTopRight ? c - (gridSize - 7) : c;
          const isBorder = lr === 0 || lr === 6 || lc === 0 || lc === 6;
          const isCenter = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
          row.push(isBorder || isCenter);
        } else {
          const seed = Math.abs(Math.sin(hash + r * 31 + c * 17));
          row.push(seed > 0.48);
        }
      }
      matrix.push(row);
    }
    return matrix;
  };

  if (!imgError) {
    return (
      <div className="bg-white p-3 rounded-2xl border-2 border-emerald-100 shadow-inner inline-flex flex-col items-center">
        <img
          src={qrApiUrl}
          alt="Código QR Karma Verde"
          width={size}
          height={size}
          onError={() => setImgError(true)}
          className="rounded-lg"
        />
      </div>
    );
  }

  const matrix = generateFallbackMatrix(payloadString);
  return (
    <div className="bg-white p-3 rounded-2xl border-2 border-emerald-100 shadow-inner inline-flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${matrix.length} ${matrix.length}`}>
        <rect width="100%" height="100%" fill="#ffffff" />
        {matrix.map((row, rIdx) =>
          row.map((cell, cIdx) =>
            cell ? <rect key={`${rIdx}-${cIdx}`} x={cIdx} y={rIdx} width={1} height={1} fill="#064e3b" /> : null
          )
        )}
      </svg>
    </div>
  );
};

// ============================================================================
// TEXTURAS PROCEDURALES PARA EL ROBOT RECICLADO (CARTÓN KRAFT + SÍMBOLO)
// ============================================================================
function crearTexturaCarton(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Fondo cartón kraft corrugado más marcado y cálido
  ctx.fillStyle = '#B88655';
  ctx.fillRect(0, 0, 512, 512);

  // Ondas / canales pronunciados del cartón corrugado
  for (let y = 0; y < 512; y += 5) {
    ctx.strokeStyle = y % 10 === 0 ? 'rgba(92, 58, 28, 0.28)' : 'rgba(224, 184, 136, 0.22)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Motas de fibra reciclada y celulosa
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(78, 48, 22, 0.22)' : 'rgba(238, 206, 162, 0.22)';
    ctx.fillRect(x, y, 2.5, 2);
  }

  // Línea central de unión de solapas de caja de cartón
  ctx.strokeStyle = 'rgba(72, 42, 18, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();

  // Cinta de embalaje kraft/marrón adhesiva en los bordes y centro
  ctx.fillStyle = 'rgba(196, 148, 88, 0.78)';
  ctx.fillRect(0, 18, 512, 38);
  ctx.fillRect(0, 456, 512, 38);
  ctx.fillRect(236, 0, 40, 512);

  // Sello verde de reciclaje en el costado/frente
  ctx.save();
  ctx.translate(415, 115);
  ctx.strokeStyle = '#15803D';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#15803D';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('♻', 0, 2);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// ============================================================================
// EFECTOS DE SONIDO SINTÉTICOS (WEB AUDIO API - SIN ARCHIVOS EXTERNOS)
// ============================================================================
function reproducirSonido(tipo, habilitado) {
  if (!habilitado) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (tipo === 'lanzar') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.18);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (tipo === 'comer') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.setValueAtTime(260, now + 0.08);
      osc.frequency.setValueAtTime(420, now + 0.16);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (tipo === 'celebrar') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      osc.frequency.setValueAtTime(1046.5, now + 0.3);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.55);
    }
  } catch (e) {
    // Ignorar si el navegador bloquea audio antes de interacción
  }
}

// ============================================================================
// ESCENA 3D INTERACTIVA: ROBOT RECICLADO ("KARMI-BOT")
// ============================================================================
const RobotReciclado3D = ({
  eventoAlimentar,
  celebrando,
  totalItemsEnPanza,
  onAnimacionCompletada,
}) => {
  const containerRef = useRef(null);
  const sceneStateRef = useRef({
    threeReady: false,
    robotGroup: null,
    headGroup: null,
    jawPivot: null,
    leftArmPivot: null,
    rightArmPivot: null,
    leftLegPivot: null,
    rightLegPivot: null,
    eyeLeft: null,
    eyeRight: null,
    eyeMat: null,
    bellyItemsGroup: null,
    activeProjectile: null,
    particles: [],
    chewTimer: 0,
    celebrateTimer: 0,
    estadoRobot: 'idle',
    cameraOrbit: { theta: 0, phi: 0.18, radius: 6.2, isDragging: false, prevX: 0, prevY: 0 },
  });

  useEffect(() => {
    let animationFrameId;
    let renderer;
    let scene;
    let camera;
    let isMounted = true;

    const initThreeScene = () => {
      if (!isMounted || !containerRef.current || !window.THREE) return;
      const THREE = window.THREE;
      const container = containerRef.current;
      const width = container.clientWidth || 600;
      const height = container.clientHeight || 460;

      scene = new THREE.Scene();
      scene.background = new THREE.Color(0xecfdf5);
      scene.fog = new THREE.FogExp2(0xecfdf5, 0.045);

      camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, 1.9, 6.2);
      camera.lookAt(0, 1.35, 0);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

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

      // ======================================================================
      // CONSTRUCCIÓN DEL ROBOT RECICLADO ("KARMI-BOT")
      // ======================================================================
      const robotGroup = new THREE.Group();
      scene.add(robotGroup);

      const texturaCarton = crearTexturaCarton(THREE);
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

      const crearPierna = (xOffset) => {
        const legPivot = new THREE.Group();
        legPivot.position.set(xOffset, 0.85, 0);

        const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.45, 20), matCartonOscuro);
        tubo.position.y = -0.22;
        tubo.castShadow = true;
        legPivot.add(tubo);

        const rodilla = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 20), matTapitaRoja);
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
        new THREE.MeshBasicMaterial({ color: 0x064e3b })
      );
      cavidadBoca.position.set(0, -0.05, 0.46);
      torsoGroup.add(cavidadBoca);

      const marcoBoca = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.66, 0.08), matTapitaVerde);
      marcoBoca.position.set(0, -0.05, 0.56);
      torsoGroup.add(marcoBoca);

      const huecoInterior = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.52, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x022c22 })
      );
      huecoInterior.position.set(0, -0.05, 0.57);
      torsoGroup.add(huecoInterior);

      const jawPivot = new THREE.Group();
      jawPivot.position.set(0, -0.31, 0.61);
      const compuerta = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.5, 0.06), matCartonOscuro);
      compuerta.position.set(0, 0.25, 0);
      const manija = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b })
      );
      manija.rotation.x = Math.PI / 2;
      manija.position.set(0, 0.36, 0.05);
      compuerta.add(manija);
      jawPivot.add(compuerta);
      torsoGroup.add(jawPivot);

      const bellyItemsGroup = new THREE.Group();
      bellyItemsGroup.position.set(0, -0.15, 0.52);
      torsoGroup.add(bellyItemsGroup);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 2.68, 0);
      robotGroup.add(headGroup);

      const cuelloCarton = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.28, 24), matCartonOscuro);
      cuelloCarton.position.y = -0.36;
      headGroup.add(cuelloCarton);

      const cabezaBidon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.85), matPlasticoCeleste);
      cabezaBidon.castShadow = true;
      headGroup.add(cabezaBidon);

      const picoBidon = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.16, 24), matPlasticoBotella);
      picoBidon.position.y = 0.45;
      headGroup.add(picoBidon);

      const tapaCabeza = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.14, 24), matTapitaVerde);
      tapaCabeza.position.y = 0.56;
      headGroup.add(tapaCabeza);

      const antenaPalo = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.32, 12), matCartonOscuro);
      antenaPalo.position.set(0.32, 0.52, 0);
      antenaPalo.rotation.z = -0.2;
      headGroup.add(antenaPalo);

      const antenaBola = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), matTapitaRoja);
      antenaBola.position.set(0.38, 0.68, 0);
      headGroup.add(antenaBola);

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
      const crearOjo = (xPos) => {
        const ojoGroup = new THREE.Group();
        ojoGroup.position.set(xPos, 0.06, 0.43);

        const aro = new THREE.Mesh(
          new THREE.CylinderGeometry(0.17, 0.17, 0.06, 24),
          new THREE.MeshStandardMaterial({ color: 0xffffff })
        );
        aro.rotation.x = Math.PI / 2;
        ojoGroup.add(aro);

        const led = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), eyeMat);
        led.position.z = 0.035;
        ojoGroup.add(led);

        return ojoGroup;
      };

      const eyeLeft = crearOjo(-0.24);
      const eyeRight = crearOjo(0.24);
      headGroup.add(eyeLeft, eyeRight);

      const crearBrazo = (lado) => {
        const armPivot = new THREE.Group();
        armPivot.position.set(lado * 0.88, 1.98, 0);

        const hombro = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), matTapitaAzul);
        armPivot.add(hombro);

        const botellaBrazo = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.17, 0.68, 20),
          matPlasticoBotella
        );
        botellaBrazo.position.set(lado * 0.08, -0.36, 0);
        botellaBrazo.rotation.z = lado * -0.15;
        botellaBrazo.castShadow = true;
        armPivot.add(botellaBrazo);

        const mano = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 12, 20, Math.PI * 1.4), matTapitaVerde);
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
        leftLegPivot,
        rightLegPivot,
        eyeLeft,
        eyeRight,
        eyeMat,
        bellyItemsGroup,
      };

      const clock = new THREE.Clock();

      const animate = () => {
        if (!isMounted) return;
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

        if (st.activeProjectile) {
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
            st.estadoRobot = 'chewing';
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
                Math.random() * 2.2 + 0.5
              );
              scene.add(pMesh);
              st.particles.push({ mesh: pMesh, vel, life: 1.0 });
            }

            if (onAnimacionCompletada) {
              onAnimacionCompletada();
            }
          }
        } else if (st.estadoRobot === 'chewing') {
          st.chewTimer -= dt;
          targetJawAngle = 0.15 + Math.abs(Math.sin(elapsed * 24)) * 0.65;
          bodyBounceY = Math.abs(Math.sin(elapsed * 18)) * 0.07;
          headTiltZ = Math.sin(elapsed * 20) * 0.12;
          st.eyeMat.color.setHex(0x34d399);

          if (st.chewTimer <= 0) {
            st.estadoRobot = 'idle';
            st.eyeMat.color.setHex(0x10b981);
          }
        } else if (st.estadoRobot === 'celebrating') {
          st.celebrateTimer -= dt;
          bodyBounceY = Math.abs(Math.sin(elapsed * 10)) * 0.35;
          targetJawAngle = 0.85;
          leftArmZ = 2.4 + Math.sin(elapsed * 14) * 0.25;
          rightArmZ = -2.4 - Math.sin(elapsed * 14) * 0.25;
          st.eyeMat.color.setHex(0xfacc15);

          if (st.celebrateTimer <= 0) {
            st.estadoRobot = 'idle';
            st.eyeMat.color.setHex(0x10b981);
          }
        }

        st.jawPivot.rotation.x += (targetJawAngle - st.jawPivot.rotation.x) * 0.22;
        st.robotGroup.position.y += (bodyBounceY - st.robotGroup.position.y) * 0.2;
        st.headGroup.rotation.z += (headTiltZ - st.headGroup.rotation.z) * 0.18;
        st.leftArmPivot.rotation.z += (leftArmZ - st.leftArmPivot.rotation.z) * 0.15;
        st.rightArmPivot.rotation.z += (rightArmZ - st.rightArmPivot.rotation.z) * 0.15;
        st.leftArmPivot.rotation.x += (leftArmX - st.leftArmPivot.rotation.x) * 0.15;
        st.rightArmPivot.rotation.x += (rightArmX - st.rightArmPivot.rotation.x) * 0.15;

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
    };

    if (window.THREE) {
      initThreeScene();
    } else {
      const existingScript = document.getElementById('threejs-cdn-script');
      if (existingScript) {
        existingScript.addEventListener('load', initThreeScene);
      } else {
        const script = document.createElement('script');
        script.id = 'threejs-cdn-script';
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
        script.async = true;
        script.onload = initThreeScene;
        document.head.appendChild(script);
      }
    }

    const handleResize = () => {
      if (!containerRef.current || !sceneStateRef.current.renderer || !sceneStateRef.current.camera) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      sceneStateRef.current.camera.aspect = w / h;
      sceneStateRef.current.camera.updateProjectionMatrix();
      sceneStateRef.current.renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      isMounted = false;
      window.removeEventListener('resize', handleResize);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (renderer) renderer.dispose();
    };
  }, []);

  useEffect(() => {
    if (!eventoAlimentar || !sceneStateRef.current.threeReady || !window.THREE) return;
    const THREE = window.THREE;
    const st = sceneStateRef.current;

    if (st.activeProjectile) {
      st.scene.remove(st.activeProjectile.mesh);
    }

    let mesh;
    if (eventoAlimentar.materialId === 'tapita_pp') {
      const colorObj = COLORES_TAPITAS.find((c) => c.id === eventoAlimentar.colorId) || COLORES_TAPITAS[0];
      const capGroup = new THREE.Group();
      const cuerpoTapita = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.12, 24),
        new THREE.MeshStandardMaterial({ color: colorObj.threeHex, roughness: 0.35 })
      );
      capGroup.add(cuerpoTapita);
      mesh = capGroup;
    } else if (eventoAlimentar.materialId === 'botella_pet') {
      const bottleGroup = new THREE.Group();
      const cuerpo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.2, 0.62, 20),
        new THREE.MeshStandardMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.85,
          roughness: 0.2,
        })
      );
      const pico = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.14, 0.16, 16),
        new THREE.MeshStandardMaterial({ color: 0xbae6fd })
      );
      pico.position.y = 0.38;
      const tapa = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.07, 16),
        new THREE.MeshStandardMaterial({ color: 0x2563eb })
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
      sceneStateRef.current.estadoRobot = 'celebrating';
      sceneStateRef.current.celebrateTimer = 2.4;
    }
  }, [celebrando]);

  const handlePointerDown = (e) => {
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    sceneStateRef.current.cameraOrbit.isDragging = true;
    sceneStateRef.current.cameraOrbit.prevX = clientX;
    sceneStateRef.current.cameraOrbit.prevY = clientY;
  };

  const handlePointerMove = (e) => {
    const orbit = sceneStateRef.current.cameraOrbit;
    if (!orbit.isDragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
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
    <div className="relative w-full h-[400px] sm:h-[470px] lg:h-[520px] rounded-3xl overflow-hidden border-2 border-emerald-200/80 bg-gradient-to-b from-emerald-50 to-teal-50/60 shadow-inner select-none">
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
            {totalItemsEnPanza} {totalItemsEnPanza === 1 ? 'residuo' : 'residuos'}
          </span>
        </div>

        <div className="hidden sm:flex bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-emerald-100 text-[11px] font-semibold text-emerald-800">
          Cuerpo: Cartón Kraft • Cabeza: Bidón PET
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// PANEL ADMINISTRADOR: ESCANEO DE QR DEL ALUMNO Y CANJE DE PREMIOS
// ============================================================================
const PanelAdminCanjes = ({ puntoVerde, sonidoActivo }) => {
  const [entradaQR, setEntradaQR] = useState('');
  const [camaraActiva, setCamaraActiva] = useState(false);
  const [mensajeCamara, setMensajeCamara] = useState('');
  const [buscandoAlumno, setBuscandoAlumno] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState('');
  const [alumnoConsultado, setAlumnoConsultado] = useState(null);
  const [canjeandoId, setCanjeandoId] = useState(null);
  const [ultimoCanjeExitoso, setUltimoCanjeExitoso] = useState(null);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanIntervalRef = useRef(null);

  const API_CONSULTAR_ALUMNO = '/api/consultar_alumno.php';
  const API_CANJEAR_PREMIO = '/api/canjear_premio.php';

  // Extrae el gmail o identificador desde un QR JSON o texto plano
  const extraerIdentificadorDeQR = (rawTexto) => {
    const limpio = rawTexto.trim();
    if (!limpio) return '';
    try {
      const parsed = JSON.parse(limpio);
      return (
        parsed.gmail ||
        parsed.email ||
        parsed.correo ||
        parsed.gmailDestino ||
        parsed.txId ||
        limpio
      ).toString().trim();
    } catch {
      return limpio;
    }
  };

  const buscarAlumnoPorQR = async (rawTexto) => {
    const identificador = extraerIdentificadorDeQR(rawTexto);
    if (!identificador) {
      setErrorBusqueda('Escaneá o pegá el código QR del alumno.');
      return;
    }

    setErrorBusqueda('');
    setUltimoCanjeExitoso(null);
    setBuscandoAlumno(true);

    try {
      const res = await fetch(API_CONSULTAR_ALUMNO, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: identificador }),
      });

      if (!res.ok) {
        setErrorBusqueda('No se pudo conectar con la base de datos de Karma Verde.');
        setAlumnoConsultado(null);
        return;
      }

      const data = await res.json();
      if (!data.ok || !data.alumno) {
        setErrorBusqueda(data.mensaje || 'No se encontró ningún alumno registrado con ese QR/Gmail.');
        setAlumnoConsultado(null);
        return;
      }

      setAlumnoConsultado(data.alumno);
      reproducirSonido('comer', sonidoActivo);
    } catch {
      setErrorBusqueda('Sin conexión con el servidor para consultar los puntos del alumno.');
      setAlumnoConsultado(null);
    } finally {
      setBuscandoAlumno(false);
    }
  };

  // Encender / apagar cámara para escaneo QR en vivo
  const detenerCamara = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCamaraActiva(false);
  };

  const iniciarCamaraQR = async () => {
    setMensajeCamara('');
    setErrorBusqueda('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCamaraActiva(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);

      if ('BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        scanIntervalRef.current = setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const barcodes = await detector.detect(videoRef.current);
            if (barcodes.length > 0 && barcodes[0].rawValue) {
              const valorLeido = barcodes[0].rawValue;
              setEntradaQR(valorLeido);
              detenerCamara();
              buscarAlumnoPorQR(valorLeido);
            }
          } catch {
            // Seguir intentando
          }
        }, 450);
      } else {
        setMensajeCamara(
          'Cámara activa. Si tu navegador no decodifica QR automático, también podés usar un lector USB o pegar el código abajo.'
        );
      }
    } catch {
      setMensajeCamara('No se pudo acceder a la cámara. Podés usar un lector QR físico o ingresar el Gmail del alumno.');
      setCamaraActiva(false);
    }
  };

  useEffect(() => {
    return () => detenerCamara();
  }, []);

  const handleCanjearPremio = async (premio) => {
    if (!alumnoConsultado || canjeandoId) return;
    if (alumnoConsultado.puntos < premio.costoPuntos) return;

    setCanjeandoId(premio.id);
    setErrorBusqueda('');

    try {
      const res = await fetch(API_CANJEAR_PREMIO, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gmail: alumnoConsultado.gmail,
          premioId: premio.id,
          premioNombre: premio.nombre,
          costoPuntos: premio.costoPuntos,
          puntoVerde,
        }),
      });

      if (!res.ok) {
        setErrorBusqueda('Error en el servidor al registrar el canje del premio.');
        return;
      }

      const data = await res.json();
      if (!data.ok) {
        setErrorBusqueda(data.mensaje || 'No se pudo completar el canje.');
        return;
      }

      reproducirSonido('celebrar', sonidoActivo);
      const nuevoSaldo =
        typeof data.puntos_restantes === 'number'
          ? data.puntos_restantes
          : alumnoConsultado.puntos - premio.costoPuntos;

      setAlumnoConsultado((prev) => ({
        ...prev,
        puntos: nuevoSaldo,
      }));
      setUltimoCanjeExitoso({
        premioNombre: premio.nombre,
        costoPuntos: premio.costoPuntos,
        nuevoSaldo,
        alumnoNombre: alumnoConsultado.nombre,
      });
    } catch {
      setErrorBusqueda('Sin conexión con el servidor para descontar los puntos del canje.');
    } finally {
      setCanjeandoId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* COLUMNA IZQUIERDA (5 COLS): ESCÁNER QR DEL ALUMNO */}
      <div className="lg:col-span-5 space-y-5">
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-lg shadow-slate-200/40 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 block">
                Panel de Administrador
              </span>
              <h2 className="text-lg font-black text-slate-900">
                Escanear QR del Alumno
              </h2>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <QrCode className="w-5 h-5" />
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Escaneá el código QR que muestra el alumno desde su aplicación para consultar sus <strong>Karma Points</strong> y entregarle un premio.
          </p>

          {/* Visor de cámara QR */}
          <div className="rounded-2xl overflow-hidden border-2 border-dashed border-emerald-200 bg-slate-900 relative min-h-[210px] flex flex-col items-center justify-center">
            {camaraActiva ? (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-56 object-cover"
                />
                <div className="absolute inset-0 border-[28px] border-slate-950/45 pointer-events-none flex items-center justify-center">
                  <div className="w-40 h-40 border-2 border-emerald-400 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.15)]" />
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
                  Activá la cámara para leer el QR del alumno o usá un lector láser USB.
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

          {/* Entrada directa para lector láser USB o Gmail del QR */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              buscarAlumnoPorQR(entradaQR);
            }}
            className="space-y-2 pt-1"
          >
            <label className="text-xs font-bold text-slate-700 block">
              Lectura QR / Gmail del alumno:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={entradaQR}
                onChange={(e) => setEntradaQR(e.target.value)}
                placeholder="Escaneá QR o escribí alumno@gmail.com"
                className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white"
              />
              <button
                type="submit"
                disabled={buscandoAlumno}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>{buscandoAlumno ? 'Buscando...' : 'Consultar'}</span>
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

      {/* COLUMNA DERECHA (7 COLS): PUNTOS DEL ALUMNO Y LISTA DE PREMIOS */}
      <div className="lg:col-span-7 space-y-5">
        {/* Ficha del Alumno Consultado */}
        {alumnoConsultado ? (
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-3xl p-5 sm:p-6 text-white shadow-lg shadow-emerald-200/70 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20 text-white">
                <UserCheck className="w-3.5 h-3.5" /> Alumno Verificado
              </span>
              <h3 className="text-2xl font-black tracking-tight">
                {alumnoConsultado.nombre}
              </h3>
              <p className="text-xs text-emerald-100">
                {alumnoConsultado.gmail}
                {alumnoConsultado.escuela ? ` • ${alumnoConsultado.escuela}` : ''}
              </p>
            </div>

            <div className="bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl px-5 py-3 text-right">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100 block">
                Saldo Disponible
              </span>
              <span className="text-3xl font-black tabular-nums">
                {alumnoConsultado.puntos}
              </span>
              <span className="text-xs font-bold ml-1">pts</span>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-6 border border-dashed border-slate-300 text-center space-y-1.5">
            <p className="text-sm font-extrabold text-slate-700">
              Esperando lectura del QR del alumno
            </p>
            <p className="text-xs text-slate-500">
              Una vez escaneado el código, vas a ver su saldo de Karma Points y se habilitarán los premios que puede canjear.
            </p>
          </div>
        )}

        {/* Banner de Confirmación de Premio Entregado */}
        {ultimoCanjeExitoso && (
          <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs space-y-0.5">
                <p className="font-black text-emerald-950 text-sm">
                  ¡Premio entregado: {ultimoCanjeExitoso.premioNombre}!
                </p>
                <p className="text-emerald-800">
                  Se descontaron <strong>{ultimoCanjeExitoso.costoPuntos} pts</strong> a{' '}
                  <strong>{ultimoCanjeExitoso.alumnoNombre}</strong>. Nuevo saldo:{' '}
                  <strong>{ultimoCanjeExitoso.nuevoSaldo} pts</strong>.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Lista de Premios Disponibles */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-lg shadow-slate-200/40 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-amber-500" />
              <h3 className="text-base font-black text-slate-900">
                Catálogo de Premios del Punto Verde
              </h3>
            </div>
            <span className="text-xs font-bold text-slate-400">
              {CATALOGO_PREMIOS.length} premios
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {CATALOGO_PREMIOS.map((premio) => {
              const puedeCanjear =
                alumnoConsultado && alumnoConsultado.puntos >= premio.costoPuntos;
              const faltanPuntos = alumnoConsultado
                ? Math.max(0, premio.costoPuntos - alumnoConsultado.puntos)
                : null;

              return (
                <div
                  key={premio.id}
                  className={`rounded-2xl p-4 border-2 flex flex-col justify-between transition-all ${
                    puedeCanjear
                      ? 'border-emerald-400 bg-emerald-50/40 shadow-sm'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                        {premio.categoria}
                      </span>
                      <span className="text-sm font-black text-amber-600">
                        {premio.costoPuntos} pts
                      </span>
                    </div>
                    <h4 className="text-sm font-black text-slate-900 leading-snug">
                      {premio.nombre}
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {premio.descripcion}
                    </p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-200/70">
                    <button
                      type="button"
                      disabled={!puedeCanjear || canjeandoId === premio.id}
                      onClick={() => handleCanjearPremio(premio)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
                        puedeCanjear
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Award className="w-4 h-4" />
                      <span>
                        {!alumnoConsultado
                          ? 'Escaneá QR primero'
                          : canjeandoId === premio.id
                          ? 'Canjeando...'
                          : puedeCanjear
                          ? 'Entregar Premio'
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
};

// ============================================================================
// APLICACIÓN PRINCIPAL: KARMA VERDE - KIOSCO INTERACTIVO 3D + ADMIN
// ============================================================================
export default function App() {
  const [vistaActiva, setVistaActiva] = useState('reciclaje'); // 'reciclaje' | 'admin'
  const [puntoVerde, setPuntoVerde] = useState(PUNTOS_VERDES_ESCUELAS[0]);
  const [materialSeleccionado, setMaterialSeleccionado] = useState('tapita_pp');
  const [colorTapitaSeleccionado, setColorTapitaSeleccionado] = useState('azul');
  const [sonidoActivo, setSonidoActivo] = useState(true);

  const [cantidades, setCantidades] = useState({
    tapita_pp: 0,
    botella_pet: 0,
  });

  const [tapitasPorColor, setTapitasPorColor] = useState({
    rojo: 0,
    azul: 0,
    verde: 0,
    amarillo: 0,
    blanco: 0,
  });

  const [eventoAlimentar, setEventoAlimentar] = useState(null);
  const [animandoIngreso, setAnimandoIngreso] = useState(false);

  const [modalReclamoAbierto, setModalReclamoAbierto] = useState(false);
  const [ticketActual, setTicketActual] = useState(null);
  const [gmailAlumno, setGmailAlumno] = useState('');
  const [acreditadoDirecto, setAcreditadoDirecto] = useState(false);
  const [alumnoAcreditado, setAlumnoAcreditado] = useState(null);
  const [enviandoAcreditacion, setEnviandoAcreditacion] = useState(false);
  const [errorGmail, setErrorGmail] = useState('');

  const API_RECLAMAR_URL = '/api/reclamar_puntos.php';

  const totalUnidades =
    cantidades.tapita_pp + cantidades.botella_pet;

  const totalPuntos =
    cantidades.tapita_pp * 5 +
    cantidades.botella_pet * 15;

  const totalPesoGramos = Math.round(
    cantidades.tapita_pp * 2.5 +
      cantidades.botella_pet * 28
  );

  const totalCo2Gramos = Math.round(
    cantidades.tapita_pp * 6 +
      cantidades.botella_pet * 45
  );

  const handleIngresarMaterial = () => {
    if (animandoIngreso) return;
    setAnimandoIngreso(true);

    reproducirSonido('lanzar', sonidoActivo);

    const payloadEvento = {
      uid: Date.now() + Math.random(),
      materialId: materialSeleccionado,
      colorId: materialSeleccionado === 'tapita_pp' ? colorTapitaSeleccionado : null,
    };

    setEventoAlimentar(payloadEvento);

    setTimeout(() => {
      reproducirSonido('comer', sonidoActivo);

      setCantidades((prev) => ({
        ...prev,
        [materialSeleccionado]: prev[materialSeleccionado] + 1,
      }));

      if (materialSeleccionado === 'tapita_pp') {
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

    reproducirSonido('celebrar', sonidoActivo);

    const ahora = new Date();
    const txId = `KV-${ahora.getFullYear()}${String(ahora.getMonth() + 1).padStart(
      2,
      '0'
    )}${String(ahora.getDate()).padStart(2, '0')}-${Math.floor(
      100000 + Math.random() * 900000
    )}`;

    const payloadBackend = {
      txId,
      sistema: 'karma-verde-kiosco-3d',
      timestamp: ahora.toISOString(),
      puntoVerde,
      puntos: totalPuntos,
      impacto: {
        pesoGramos: totalPesoGramos,
        co2AhorradoGramos: totalCo2Gramos,
      },
      items: { ...cantidades },
      detalleTapitasColor: cantidades.tapita_pp > 0 ? { ...tapitasPorColor } : null,
      estado: 'PENDIENTE_CANJE_QR',
    };

    setTicketActual(payloadBackend);
    setAcreditadoDirecto(false);
    setAlumnoAcreditado(null);
    setErrorGmail('');
    setGmailAlumno('');
    setModalReclamoAbierto(true);
  };

  const handleAcreditarDirecto = async (e) => {
    e.preventDefault();
    if (!ticketActual || enviandoAcreditacion) return;

    const emailLimpio = gmailAlumno.trim().toLowerCase();

    const regexGmail = /^[a-z0-9._%+-]+@gmail\.com$/;
    if (!regexGmail.test(emailLimpio)) {
      setErrorGmail('Ingresá un correo @gmail.com válido registrado en Karma Verde.');
      return;
    }

    setErrorGmail('');
    setEnviandoAcreditacion(true);

    try {
      const respuesta = await fetch(API_RECLAMAR_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          txId: ticketActual.txId,
          gmail: emailLimpio,
          puntos: ticketActual.puntos,
          puntoVerde: ticketActual.puntoVerde,
          items: ticketActual.items,
          detalleTapitasColor: ticketActual.detalleTapitasColor,
        }),
      });

      if (respuesta.ok) {
        const data = await respuesta.json();
        if (!data.ok) {
          setErrorGmail(data.mensaje || 'Ese correo Gmail no está registrado en la base de datos.');
          setEnviandoAcreditacion(false);
          return;
        }

        setAlumnoAcreditado({
          nombre: data.alumno?.nombre || emailLimpio.split('@')[0],
          gmail: emailLimpio,
          puntosTotales: data.alumno?.puntos_totales ?? null,
        });

        setTicketActual((prev) => ({
          ...prev,
          estado: 'ACREDITADO_DIRECTO',
          gmailDestino: emailLimpio,
        }));
        setAcreditadoDirecto(true);
      } else {
        setErrorGmail('No se pudo verificar el correo en la base de datos de Karma Verde (error del servidor).');
      }
    } catch (err) {
      setErrorGmail('Sin conexión con el servidor de Karma Verde para verificar si el correo está registrado.');
    } finally {
      setEnviandoAcreditacion(false);
    }
  };

  const reiniciarParaSiguienteAlumno = () => {
    setCantidades({ tapita_pp: 0, botella_pet: 0 });
    setTapitasPorColor({ rojo: 0, azul: 0, verde: 0, amarillo: 0, blanco: 0 });
    setModalReclamoAbierto(false);
    setTicketActual(null);
    setGmailAlumno('');
    setAcreditadoDirecto(false);
    setAlumnoAcreditado(null);
    setErrorGmail('');
  };

  const matActivoObj = MATERIALES_CONFIG.find((m) => m.id === materialSeleccionado);
  const colActivoObj = COLORES_TAPITAS.find((c) => c.id === colorTapitaSeleccionado);

  return (
    <div className="min-h-screen bg-[#F8FAF8] text-slate-800 font-sans flex flex-col">
      {/* ==================================================================== */}
      {/* HEADER ECO-TECH INSTITUCIONAL                                        */}
      {/* ==================================================================== */}
      <header className="bg-white border-b border-emerald-100 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-md shadow-emerald-200">
              <Recycle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black tracking-tight text-slate-900">
                  Karma <span className="text-emerald-600">Verde</span>
                </h1>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                  Centro Reciclado
                </span>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <School className="w-3.5 h-3.5 text-emerald-600" />
                <span>Escuelas de Malvinas Argentinas</span>
              </p>
            </div>
          </div>

          {/* Navegación entre Recepción 3D y Administrador de Premios */}
          <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => setVistaActiva('reciclaje')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                vistaActiva === 'reciclaje'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Recycle className="w-3.5 h-3.5" />
              <span>Recepción 3D</span>
            </button>
            <button
              type="button"
              onClick={() => setVistaActiva('admin')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer ${
                vistaActiva === 'admin'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin • Canje Premios</span>
            </button>
          </div>

          {/* Selector de Escuela + Botón de Sonido */}
          <div className="flex items-center gap-2.5">
            <div className="hidden xl:flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <span className="text-xs font-medium text-slate-500">Punto Verde:</span>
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
              title={sonidoActivo ? 'Silenciar efectos' : 'Activar efectos de sonido'}
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
            >
              {sonidoActivo ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* CONTENIDO PRINCIPAL                                                  */}
      {/* ==================================================================== */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5">
        {vistaActiva === 'admin' ? (
          <PanelAdminCanjes puntoVerde={puntoVerde} sonidoActivo={sonidoActivo} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* COLUMNA IZQUIERDA (7 COLS): ESCENA 3D INTERACTIVA CON KARMI-BOT */}
            <div className="lg:col-span-7 space-y-4">
              <RobotReciclado3D
                eventoAlimentar={eventoAlimentar}
                celebrando={modalReclamoAbierto}
                totalItemsEnPanza={totalUnidades}
              />

              {/* Tarjeta de Impacto Ambiental en Vivo */}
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
                      Material Recuperado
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

            {/* COLUMNA DERECHA (5 COLS): PANEL DE CONTROL DE INGRESO Y RECLAMO */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-lg shadow-slate-200/40 space-y-5">
                {/* Paso 1: Elegir tipo de residuo */}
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
                              ? 'border-emerald-500 bg-emerald-50/70 shadow-sm'
                              : 'border-slate-200 bg-white hover:border-emerald-300'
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

                {/* Paso 2: Selector de color si es Tapita Plástica */}
                {materialSeleccionado === 'tapita_pp' && (
                  <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-3.5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-amber-950">
                        2. Color de la tapita:
                      </span>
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
                              col.border ? 'border border-slate-300' : ''
                            } ${
                              activo
                                ? `scale-105 ring-2 ring-offset-2 ${col.ring} shadow-md`
                                : 'opacity-85 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: col.hex }}
                            title={`Tapita ${col.nombre}`}
                          >
                            {countColor > 0 && (
                              <span
                                className={`text-xs font-black ${
                                  col.id === 'blanco' || col.id === 'amarillo'
                                    ? 'text-slate-900'
                                    : 'text-white'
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

                {/* Paso 3: Botón Principal de Acción -> Alimentar al Robot 3D */}
                <button
                  type="button"
                  onClick={handleIngresarMaterial}
                  disabled={animandoIngreso}
                  className="w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.98] disabled:opacity-75 text-white font-black text-base shadow-lg shadow-emerald-200 flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                >
                  <Plus className="w-5 h-5 stroke-[3]" />
                  <span>
                    {materialSeleccionado === 'tapita_pp'
                      ? `Ingresar Tapita ${colActivoObj?.nombre}`
                      : `Ingresar ${matActivoObj?.nombre}`}
                  </span>
                </button>

                {/* Resumen de la bandeja acumulada */}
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
                        Tocá <strong>"Ingresar"</strong> para darle de comer a Karmi-Bot y sumar puntos.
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

                {/* Botón Prominente: RECLAMAR PUNTOS */}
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
      </main>

      {/* ==================================================================== */}
      {/* MODAL FINAL: RECLAMAR PUNTOS + ACREDITACIÓN GMAIL                    */}
      {/* ==================================================================== */}
      {modalReclamoAbierto && ticketActual && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 border-2 border-emerald-500 shadow-2xl space-y-5 my-auto">
            <div className="flex items-start justify-between border-b border-dashed border-slate-200 pb-4">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ¡Reciclaje Completado!
                </span>
                <h2 className="text-xl font-black text-slate-900 mt-1">
                  {ticketActual.txId}
                </h2>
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

            <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200">
              {!acreditadoDirecto ? (
                <form onSubmit={handleAcreditarDirecto} className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    <span>Acreditá directo con tu Gmail registrado:</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      placeholder="alumno@gmail.com"
                      value={gmailAlumno}
                      onChange={(e) => {
                        setGmailAlumno(e.target.value);
                        if (errorGmail) setErrorGmail('');
                      }}
                      className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={enviandoAcreditacion}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                    >
                      {enviandoAcreditacion ? 'Validando...' : 'Acreditar'}
                    </button>
                  </div>
                  {errorGmail && (
                    <p className="text-[11px] font-semibold text-rose-600 pt-0.5">
                      {errorGmail}
                    </p>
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
                      Cuenta: <strong>{alumnoAcreditado?.gmail}</strong>
                      {alumnoAcreditado?.puntosTotales !== null &&
                        ` • Saldo acumulado: ${alumnoAcreditado.puntosTotales} pts`}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={reiniciarParaSiguienteAlumno}
                className="w-full py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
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