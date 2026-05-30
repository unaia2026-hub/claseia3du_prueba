// Creador procedimental del modelo 3D de la NVIDIA RTX 2080 Ti Founders Edition
// Construye todo usando geometrías internas de Three.js para máximo rendimiento

class GPUModelBuilder {
  constructor(scene, shaders) {
    this.scene = scene;
    this.shaders = shaders;
    
    // Grupos para la vista explotada
    this.mainGroup = new THREE.Group();
    this.pcbGroup = new THREE.Group();       // Capa inferior (fija)
    this.heatsinkGroup = new THREE.Group();  // Capa intermedia (desplazable en Y)
    this.shroudGroup = new THREE.Group();    // Capa superior (desplazable en Y)
    
    this.mainGroup.add(this.pcbGroup);
    this.mainGroup.add(this.heatsinkGroup);
    this.mainGroup.add(this.shroudGroup);
    this.scene.add(this.mainGroup);
    
    // Almacenar referencias a partes animadas
    this.fans = [];
    this.raycastableObjects = []; // Objetos que reaccionan al mouse
    
    // Variables para animación explotada (Lerp suave)
    this.explodedProgress = 0.0;
    this.targetExplodedProgress = 0.0;
    
    // Configurar materiales PBR reutilizables
    this.initMaterials();
    
    // Construir el modelo
    this.buildPCB();
    this.buildGPU();
    this.buildVRAM();
    this.buildVRM();
    this.buildHeatsink();
    this.buildShroud();
    this.buildFans();
  }
  
  initMaterials() {
    // 1. Material del PCB (Usando el Shader de trazas personalizable)
    this.pcbMaterial = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(this.shaders.pcbTraces.uniforms),
      vertexShader: this.shaders.pcbTraces.vertexShader,
      fragmentShader: this.shaders.pcbTraces.fragmentShader,
      roughness: 0.8
    });
    
    // 2. Material del Silicio de la GPU (Usando el Shader interactivo del núcleo)
    this.siliconMaterial = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(this.shaders.siliconCore.uniforms),
      vertexShader: this.shaders.siliconCore.vertexShader,
      fragmentShader: this.shaders.siliconCore.fragmentShader,
      transparent: false
    });
    
    // 3. Metales PBR de alta fidelidad
    this.metalDark = new THREE.MeshStandardMaterial({
      color: 0x1e202b,
      metalness: 0.95,
      roughness: 0.25,
      name: "Metal Oscuro"
    });
    
    this.metalChrome = new THREE.MeshStandardMaterial({
      color: 0xcccccc,
      metalness: 1.0,
      roughness: 0.08,
      name: "Aluminio Cromado"
    });
    
    this.metalCopper = new THREE.MeshStandardMaterial({
      color: 0xb87333,
      metalness: 0.9,
      roughness: 0.2,
      name: "Cobre"
    });
    
    this.goldPins = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 1.0,
      roughness: 0.1,
      name: "Oro"
    });
    
    // 4. Materiales de componentes electrónicos comunes
    this.chipBlack = new THREE.MeshStandardMaterial({
      color: 0x0a0a0c,
      metalness: 0.1,
      roughness: 0.65,
      name: "Plástico VRAM"
    });
    
    this.silverCap = new THREE.MeshStandardMaterial({
      color: 0xdddddd,
      metalness: 0.8,
      roughness: 0.3
    });
  }
  
  // AÑADIR A LA LISTA DE RAYCAST
  registerInteractive(mesh, id, name, description, category, details = {}) {
    mesh.userData = { 
      interactive: true, 
      id: id, 
      name: name, 
      description: description,
      category: category,
      details: details
    };
    this.raycastableObjects.push(mesh);
  }
  
  // 1. CAPA INFERIOR: PLACA DE CIRCUITO IMPRESO (PCB) Y COMPONENTES
  buildPCB() {
    // Placa PCB Principal
    const pcbGeo = new THREE.BoxGeometry(10.0, 0.08, 5.0);
    const pcbMesh = new THREE.Mesh(pcbGeo, this.pcbMaterial);
    pcbMesh.receiveShadow = true;
    this.pcbGroup.add(pcbMesh);
    
    this.registerInteractive(
      pcbMesh, 
      "pcb", 
      "Placa de Circuito Impreso (PCB)", 
      "Custom 10-Layer Matte Black PCB. Placa de circuito de 10 capas diseñada para distribuir energía limpia y estable con trazas de cobre optimizadas para la RTX 2080 Ti.",
      "Base de Componentes",
      { "Capas": "10 capas de cobre", "Material": "Resina Epóxica FR-4", "Color": "Negro Mate" }
    );
    
    // Pines Dorados PCIe en el borde inferior
    const pcieGeo = new THREE.BoxGeometry(4.2, 0.02, 0.18);
    const pcieMesh = new THREE.Mesh(pcieGeo, this.goldPins);
    pcieMesh.position.set(-1.8, -0.05, 2.55);
    this.pcbGroup.add(pcieMesh);
    
    this.registerInteractive(
      pcieMesh,
      "pcie",
      "Interfaz PCIe 3.0 x16",
      "Bus de datos PCIe 3.0 x16 chapado en oro para soportar la enorme tasa de transferencia de datos de la RTX 2080 Ti hacia la CPU del sistema.",
      "Interfaz de Bus",
      { "Versión": "PCI Express 3.0 x16", "Ancho de Banda": "15.75 GB/s por dirección", "Material": "Oro de 24 Quilates" }
    );
    
    // Conectores traseros de video (E/S Bracket)
    const bracketGeo = new THREE.BoxGeometry(0.04, 1.2, 5.15);
    const bracketMesh = new THREE.Mesh(bracketGeo, this.metalChrome);
    bracketMesh.position.set(-5.02, 0.5, 0.0);
    this.pcbGroup.add(bracketMesh);
    
    this.registerInteractive(
      bracketMesh,
      "io_bracket",
      "Soporte E/S (Bracket Metálico)",
      "Soporte de montaje posterior con 3 puertos DisplayPort 1.4a, 1 HDMI 2.0b y 1 puerto USB Tipo-C VirtualLink para cascos VR.",
      "Montaje Físico",
      { "DisplayPort": "x3 v1.4a", "HDMI": "x1 v2.0b", "VirtualLink (USB-C)": "x1 para VR" }
    );
    
    // Puertos de Poder de 8+8 pines
    const powerGeo = new THREE.BoxGeometry(0.8, 0.4, 0.6);
    const power1 = new THREE.Mesh(powerGeo, this.chipBlack);
    power1.position.set(4.5, 0.2, -2.1);
    const power2 = power1.clone();
    power2.position.x = 3.6;
    this.pcbGroup.add(power1);
    this.pcbGroup.add(power2);
    
    const powerDescription = "Conectores de alimentación PCI-Express duales de 8 pines. Proporcionan hasta 300W de potencia directa desde la fuente de alimentación para alimentar la arquitectura Turing.";
    this.registerInteractive(power1, "power_ports", "Conectores Duales 8-Pin", powerDescription, "Suministro de Energía", { "Entrada Máxima": "300W", "Configuración": "8 + 8 pines", "Voltaje": "12V directos" });
    this.registerInteractive(power2, "power_ports", "Conectores Duales 8-Pin", powerDescription, "Suministro de Energía");
  }
  
  // 2. CHIP PRINCIPAL (GPU DIE - TURING TU102)
  buildGPU() {
    const gpuGroup = new THREE.Group();
    gpuGroup.position.set(-0.2, 0.04, 0.0);
    this.pcbGroup.add(gpuGroup);
    
    // Base metálica de refuerzo del chip
    const baseGeo = new THREE.BoxGeometry(2.0, 0.08, 2.0);
    const baseMesh = new THREE.Mesh(baseGeo, this.metalChrome);
    baseMesh.position.y = 0.04;
    gpuGroup.add(baseMesh);
    
    // Espejo de Silicio reflectante del chip GPU
    const siliconGeo = new THREE.BoxGeometry(1.4, 0.04, 1.4);
    const siliconMesh = new THREE.Mesh(siliconGeo, this.siliconMaterial);
    siliconMesh.position.y = 0.1;
    gpuGroup.add(siliconMesh);
    
    // REGISTRAR GPU PRINCIPAL
    this.registerInteractive(
      siliconMesh, 
      "gpu_core", 
      "GPU Turing TU102", 
      "Procesador gráfico principal NVIDIA Turing fabricado a 12nm FFN por TSMC. Con 18,600 millones de transistores en un troquel (die) de 754 mm², contiene núcleos CUDA, RT Cores y Tensor Cores.",
      "Procesador Gráfico (Die)",
      { "Arquitectura": "Turing", "Transistores": "18.6 Mil Millones", "Litografía": "12nm FFN", "Tamaño de Die": "754 mm²" }
    );
    
    // Zonas interactivas virtuales invisibles sobre el GPU para hover específico de núcleos
    // Esto nos permite hacer Hover sobre áreas específicas (CUDA, RT Cores, Tensor Cores)
    
    // Zona CUDA: En el centro
    const cudaHoverGeo = new THREE.BoxGeometry(0.7, 0.06, 0.7);
    const cudaHoverMesh = new THREE.Mesh(cudaHoverGeo, new THREE.MeshBasicMaterial({ visible: false }));
    cudaHoverMesh.position.set(0, 0.11, 0);
    gpuGroup.add(cudaHoverMesh);
    this.registerInteractive(
      cudaHoverMesh,
      "cuda_cores",
      "Núcleos CUDA (4352 Cores)",
      "4352 núcleos de sombreado Turing distribuidos en 68 Multiprocesadores de Streaming (SMs). Realizan los cálculos matemáticos principales de iluminación, rasterización y física 3D.",
      "Unidad de Procesamiento",
      { "Núcleos Totales": "4352", "Frecuencia Base": "1350 MHz", "Frecuencia Boost": "1635 MHz (Founders Edition)", "Rendimiento FP32": "13.4 TFLOPS" }
    );
    
    // Zona RT Cores: Bordes Superior/Inferior
    const rtHoverGeo1 = new THREE.BoxGeometry(1.4, 0.06, 0.25);
    const rtHoverMesh1 = new THREE.Mesh(rtHoverGeo1, new THREE.MeshBasicMaterial({ visible: false }));
    rtHoverMesh1.position.set(0, 0.11, -0.575);
    gpuGroup.add(rtHoverMesh1);
    
    const rtHoverMesh2 = rtHoverMesh1.clone();
    rtHoverMesh2.position.z = 0.575;
    gpuGroup.add(rtHoverMesh2);
    
    const rtDescription = "68 RT Cores dedicados. Aceleran en hardware el trazado de rayos simulando el comportamiento físico de la luz en tiempo real (rebotando sobre superficies y calculando reflejos, refracciones y oclusión ambiental en hardware mediante jerarquías BVH).";
    this.registerInteractive(rtHoverMesh1, "rt_cores", "RT Cores (68 Cores)", rtDescription, "Cómputo Raytracing", { "Núcleos Totales": "68 Cores", "Rendimiento Rayos": "10 GigaRays/s", "Función": "Aceleración de BVH e intersección de triángulos" });
    this.registerInteractive(rtHoverMesh2, "rt_cores", "RT Cores (68 Cores)", rtDescription, "Cómputo Raytracing");
    
    // Zona Tensor Cores: Laterales Izquierda/Derecha
    const tensorHoverGeo1 = new THREE.BoxGeometry(0.35, 0.06, 0.9);
    const tensorHoverMesh1 = new THREE.Mesh(tensorHoverGeo1, new THREE.MeshBasicMaterial({ visible: false }));
    tensorHoverMesh1.position.set(-0.525, 0.11, 0);
    gpuGroup.add(tensorHoverMesh1);
    
    const tensorHoverMesh2 = tensorHoverMesh1.clone();
    tensorHoverMesh2.position.x = 0.525;
    gpuGroup.add(tensorHoverMesh2);
    
    const tensorDescription = "544 Tensor Cores de 2da generación. Realizan multiplicaciones matriciales de precisión mixta acelerando algoritmos de Inteligencia Artificial para DLSS (Deep Learning Super Sampling) y reduciendo el ruido visual en Raytracing en microsegundos.";
    this.registerInteractive(tensorHoverMesh1, "tensor_cores", "Tensor Cores (544 Cores)", tensorDescription, "Procesamiento de IA", { "Núcleos Totales": "544 Cores", "Operación": "Multiplicación de matrices 16x16 (FP16/FP32)", "Rendimiento Tensor": "107.5 Tensor TFLOPS" });
    this.registerInteractive(tensorHoverMesh2, "tensor_cores", "Tensor Cores (544 Cores)", tensorDescription, "Procesamiento de IA");
  }
  
  // 3. CHIPS DE MEMORIA VRAM (GDDR6)
  buildVRAM() {
    // 11 Chips de VRAM colocados en U (3 a la izquierda, 3 a la derecha, 5 arriba)
    const vramGeo = new THREE.BoxGeometry(0.65, 0.06, 0.55);
    
    const positions = [
      // Lateral izquierdo
      { x: -1.7, y: 0.04, z: -0.7 },
      { x: -1.7, y: 0.04, z: 0.0 },
      { x: -1.7, y: 0.04, z: 0.7 },
      // Lateral derecho
      { x: 1.3, y: 0.04, z: -0.7 },
      { x: 1.3, y: 0.04, z: 0.0 },
      { x: 1.3, y: 0.04, z: 0.7 },
      // Fila superior
      { x: -1.0, y: 0.04, z: -1.4 },
      { x: -0.5, y: 0.04, z: -1.4 },
      { x: 0.0, y: 0.04, z: -1.4 },
      { x: 0.5, y: 0.04, z: -1.4 },
      { x: 1.0, y: 0.04, z: -1.4 }
    ];
    
    positions.forEach((pos, idx) => {
      const vramMesh = new THREE.Mesh(vramGeo, this.chipBlack);
      vramMesh.position.set(pos.x, pos.y, pos.z);
      this.pcbGroup.add(vramMesh);
      
      this.registerInteractive(
        vramMesh,
        `vram_${idx}`,
        "Memoria GDDR6 (11 GB)",
        "Chips de memoria GDDR6 de alta velocidad. Suman 11 GB de capacidad funcionando a 14 Gbps sobre un bus de 352 bits, lo que permite un ancho de banda masivo de 616 GB/s.",
        "Memoria de Video",
        { "Capacidad Total": "11 GB GDDR6", "Velocidad": "14 Gbps", "Bus de Datos": "352 bits", "Ancho de Banda": "616.4 GB/s" }
      );
    });
  }
  
  // 4. VRM (VOLTAGE REGULATOR MODULES) Y CONDENSADORES
  buildVRM() {
    const vrmGroup = new THREE.Group();
    vrmGroup.position.set(2.2, 0.04, 0.0);
    this.pcbGroup.add(vrmGroup);
    
    // Inductores (Chokes cúbicos negros)
    const chokeGeo = new THREE.BoxGeometry(0.24, 0.25, 0.24);
    // Condensadores electrolíticos cilíndricos
    const capGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.35, 12);
    
    const count = 13; // Sistema VRM de 13 fases
    for (let i = 0; i < count; i++) {
      const zOffset = (i - (count - 1) / 2) * 0.32;
      
      // Crear Inductor
      const choke = new THREE.Mesh(chokeGeo, this.metalDark);
      choke.position.set(0.0, 0.12, zOffset);
      vrmGroup.add(choke);
      
      // Crear Condensador
      const cap = new THREE.Mesh(capGeo, this.silverCap);
      cap.position.set(0.4, 0.17, zOffset);
      cap.rotation.x = Math.PI / 2; // Acostados en el PCB
      vrmGroup.add(cap);
      
      // Registrar elementos interactivos
      const vrmDescription = "Sistema de reguladores de voltaje (VRM) de 13 fases iMON DrMOS. Convierte los 12V de la fuente a voltajes ultraestables de ~1V para alimentar dinamicamente a la GPU Turing sin fluctuaciones.";
      this.registerInteractive(
        choke,
        `vrm_choke_${i}`,
        "Inductores de Fase (Filtro VRM)",
        vrmDescription,
        "Fases de Alimentación",
        { "Fases Totales": "13 Fases", "Tecnología": "iMON DrMOS", "Estabilidad": "Ultra-baja fluctuación" }
      );
    }
  }
  
  // 5. CAPA INTERMEDIA: DISIPADOR DE ALUMINIO Y TUBOS DE COBRE
  buildHeatsink() {
    // Bloque central de cobre (vapor chamber) que hace contacto
    const coreBlockGeo = new THREE.BoxGeometry(2.4, 0.15, 2.4);
    const coreBlock = new THREE.Mesh(coreBlockGeo, this.metalCopper);
    coreBlock.position.set(-0.2, 0.07, 0.0);
    this.heatsinkGroup.add(coreBlock);
    
    this.registerInteractive(
      coreBlock,
      "vapor_chamber",
      "Cámara de Vapor (Cobre)",
      "Base masiva de cobre electrolítico sellada al vacío que cubre la GPU y los chips VRAM. Contiene una mínima cantidad de agua destilada que se evapora y condensa rápidamente para transferir calor de forma ultrarrápida.",
      "Sistema de Refrigeración",
      { "Material": "Cobre Electrolítico", "Tecnología": "Vapor Chamber sellada", "Efecto": "Conductividad térmica 5x mayor que el cobre sólido" }
    );
    
    // Tuberías de calor (Heatpipes de Cobre)
    // 4 tubos curvados a lo largo del disipador
    const pipeGeo = new THREE.CylinderGeometry(0.12, 0.12, 8.8, 16);
    const pipeYPositions = [-1.5, -0.6, 0.6, 1.5];
    
    pipeYPositions.forEach((zPos, idx) => {
      const pipe = new THREE.Mesh(pipeGeo, this.metalCopper);
      pipe.rotation.z = Math.PI / 2; // Horizontal
      pipe.position.set(-0.2, 0.2, zPos);
      this.heatsinkGroup.add(pipe);
      
      this.registerInteractive(
        pipe,
        `heatpipe_${idx}`,
        "Tubos de Calor (Heatpipes de Cobre)",
        "Tuberías capilares de cobre selladas que transportan rápidamente el calor latente desde la cámara de vapor hacia las secciones alejadas del disipador de aletas.",
        "Sistema de Refrigeración",
        { "Diámetro": "6mm y 8mm de grosor", "Material": "Cobre de alta pureza", "Flujo Térmico": "Bifásico (Líquido/Gas)" }
      );
    });
    
    // Aletas disipadoras de aluminio (Heatsink)
    // Cientos de finas aletas de aluminio paralelas.
    // Usamos mallas instanciadas o simplemente una secuencia de cajas para dibujar la textura.
    const finCount = 50;
    const finGeo = new THREE.BoxGeometry(0.06, 0.8, 4.4);
    
    const heatsinkMaterial = new THREE.MeshStandardMaterial({
      color: 0xa5a5b5,
      metalness: 0.9,
      roughness: 0.35
    });
    
    for (let i = 0; i < finCount; i++) {
      const xOffset = -4.5 + (i / (finCount - 1)) * 9.0;
      
      // Evitar bloquear el disipador donde están las aspas o la cámara de vapor
      const fin = new THREE.Mesh(finGeo, heatsinkMaterial);
      fin.position.set(xOffset, 0.6, 0.0);
      this.heatsinkGroup.add(fin);
      
      // Añadir interactividad a un disipador agrupado
      if (i === 25) {
        this.registerInteractive(
          fin,
          "heatsink",
          "Aletas Disipadoras de Aluminio",
          "Bloque denso de aletas de aluminio paralelas que maximizan la superficie de transferencia térmica expuesta al aire frío proveniente de los ventiladores axiales.",
          "Sistema de Refrigeración",
          { "Aletas": "~50 placas de aluminio", "Área de Disipación": "Ampliada 8x", "Diseño": "Aero-optimizado" }
        );
      }
    }
  }
  
  // 6. CAPA SUPERIOR: CARCASA (SHROUD) FOUNDERS EDITION
  buildShroud() {
    const shroudMat = new THREE.MeshStandardMaterial({
      color: 0x4a4e58,
      metalness: 0.98,
      roughness: 0.25
    });
    
    const darkAccentsMat = new THREE.MeshStandardMaterial({
      color: 0x0f0f12,
      metalness: 0.7,
      roughness: 0.5
    });
    
    // Marco exterior principal de la carcasa (Founders Edition)
    // Bloque exterior con aberturas cilíndricas para ventiladores
    const faceGeo = new THREE.BoxGeometry(10.2, 0.4, 5.1);
    const shroudBase = new THREE.Mesh(faceGeo, shroudMat);
    shroudBase.position.set(0.0, 1.1, 0.0);
    this.shroudGroup.add(shroudBase);
    
    this.registerInteractive(
      shroudBase,
      "shroud",
      "Carcasa Founders Edition",
      "Cubierta de aluminio fundido a presión de primera calidad con acabados anodizados y corte de diamante. Protege los componentes y canaliza el flujo de aire de forma eficiente.",
      "Estructura Exterior",
      { "Material": "Aluminio fundido a presión", "Estilo": "RTX Founders Edition", "Acabado": "Metal cepillado bicolor" }
    );
    
    // Logo de GeForce RTX en el lateral exterior
    const logoGeo = new THREE.BoxGeometry(2.0, 0.2, 0.1);
    const logoMesh = new THREE.Mesh(logoGeo, new THREE.MeshStandardMaterial({
      color: 0x00ffcc,
      emissive: 0x00d9ff,
      emissiveIntensity: 1.5,
      roughness: 0.2
    }));
    logoMesh.position.set(0.0, 1.15, -2.55); // Lateral izquierdo
    this.shroudGroup.add(logoMesh);
    
    this.registerInteractive(
      logoMesh,
      "rtx_logo",
      "Emblema Iluminado 'GEFORCE RTX'",
      "Icono distintivo lateral de NVIDIA GeForce RTX iluminado por LEDs RGB de precisión. En este laboratorio, brilla en cian neón en lugar del verde estándar de NVIDIA.",
      "Elementos Estéticos",
      { "Iluminación": "LED RGB Personalizable", "Estilo": "Cian Neón Cyber", "Tensión": "5V LED Directo" }
    );
    
    // Detalles embellecedores negros alrededor de los ventiladores
    const detailGeo = new THREE.RingGeometry(1.0, 1.2, 32);
    detailGeo.rotateX(-Math.PI / 2); // Acostado
    
    const detailRing1 = new THREE.Mesh(detailGeo, darkAccentsMat);
    detailRing1.position.set(-2.2, 1.31, 0.0);
    this.shroudGroup.add(detailRing1);
    
    const detailRing2 = detailRing1.clone();
    detailRing2.position.x = 2.2;
    this.shroudGroup.add(detailRing2);
  }
  
  // 7. VENTILADORES AXIALES DOBLES (ANIMADOS)
  buildFans() {
    const fanCount = 2;
    const fanPositionsX = [-2.2, 2.2];
    
    for (let f = 0; f < fanCount; f++) {
      const fanGroup = new THREE.Group();
      fanGroup.position.set(fanPositionsX[f], 1.25, 0.0);
      this.shroudGroup.add(fanGroup);
      
      // Motor central del ventilador
      const hubGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.12, 24);
      const hubMesh = new THREE.Mesh(hubGeo, this.metalDark);
      fanGroup.add(hubMesh);
      
      // Placa plateada central del motor
      const centerDecalGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.02, 24);
      const centerDecal = new THREE.Mesh(centerDecalGeo, this.metalChrome);
      centerDecal.position.y = 0.065;
      fanGroup.add(centerDecal);
      
      // 13 aspas aero-optimizadas
      const bladeGeo = new THREE.BoxGeometry(0.08, 0.015, 0.85);
      bladeGeo.translate(0, 0, 0.45); // Desplazar origen para rotar desde el centro
      
      const bladeCount = 13;
      for (let b = 0; b < bladeCount; b++) {
        const bladeMesh = new THREE.Mesh(bladeGeo, this.chipBlack);
        
        const angle = (b / bladeCount) * Math.PI * 2;
        bladeMesh.rotation.y = angle;
        bladeMesh.rotation.x = Math.PI / 6; // Inclinación aerodinámica
        
        fanGroup.add(bladeMesh);
      }
      
      this.registerInteractive(
        hubMesh,
        `fan_${f}`,
        `Ventilador Axial ${f + 1} (85mm)`,
        "Ventilador de doble cojinete de bolas con 13 aspas optimizadas aerodinamicamente. Empuja aire frio directamente a traves de las aletas del disipador de forma silenciosa.",
        "Sistema de Refrigeración",
        { "Diámetro": "85mm", "Aspas": "13 aspas curvas", "Rodamiento": "Doble rodamiento de bolas" }
      );
      
      // Guardar referencia para animarlos en update()
      this.fans.push(fanGroup);
    }
  }
  
  // OBTENER OBJETOS DE INTERACCIÓN
  getRaycastableObjects() {
    return this.raycastableObjects;
  }
  
  // ACTUALIZAR ANIMACIONES EN CADA FRAME
  update(time, fanSpeedMultiplier = 1.0, isExplodedManual = false, manualSliderValue = 0.0) {
    // 1. Animar el giro de los ventiladores axiales
    this.fans.forEach((fan, idx) => {
      // Girar en torno a su eje Y local
      const dir = (idx === 0) ? 1 : -1; // Los ventiladores giran en direcciones opuestas para equilibrar presión estática
      fan.rotation.y += 0.05 * fanSpeedMultiplier * dir;
    });
    
    // 2. Gestionar posición física para Vista Explotada
    if (isExplodedManual) {
      this.targetExplodedProgress = manualSliderValue;
    }
    
    // Interpolación lineal suave (Lerp) para movimiento fluido de las piezas
    this.explodedProgress += (this.targetExplodedProgress - this.explodedProgress) * 0.08;
    
    // Aplicar desplazamientos en el eje vertical Y
    // Capa de Disipador (Heatsink)
    this.heatsinkGroup.position.y = this.explodedProgress * 1.8;
    
    // Capa de Carcasa y Ventiladores (Shroud)
    this.shroudGroup.position.y = this.explodedProgress * 3.4;
    
    // Actualizar uniform uTime en los shaders
    if (this.pcbMaterial.uniforms.uTime) {
      this.pcbMaterial.uniforms.uTime.value = time * 0.001;
    }
    if (this.siliconMaterial.uniforms.uTime) {
      this.siliconMaterial.uniforms.uTime.value = time * 0.001;
    }
  }
  
  // ACTIVAR EL MODO DE EXPLOSIÓN AUTOMÁTICA
  toggleExploded() {
    if (this.targetExplodedProgress > 0.5) {
      this.targetExplodedProgress = 0.0;
    } else {
      this.targetExplodedProgress = 1.0;
    }
    return this.targetExplodedProgress;
  }
  
  // CAMBIAR A MODO WIREFRAME O NORMAL
  setMaterialsMode(mode) {
    // mode: 'normal' | 'wireframe' | 'rt'
    const isWireframe = (mode === 'wireframe');
    
    // 1. Cambiar uniform en el shader de silicio
    if (this.siliconMaterial.uniforms.uViewMode) {
      this.siliconMaterial.uniforms.uViewMode.value = (mode === 'rt') ? 1 : (mode === 'wireframe' ? 2 : 0);
    }
    
    // 2. Ajustar material PCB
    this.pcbMaterial.wireframe = isWireframe;
    
    // 3. Recorrer materiales estándar y ajustar su wireframe
    const standardMaterials = [
      this.metalDark, 
      this.metalChrome, 
      this.metalCopper, 
      this.goldPins, 
      this.chipBlack, 
      this.silverCap
    ];
    
    standardMaterials.forEach(mat => {
      mat.wireframe = isWireframe;
    });
  }
}

// Exportar para que app.js lo importe
if (typeof module !== 'undefined') {
  module.exports = GPUModelBuilder;
}
