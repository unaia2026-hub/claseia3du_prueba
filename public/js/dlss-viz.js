// Módulo de simulación y renderizado interactivo para Deep Learning y DLSS
// Administra el grafo de la red neuronal y la vista comparativa TAA vs DLSS

class DLSSVisualizer {
  constructor() {
    this.neuralCanvas = document.getElementById('neural-canvas');
    this.compCanvas = document.getElementById('comp-canvas');
    
    if (!this.neuralCanvas || !this.compCanvas) return;
    
    this.ctxNeural = this.neuralCanvas.getContext('2d');
    this.ctxComp = this.compCanvas.getContext('2d');
    
    // Variables del Grafo Neuronal
    this.nodes = [];
    this.connections = [];
    this.particles = [];
    this.inferenceSpeed = 1.0;
    
    // Configuración del Grafo
    this.initNeuralNetwork();
    
    // Variables de la Comparativa TAA vs DLSS
    this.splitRatio = 0.5; // Posición de la barra divisoria
    this.compRotation = 0.0;
    this.zoomScale = 1.0;
    this.isCompHovered = false;
    
    // Suscribir eventos de los elementos UI
    this.setupEvents();
    
    // Iniciar bucle de animación
    this.animate();
  }
  
  setupEvents() {
    // 1. Control deslizante de velocidad de inferencia
    const speedSlider = document.getElementById('inference-speed');
    if (speedSlider) {
      speedSlider.addEventListener('input', (e) => {
        this.inferenceSpeed = parseFloat(e.target.value);
        const valSpan = speedSlider.previousElementSibling.querySelector('.slider-val');
        if (valSpan) valSpan.textContent = this.inferenceSpeed.toFixed(1) + 'x';
      });
    }
    
    // 2. Control deslizante comparativo TAA vs DLSS
    const compSlider = document.getElementById('comp-slider');
    if (compSlider) {
      compSlider.addEventListener('input', (e) => {
        this.splitRatio = parseFloat(e.target.value) / 100;
      });
    }
    
    // Manejar redimensionamiento de ventanas
    window.addEventListener('resize', () => this.resizeCanvases());
    this.resizeCanvases();
    
    // Pestañas (Tabs) de la derecha
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        const targetId = tab.dataset.tab;
        document.querySelectorAll('.tab-content').forEach(content => {
          content.classList.remove('active');
        });
        document.getElementById(`${targetId}-tab`).classList.add('active');
      });
    });
  }
  
  resizeCanvases() {
    // Ajustar resolución de pixeles físicos para pantallas Retina/HD
    const dpr = window.devicePixelRatio || 1;
    
    // Canvas Neuronal
    const neuralWidth = this.neuralCanvas.parentElement.clientWidth;
    const neuralHeight = this.neuralCanvas.parentElement.clientHeight || 200;
    this.neuralCanvas.width = neuralWidth * dpr;
    this.neuralCanvas.height = neuralHeight * dpr;
    this.ctxNeural.scale(dpr, dpr);
    this.neuralWidth = neuralWidth;
    this.neuralHeight = neuralHeight;
    
    // Canvas Comparativo
    const compWidth = this.compCanvas.parentElement.clientWidth;
    const compHeight = this.compCanvas.parentElement.clientHeight || 180;
    this.compCanvas.width = compWidth * dpr;
    this.compCanvas.height = compHeight * dpr;
    this.ctxComp.scale(dpr, dpr);
    this.compWidth = compWidth;
    this.compHeight = compHeight;
    
    // Reubicar nodos tras redimensionamiento
    this.repositionNodes();
  }
  
  // 1. INICIALIZAR LA RED NEURONAL DE DLSS
  initNeuralNetwork() {
    // Capas de la Red:
    // Capa 0: Inputs (3 nodos: Frame Actual Pixelado, Frame Anterior Estable, Vectores Movimiento)
    // Capa 1: Tensor Cores Ocultos (5 nodos)
    // Capa 2: Tensor Cores Ocultos (5 nodos)
    // Capa 3: Output (1 nodo: Frame Reconstruido UHD)
    
    this.layerLayout = [3, 5, 5, 1];
    this.repositionNodes();
  }
  
  repositionNodes() {
    if (!this.neuralWidth) return;
    
    this.nodes = [];
    this.connections = [];
    
    const layerCount = this.layerLayout.length;
    const xSpacing = this.neuralWidth / (layerCount + 0.3);
    
    // Nombres personalizados de los Nodos para mostrar al hover o renderizar
    const nodeLabels = [
      ["Frame N-1", "Low-Res Frame N", "Motion Vectors"], // Input
      ["Conv2D 1", "Weights Alpha", "Feature Map A", "Denoise Filter", "ResNet 1"], // Oculta 1
      ["Conv2D 2", "Feedback Link", "Feature Map B", "Upscaler Core", "ResNet 2"], // Oculta 2
      ["UHD Frame"] // Output
    ];
    
    // Crear Nodos
    for (let layerIdx = 0; layerIdx < layerCount; layerIdx++) {
      const nodeCount = this.layerLayout[layerIdx];
      const ySpacing = this.neuralHeight / (nodeCount + 1);
      
      for (let nodeIdx = 0; nodeIdx < nodeCount; nodeIdx++) {
        this.nodes.push({
          id: `${layerIdx}_${nodeIdx}`,
          x: xSpacing * (layerIdx + 0.65),
          y: ySpacing * (nodeIdx + 1),
          layer: layerIdx,
          label: nodeLabels[layerIdx][nodeIdx],
          pulseIntensity: 0.0,
          color: layerIdx === 0 ? '#00d9ff' : (layerIdx === 3 ? '#ffffff' : '#bf46ff')
        });
      }
    }
    
    // Crear Sinapsis (Conexiones de Red Densa)
    for (let i = 0; i < this.nodes.length; i++) {
      const nodeA = this.nodes[i];
      for (let j = 0; j < this.nodes.length; j++) {
        const nodeB = this.nodes[j];
        
        // Conectar solo a la siguiente capa
        if (nodeB.layer === nodeA.layer + 1) {
          this.connections.push({
            from: nodeA,
            to: nodeB,
            weight: 0.2 + Math.random() * 0.8,
            activity: 0.1
          });
        }
      }
    }
  }
  
  // RENDERIZAR ESTRUCTURA DE RED NEURONAL EN CANVAS
  drawNeuralNetwork(time) {
    const ctx = this.ctxNeural;
    ctx.clearRect(0, 0, this.neuralWidth, this.neuralHeight);
    
    // 1. Dibujar enlaces de sinapsis
    ctx.lineWidth = 0.5;
    this.connections.forEach(conn => {
      ctx.strokeStyle = `rgba(191, 70, 255, ${0.05 + conn.weight * 0.12})`;
      if (conn.from.layer === 0) {
        ctx.strokeStyle = `rgba(0, 217, 255, ${0.05 + conn.weight * 0.1})`;
      }
      ctx.beginPath();
      ctx.moveTo(conn.from.x, conn.from.y);
      ctx.lineTo(conn.to.x, conn.to.y);
      ctx.stroke();
    });
    
    // Generar partículas de datos en movimiento
    if (Math.random() < 0.18 * this.inferenceSpeed) {
      const randomConn = this.connections[Math.floor(Math.random() * this.connections.length)];
      if (randomConn) {
        this.particles.push({
          x: randomConn.from.x,
          y: randomConn.from.y,
          target: randomConn.to,
          speed: (0.015 + Math.random() * 0.02) * this.inferenceSpeed,
          progress: 0.0,
          color: randomConn.from.layer === 0 ? '#00d9ff' : '#bf46ff'
        });
      }
    }
    
    // 2. Dibujar partículas de información activas
    this.particles.forEach((part, index) => {
      part.progress += part.speed;
      
      if (part.progress >= 1.0) {
        // La partícula llega a su neurona destino e induce un pulso
        part.target.pulseIntensity = 1.0;
        this.particles.splice(index, 1);
        return;
      }
      
      // Interpolación lineal simple de la posición
      const currentX = part.x + (part.target.x - part.x) * part.progress;
      const currentY = part.y + (part.target.y - part.y) * part.progress;
      
      ctx.beginPath();
      ctx.arc(currentX, currentY, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = part.color;
      ctx.shadowBlur = 6;
      ctx.shadowColor = part.color;
      ctx.fill();
      ctx.shadowBlur = 0; // Reset shadow
    });
    
    // 3. Dibujar nodos neuronales
    this.nodes.forEach(node => {
      // Disminuir suavemente el destello
      node.pulseIntensity *= 0.92;
      
      const nodeRadius = node.layer === 3 ? 7 : (node.layer === 0 ? 5.5 : 4.5);
      const pulseSize = nodeRadius + node.pulseIntensity * 6;
      
      // Resplandor exterior pulsante
      if (node.pulseIntensity > 0.05) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, pulseSize, 0, Math.PI * 2);
        ctx.fillStyle = node.layer === 0 ? 'rgba(0, 217, 255, 0.25)' : 'rgba(191, 70, 255, 0.25)';
        ctx.fill();
      }
      
      // Núcleo del Nodo
      ctx.beginPath();
      ctx.arc(node.x, node.y, nodeRadius, 0, Math.PI * 2);
      ctx.fillStyle = node.color;
      ctx.shadowBlur = 4;
      ctx.shadowColor = node.color;
      ctx.fill();
      ctx.shadowBlur = 0;
      
      // Textos técnicos
      ctx.font = "8px 'JetBrains Mono'";
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'center';
      
      // Ajuste de posición del texto para que no se superponga
      if (node.layer === 0) {
        ctx.textAlign = 'right';
        ctx.fillText(node.label, node.x - 10, node.y + 3);
      } else if (node.layer === 3) {
        ctx.textAlign = 'left';
        ctx.fillText(node.label, node.x + 12, node.y + 3);
      } else {
        // Ocultar etiquetas intermedias para limpiar la interfaz si está muy colapsado
        if (node.pulseIntensity > 0.3) {
          ctx.fillText(node.label, node.x, node.y - 10);
        }
      }
    });
  }
  
  // 2. ACTUALIZAR LOS 544 TENSOR CORES (INTERFAZ DE DOTS)
  updateTensorGrid(time) {
    const dots = document.querySelectorAll('.tensor-dot');
    if (!dots.length) return;
    
    // Modificar aleatoriamente el estado encendido/apagado de los puntos
    // Simula una matriz multiplicadora en paralelo muy activa.
    // La cantidad de actividad está ligada a la velocidad de inferencia configurada
    dots.forEach((dot, idx) => {
      const activeProbability = 0.12 * this.inferenceSpeed;
      const seed = Math.sin(idx + time * 0.005) * Math.cos(idx * 0.7);
      
      if (seed > 1.0 - activeProbability * 2.0) {
        dot.classList.add('active');
        // Asignar variaciones de opacidad para dinamismo
        dot.style.opacity = (0.5 + Math.random() * 0.5).toFixed(2);
      } else {
        dot.classList.remove('active');
        dot.style.opacity = '1';
      }
    });
  }
  
  // 3. COMPARATIVA INTERACTIVA TAA VS DLSS (RUSH DE JITTER Y RECONSTRUCCIÓN)
  drawComparativeView(time) {
    const ctx = this.ctxComp;
    const w = this.compWidth;
    const h = this.compHeight;
    
    if (!w || !h) return;
    
    ctx.clearRect(0, 0, w, h);
    
    // Rotación del elemento 3D de test (un cubo en perspectiva renderizado en 2D)
    this.compRotation += 0.008;
    
    const splitX = w * this.splitRatio;
    
    // DIBUJAR LADO TAA (Izquierdo) - Renderizado pixelado, borroso, con dientes de sierra
    this.renderSide(ctx, w, h, time, 'taa', 0, splitX);
    
    // DIBUJAR LADO DLSS (Derecho) - Renderizado nítido, limpio, ultra estable
    this.renderSide(ctx, w, h, time, 'dlss', splitX, w);
    
    // Dibujar línea divisoria táctica (cyberpunk slider divider)
    ctx.strokeStyle = 'rgba(0, 217, 255, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#00d9ff';
    ctx.beginPath();
    ctx.moveTo(splitX, 0);
    ctx.lineTo(splitX, h);
    ctx.stroke();
    ctx.shadowBlur = 0; // Reset
    
    // Marcador del mango divisorio central
    ctx.fillStyle = '#00d9ff';
    ctx.beginPath();
    ctx.arc(splitX, h / 2, 6, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.strokeStyle = '#050508';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(splitX, h / 2, 6, 0, Math.PI * 2);
    ctx.stroke();
    
    // Etiquetas de los Modos flotantes
    ctx.font = "bold 10px 'Space Grotesk'";
    ctx.fillStyle = '#94a3b8';
    
    ctx.textAlign = 'left';
    ctx.fillText("TAA (1080p Nativo + Ghosting)", 10, 20);
    
    ctx.textAlign = 'right';
    ctx.fillText("DLSS 2.0 (Reconstruido por IA a 4K)", w - 10, 20);
  }
  
  renderSide(ctx, w, h, time, mode, clipMinX, clipMaxX) {
    ctx.save();
    
    // Recortar la zona de dibujo correspondiente a este lado
    ctx.beginPath();
    ctx.rect(clipMinX, 0, clipMaxX - clipMinX, h);
    ctx.clip();
    
    // Fondo oscuro tecnológico local
    ctx.fillStyle = mode === 'taa' ? '#030306' : '#06060c';
    ctx.fillRect(0, 0, w, h);
    
    // Dibujar cuadrícula sutil en el fondo
    ctx.strokeStyle = mode === 'taa' ? 'rgba(0, 217, 255, 0.02)' : 'rgba(191, 70, 255, 0.03)';
    ctx.lineWidth = 0.5;
    const gridSpacing = 16;
    for (let x = 0; x < w; x += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    
    // Parámetros de simulación de rotación 3D en 2D
    const centerX = w / 2;
    const centerY = h / 2;
    const size = 55;
    
    // Nodos tridimensionales de un octaedro
    const vertices = [
      { x: 0, y: -1, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 0, z: -1 },
      { x: 0, y: 1, z: 0 }
    ];
    
    const edges = [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [5, 1], [5, 2], [5, 3], [5, 4],
      [1, 2], [2, 3], [3, 4], [4, 1]
    ];
    
    // Aplicar matriz de rotación
    const angleX = this.compRotation * 0.8;
    const angleY = this.compRotation;
    
    const rotatedVertices = vertices.map(v => {
      // Rotar Y
      let x1 = v.x * Math.cos(angleY) - v.z * Math.sin(angleY);
      let z1 = v.x * Math.sin(angleY) + v.z * Math.cos(angleY);
      
      // Rotar X
      let y2 = v.y * Math.cos(angleX) - z1 * Math.sin(angleX);
      let z2 = v.y * Math.sin(angleX) + z1 * Math.cos(angleX);
      
      // Perspectiva simple
      const f = 200 / (200 + z2 * size);
      
      // Jitter (vibración de subpixel de TAA)
      let jitterX = 0;
      let jitterY = 0;
      if (mode === 'taa') {
        // En TAA nativo sin IA hay temblor de cámara temporal para acumular datos
        jitterX = Math.sin(time * 0.12) * 1.5;
        jitterY = Math.cos(time * 0.09) * 1.5;
      }
      
      return {
        x: centerX + x1 * size * f + jitterX,
        y: centerY + y2 * size * f + jitterY
      };
    });
    
    // Dibujar las aristas del objeto
    ctx.beginPath();
    edges.forEach(edge => {
      const vA = rotatedVertices[edge[0]];
      const vB = rotatedVertices[edge[1]];
      ctx.moveTo(vA.x, vA.y);
      ctx.lineTo(vB.x, vB.y);
    });
    
    if (mode === 'taa') {
      // LADO TAA: Dientes de sierra, estela borrosa, color cian apagado
      ctx.strokeStyle = '#00afcc';
      ctx.lineWidth = 3.5;
      
      // Simular pixelación forzando trazos gruesos desalineados o desenfoque
      ctx.shadowBlur = 10;
      ctx.shadowColor = 'rgba(0, 175, 204, 0.4)';
      ctx.stroke();
      
      // Estela fantasma (Ghosting temporal de TAA)
      ctx.strokeStyle = 'rgba(0, 175, 204, 0.25)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      edges.forEach(edge => {
        const vA = rotatedVertices[edge[0]];
        const vB = rotatedVertices[edge[1]];
        // Dibujar desplazado en la trayectoria de movimiento anterior
        ctx.moveTo(vA.x - 3.5, vA.y - 1.5);
        ctx.lineTo(vB.x - 3.5, vB.y - 1.5);
      });
      ctx.stroke();
      
    } else {
      // LADO DLSS: Líneas ultra finas vectoriales perfectas, color morado brillante con halo
      ctx.strokeStyle = '#bf46ff';
      ctx.lineWidth = 1.0;
      ctx.shadowBlur = 6;
      ctx.shadowColor = '#bf46ff';
      ctx.stroke();
      
      // Líneas internas secundarias de rejilla nítidas para simbolizar alta resolución
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 0.5;
      ctx.shadowBlur = 0;
      ctx.beginPath();
      // Unir vértices cruzados que el octaedro estándar no tiene
      ctx.moveTo(rotatedVertices[0].x, rotatedVertices[0].y);
      ctx.lineTo(rotatedVertices[5].x, rotatedVertices[5].y);
      ctx.moveTo(rotatedVertices[1].x, rotatedVertices[1].y);
      ctx.lineTo(rotatedVertices[3].x, rotatedVertices[3].y);
      ctx.moveTo(rotatedVertices[2].x, rotatedVertices[2].y);
      ctx.lineTo(rotatedVertices[4].x, rotatedVertices[4].y);
      ctx.stroke();
      
      // Dibujar micro-puntos en los nodos para reflejar precisión
      ctx.fillStyle = '#ffffff';
      rotatedVertices.forEach(v => {
        ctx.beginPath();
        ctx.arc(v.x, v.y, 2.0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    
    ctx.restore();
  }
  
  // BUCLE DE ANIMACIÓN
  animate() {
    const time = Date.now();
    
    // Dibujar componentes
    this.drawNeuralNetwork(time);
    this.updateTensorGrid(time);
    this.drawComparativeView(time);
    
    requestAnimationFrame(() => this.animate());
  }
}

// Iniciar visualizador automáticamente al cargar script
window.addEventListener('DOMContentLoaded', () => {
  window.dlssViz = new DLSSVisualizer();
});
