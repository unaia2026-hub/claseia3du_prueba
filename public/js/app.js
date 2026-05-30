// Aplicación principal WebGL Three.js - Inicialización, Render Loop y Eventos

let scene, camera, renderer, composer;
let gpuModel;
let particleSystem;
let orbitControls;

// Configuración de Interacción (Raycasting)
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let hoveredMesh = null;
let defaultSiliconMaterial = null;

// Lógica de Raytracing Simulado
let rtGroup = null;
let rayBeams = [];
let rtHitPoints = [];

// Panel de Estadísticas (FPS y WebGL Info)
let lastTime = performance.now();
let frameCount = 0;
let fps = 60;

// Variables de Control
let currentMode = 'normal'; // 'normal' | 'rt' | 'wireframe'
let explodedManual = false;
let explodedSliderVal = 0.0;
let fanSpeedMultiplier = 1.0;

// Elementos de la UI
const specCardName = document.getElementById('spec-name');
const specCardCat = document.getElementById('spec-category');
const specCardDesc = document.getElementById('spec-desc');
const specCardTable = document.getElementById('spec-tech-table');
const floatLabel = document.getElementById('float-label');

// Inicialización de la escena
function init() {
  const container = document.getElementById('canvas-container');
  
  // 1. Crear Escena
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050508, 0.015);
  
  // 2. Configurar Cámara
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 5, 12);
  
  // 3. Crear Renderizador de Alta Fidelidad
  renderer = new THREE.WebGLRenderer({ 
    antialias: true, 
    alpha: false,
    powerPreference: "high-performance",
    precision: "highp"
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Limitar a 2x DPR para performance
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  
  // Tone Mapping HDR Profesional
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  
  container.appendChild(renderer.domElement);
  
  // 4. Cámara Orbital con Inercia Suave
  orbitControls = new THREE.OrbitControls(camera, renderer.domElement);
  orbitControls.enableDamping = true;
  orbitControls.dampingFactor = 0.05;
  orbitControls.minDistance = 4;
  orbitControls.maxDistance = 25;
  orbitControls.maxPolarAngle = Math.PI / 2 + 0.1; // No bajar demasiado bajo la tarjeta
  
  // 5. Configurar Iluminación de Contraste Neón
  setupLights();
  
  // 6. Fondo de Partículas 3D (Polvo de Datos)
  setupParticles();
  
  // 7. Cargar el Modelo Procedimental
  gpuModel = new GPUModelBuilder(scene, GPUShaders);
  
  // 8. Inicializar Grupo de Raytracing Simulado
  rtGroup = new THREE.Group();
  scene.add(rtGroup);
  
  // 9. CONFIGURAR EFECTOS POST-PROCESAMIENTO (EffectComposer & Bloom)
  setupPostprocessing();
  
  // 10. Suscribir Eventos del Navegador e Interfaz
  setupUIEvents();
  
  // Iniciar bucle de render
  animate();
}

function setupLights() {
  // Luz Ambiental sutil
  const ambientLight = new THREE.AmbientLight(0x08081a, 0.6);
  scene.add(ambientLight);
  
  // Luz Principal Derecha (Morado)
  const dirLight1 = new THREE.DirectionalLight(0xbf46ff, 1.8);
  dirLight1.position.set(10, 8, -5);
  dirLight1.castShadow = true;
  dirLight1.shadow.mapSize.width = 1024;
  dirLight1.shadow.mapSize.height = 1024;
  scene.add(dirLight1);
  
  // Luz Principal Izquierda (Cian Neón - Rim Lighting)
  const dirLight2 = new THREE.DirectionalLight(0x00d9ff, 2.5);
  dirLight2.position.set(-10, 6, 8);
  scene.add(dirLight2);
  
  // Luz Puntual en el centro de la GPU
  const gpuSpot = new THREE.PointLight(0x00d9ff, 1.5, 6.0);
  gpuSpot.position.set(-0.2, 0.3, 0.0);
  scene.add(gpuSpot);
}

function setupParticles() {
  const particleCount = 1200;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  
  for (let i = 0; i < particleCount * 3; i += 3) {
    // Distribuir en una esfera grande alrededor del centro
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 2 - 1);
    const radius = 10 + Math.random() * 15;
    
    positions[i] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i+1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i+2] = radius * Math.cos(phi);
  }
  
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  
  // Crear una textura circular pequeña mediante Canvas en lugar de imagen externa
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
  grad.addColorStop(0, 'rgba(0, 217, 255, 1)');
  grad.addColorStop(0.5, 'rgba(0, 217, 255, 0.3)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 16);
  
  const pTexture = new THREE.CanvasTexture(canvas);
  
  const material = new THREE.PointsMaterial({
    size: 0.12,
    map: pTexture,
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0.7,
    depthWrite: false
  });
  
  particleSystem = new THREE.Points(geometry, material);
  scene.add(particleSystem);
}

function setupPostprocessing() {
  composer = new THREE.EffectComposer(renderer);
  
  // 1. Pase de Render Estándar de la Escena
  const renderPass = new THREE.RenderPass(scene, camera);
  composer.addPass(renderPass);
  
  // 2. Pase de Bloom de Alta Calidad (Unreal Bloom)
  // Parámetros: resolución, fuerza, radio, límite (threshold)
  const bloomPass = new THREE.UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight), 
    1.4,  // Fuerza (Glow radiante)
    0.38, // Radio de difusión
    0.15  // Límite de brillo mínimo
  );
  composer.addPass(bloomPass);
}

// 2. SIMULACIÓN DE TRAZADO DE RAYOS (RT MODE)
function setupRaytracingVisualization() {
  rtGroup.clear();
  rayBeams = [];
  rtHitPoints = [];
  
  if (currentMode !== 'rt') return;
  
  // 1. Dibujar Bounding Volumes Hierarchy (BVH) en Rojo
  // Cajas translúcidas de prueba alrededor de la GPU, VRAM y Heatsink
  const bvhBoxes = [
    { size: [2.2, 0.4, 2.2], pos: [-0.2, 0.1, 0.0], label: "BVH Leaf: GPU Core" },
    { size: [3.8, 0.25, 3.8], pos: [-0.2, 0.05, 0.0], label: "BVH Node: VRAM Group" },
    { size: [9.2, 0.9, 4.6], pos: [0.0, 0.55, 0.0], label: "BVH Root: RTX 2080 Ti" }
  ];
  
  const bvhMaterial = new THREE.MeshBasicMaterial({
    color: 0xff3333,
    wireframe: true,
    transparent: true,
    opacity: 0.12
  });
  
  bvhBoxes.forEach(box => {
    const geo = new THREE.BoxGeometry(...box.size);
    const mesh = new THREE.Mesh(geo, bvhMaterial);
    mesh.position.set(...box.pos);
    rtGroup.add(mesh);
  });
  
  // 2. Inicializar haces de luz roja (Rayos laser procedimentales)
  // Crearemos cilindros delgados con el Shader de Rayos
  const beamCount = 4;
  const rayColors = [0xff3333, 0xff5533, 0xff0055, 0xffaa00];
  
  for (let i = 0; i < beamCount; i++) {
    // Geometría del rayo laser (Cilindro estirable en eje Y)
    const beamGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.0, 8);
    // Desplazar el origen del cilindro al extremo inferior para escalar con facilidad
    beamGeo.translate(0, 0.5, 0);
    
    // Clonar shader de rayos y asignar color específico
    const shaderMat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(GPUShaders.rayBeam.uniforms),
      vertexShader: GPUShaders.rayBeam.vertexShader,
      fragmentShader: GPUShaders.rayBeam.fragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    shaderMat.uniforms.uLaserColor.value.setHex(rayColors[i]);
    
    const beamMesh = new THREE.Mesh(beamGeo, shaderMat);
    rtGroup.add(beamMesh);
    
    // Crear esfera brillante para el punto de intersección
    const sphereGeo = new THREE.SphereGeometry(0.06, 12, 12);
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0xff8888,
      transparent: true,
      opacity: 0.95
    });
    const hitPoint = new THREE.Mesh(sphereGeo, sphereMat);
    rtGroup.add(hitPoint);
    
    // Definir la trayectoria del rayo: origen -> punto impacto -> rebote
    // Colocar objetivos sobre la GPU e inductores de forma dinámica
    const targetTargets = [
      new THREE.Vector3(-0.2, 0.15, 0.0), // Chip principal
      new THREE.Vector3(-1.5, 0.1, 0.7),  // VRAM izquierda
      new THREE.Vector3(2.2, 0.25, 0.5),  // VRM derecha
      new THREE.Vector3(0.5, 0.1, -1.4)   // VRAM superior
    ];
    
    rayBeams.push({
      mesh: beamMesh,
      shader: shaderMat,
      origin: new THREE.Vector3(-4.0 + Math.random() * 8.0, 4.0, -3.0 + Math.random() * 6.0),
      target: targetTargets[i],
      bounceTarget: new THREE.Vector3(-6.0 + Math.random() * 12.0, 5.0, -4.0 + Math.random() * 8.0),
      hitPointMesh: hitPoint,
      phase: Math.random() * Math.PI,
      speed: 1.5 + Math.random() * 1.5
    });
  }
}

// Bucle de Renderizado
function animate(currentTime) {
  requestAnimationFrame(animate);
  
  const elapsed = currentTime || performance.now();
  
  // 1. Control de la Cámara Orbital
  orbitControls.update();
  
  // 2. Rotación lenta de fondo de partículas
  if (particleSystem) {
    particleSystem.rotation.y = elapsed * 0.00004;
    particleSystem.rotation.x = Math.sin(elapsed * 0.00002) * 0.05;
  }
  
  // 3. Actualización de animaciones de la tarjeta gráfica
  if (gpuModel) {
    gpuModel.update(elapsed, fanSpeedMultiplier, explodedManual, explodedSliderVal);
  }
  
  // 4. Animar los haces de Raytracing en el modo RT
  if (currentMode === 'rt' && rayBeams.length) {
    rayBeams.forEach(ray => {
      ray.phase += 0.02 * ray.speed;
      
      // Controlar oscilación del láser
      const lerpFactor = Math.sin(ray.phase) * 0.5 + 0.5;
      
      // Determinar punto actual
      let pStart, pEnd;
      if (lerpFactor < 0.5) {
        // Fase 1: Viaje desde origen hasta la superficie de la GPU
        pStart = ray.origin;
        pEnd = new THREE.Vector3().lerpVectors(ray.origin, ray.target, lerpFactor * 2.0);
      } else {
        // Fase 2: Rebote desde la superficie de la GPU hacia el exterior
        pStart = ray.target;
        pEnd = new THREE.Vector3().lerpVectors(ray.target, ray.bounceTarget, (lerpFactor - 0.5) * 2.0);
      }
      
      // Orientar y escalar el cilindro del láser para unir pStart y pEnd
      const distance = pStart.distanceTo(pEnd);
      ray.mesh.position.copy(pStart);
      ray.mesh.scale.set(1.0, distance, 1.0);
      ray.mesh.lookAt(pEnd);
      // Girar para alinear cilindro en Three.js que apunta por defecto en Y
      ray.mesh.rotateX(Math.PI / 2);
      
      // Ubicar punto brillante de impacto
      if (lerpFactor < 0.5) {
        ray.hitPointMesh.position.copy(pEnd);
      } else {
        ray.hitPointMesh.position.copy(ray.target);
      }
      
      // Alimentar uniform uTime en el shader
      if (ray.shader.uniforms.uTime) {
        ray.shader.uniforms.uTime.value = elapsed * 0.002;
      }
    });
  }
  
  // 5. CÁLCULO DE FPS Y WEBGL METRICS (STATS)
  frameCount++;
  if (elapsed > lastTime + 1000) {
    fps = Math.round((frameCount * 1000) / (elapsed - lastTime));
    frameCount = 0;
    lastTime = elapsed;
    
    // Actualizar Panel de Stats en UI
    const fpsVal = document.getElementById('fps-value');
    if (fpsVal) {
      fpsVal.textContent = fps + ' FPS';
      if (fps < 30) {
        fpsVal.style.color = 'var(--red)';
      } else if (fps < 50) {
        fpsVal.style.color = '#ffaa00';
      } else {
        fpsVal.style.color = 'var(--cyan)';
      }
    }
    
    // Mostrar métricas de render reales obtenidas del Renderer
    const trisVal = document.getElementById('tris-value');
    const memoryVal = document.getElementById('memory-value');
    
    if (trisVal) {
      // Formatear triángulos
      const tris = renderer.info.render.triangles;
      trisVal.textContent = (tris / 1000).toFixed(1) + 'k';
    }
    
    if (memoryVal) {
      // Simular uso de VRAM de acuerdo al modo activo para realismo profesional
      let baseVram = 3.2; // Idle
      if (currentMode === 'rt') baseVram = 9.4;
      else if (currentMode === 'wireframe') baseVram = 2.4;
      else baseVram = 5.8;
      
      const jitter = (Math.sin(elapsed) * 0.05);
      memoryVal.textContent = (baseVram + jitter).toFixed(2) + ' GB';
    }
  }
  
  // 6. Renderizar escena mediante EffectComposer (Bloom HDR)
  composer.render();
}

// 3. INTERACCIONES POR HOVER (RAYCASTING Y METADATOS)
function onMouseMove(event) {
  // Convertir coordenadas del mouse a rango normalizado [-1, 1]
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  
  // Ejecutar intersección en el modelo
  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(gpuModel.getRaycastableObjects());
  
  if (intersects.length > 0) {
    const hitObj = intersects[0].object;
    
    if (hoveredMesh !== hitObj) {
      // Desactivar resplandor del elemento anterior
      resetHoverState();
      
      hoveredMesh = hitObj;
      const data = hoveredMesh.userData;
      
      if (data && data.interactive) {
        // Resaltar elemento con un color emisivo sutil (si soporta material estándar)
        if (hoveredMesh.material && hoveredMesh.material.emissive) {
          hoveredMesh.material.emissiveIntensity = 0.35;
          hoveredMesh.material.emissive.setHex(0x00d9ff);
          if (data.id.includes('vram')) {
            hoveredMesh.material.emissive.setHex(0xbf46ff);
          } else if (data.id.includes('vrm') || data.id.includes('fan')) {
            hoveredMesh.material.emissive.setHex(0x00d9ff);
          }
        }
        
        // Si es el chip de la GPU, cambiar uniform en su shader especial
        if (gpuModel.siliconMaterial.uniforms.uHoveredSection) {
          if (data.id === 'cuda_cores') {
            gpuModel.siliconMaterial.uniforms.uHoveredSection.value = 1.0;
          } else if (data.id === 'rt_cores') {
            gpuModel.siliconMaterial.uniforms.uHoveredSection.value = 2.0;
          } else if (data.id === 'tensor_cores') {
            gpuModel.siliconMaterial.uniforms.uHoveredSection.value = 3.0;
          }
        }
        
        // ACTUALIZAR FICHA DE ESPECIFICACIONES TÉCNICAS (LEFT PANEL)
        specCardName.textContent = data.name;
        specCardCat.textContent = data.category.toUpperCase();
        specCardDesc.textContent = data.description;
        
        // Construir tabla de detalles técnicos llave-valor en JetBrains Mono
        specCardTable.innerHTML = '';
        if (data.details) {
          Object.entries(data.details).forEach(([key, value]) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td style="color:#94a3b8; padding:3px 0; border-bottom:1px solid #111827;">${key}</td>
                            <td style="color:#fff; text-align:right; font-family:var(--font-mono); font-size:11px;">${value}</td>`;
            specCardTable.appendChild(tr);
          });
        }
        
        // Mostrar Tooltip flotante 3D al lado del mouse
        floatLabel.textContent = data.name;
        floatLabel.style.display = 'block';
      }
    }
    
    // Mover Tooltip flotante
    floatLabel.style.left = (event.clientX + 15) + 'px';
    floatLabel.style.top = (event.clientY - 15) + 'px';
    
  } else {
    // Si el mouse apunta a la nada
    resetHoverState();
  }
}

function resetHoverState() {
  if (hoveredMesh) {
    if (hoveredMesh.material && hoveredMesh.material.emissive) {
      hoveredMesh.material.emissiveIntensity = 0.0;
      hoveredMesh.material.emissive.setHex(0x000000);
    }
    
    // Limpiar shader de silicio
    if (gpuModel.siliconMaterial.uniforms.uHoveredSection) {
      gpuModel.siliconMaterial.uniforms.uHoveredSection.value = 0.0;
    }
    
    hoveredMesh = null;
  }
  floatLabel.style.display = 'none';
}

// Configuración de controles de UI y Eventos Dom
function setupUIEvents() {
  // 1. Raycasting del ratón
  window.addEventListener('mousemove', onMouseMove);
  
  // 2. Redimensionamiento adaptativo del navegador
  window.addEventListener('resize', onWindowResize);
  
  // 3. Selectores de Modo de Visualización (Normal, RT, Wireframe)
  const modeButtons = document.querySelectorAll('.mode-btn');
  modeButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      modeButtons.forEach(b => b.classList.remove('active'));
      const targetBtn = e.currentTarget;
      targetBtn.classList.add('active');
      
      const selectedMode = targetBtn.dataset.mode;
      currentMode = selectedMode;
      
      // Aplicar modo al modelo y materiales
      gpuModel.setMaterialsMode(selectedMode);
      
      // Inicializar simulación física de trazado de rayos si corresponde
      setupRaytracingVisualization();
    });
  });
  
  // 4. Control Deslizante de Vista Explotada
  const explodeSlider = document.getElementById('explode-slider');
  if (explodeSlider) {
    explodeSlider.addEventListener('input', (e) => {
      explodedManual = true;
      explodedSliderVal = parseFloat(e.target.value) / 100;
    });
  }
  
  // 5. Botón de Desensamblado Automático (Play Animation)
  const autoExplodeBtn = document.getElementById('auto-explode-btn');
  if (autoExplodeBtn) {
    autoExplodeBtn.addEventListener('click', () => {
      explodedManual = false; // Ceder el control a la animación automática
      const nextProgress = gpuModel.toggleExploded();
      
      // Sincronizar el slider visual con la animación
      if (explodeSlider) {
        explodeSlider.value = nextProgress * 100;
      }
      
      autoExplodeBtn.textContent = nextProgress > 0.5 ? "ENSAMBLAR" : "DESENSAMBLAR";
    });
  }
  
  // 6. Control Deslizante de Velocidad de Ventiladores
  const fanSlider = document.getElementById('fan-speed');
  if (fanSlider) {
    fanSlider.addEventListener('input', (e) => {
      fanSpeedMultiplier = parseFloat(e.target.value) / 50; // Rango 0x a 2x
      
      // Actualizar velocidad del icono giratorio de la interfaz
      const fanIcon = document.querySelector('.fan-icon');
      if (fanIcon) {
        const speed = fanSpeedMultiplier > 0.05 ? (3.0 / fanSpeedMultiplier) : 9999;
        fanIcon.style.animationDuration = speed + 's';
      }
    });
  }
  
  // 7. Live Reload por WebSockets (Desconectado silenciosamente en producción)
  setupLiveReload();
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
}

function setupLiveReload() {
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return; // No intentar conectarse a WS en despliegues estáticos remotos (GitHub Pages/Netlify)
  }
  
  try {
    const socket = new WebSocket(`ws://${window.location.host}`);
    socket.addEventListener('message', (event) => {
      if (event.data === 'reload') {
        console.log('[Live Reload] Recargando aplicación...');
        window.location.reload();
      }
    });
    
    socket.addEventListener('close', () => {
      console.log('[Live Reload] Servidor desconectado. Intentando reconectar en 3s...');
      setTimeout(setupLiveReload, 3000);
    });
  } catch (err) {
    console.error('[Live Reload] Fallo al iniciar WebSocket:', err);
  }
}

// Iniciar aplicación al cargar el DOM
window.addEventListener('DOMContentLoaded', init);
