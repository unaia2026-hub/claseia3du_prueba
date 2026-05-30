// Shaders personalizados GLSL para efectos de alta fidelidad

const GPUShaders = {
  // 1. SHADER DE SILICIO ENERGIZADO (GPU DIE)
  siliconCore: {
    uniforms: {
      uTime: { value: 0 },
      uActivity: { value: 1.0 },
      uHoveredSection: { value: 0.0 }, // 0: ninguna, 1: CUDA Cores, 2: RT Cores, 3: Tensor Cores
      uViewMode: { value: 0 } // 0: Normal, 1: Raytracing, 2: Wireframe
    },
    
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    
    fragmentShader: `
      uniform float uTime;
      uniform float uActivity;
      uniform float uHoveredSection;
      uniform int uViewMode;
      
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      
      // Función para generar pseudo-ruido
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      
      // Dibujar grilla binaria
      float drawGrid(vec2 uv, float cols, float rows, float speed) {
        vec2 st = uv * vec2(cols, rows);
        vec2 ipos = floor(st);
        vec2 fpos = fract(st);
        
        float val = hash(ipos + floor(uTime * speed));
        
        // Bordes de la celda
        float border = step(0.08, fpos.x) * step(0.08, fpos.y);
        
        return border * (val > 0.4 ? val : 0.0);
      }
      
      void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);
        
        // Efecto Fresnel para apariencia de vidrio/silicio reflectante
        float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);
        
        // Coordenadas UV centradas
        vec2 uv = vUv;
        
        // Definición de las regiones del chip RTX 2080 Ti
        // - CUDA Cores ocupan el centro (grilla fina cian)
        // - Tensor Cores en los laterales (grilla gruesa morada)
        // - RT Cores en los bordes superior/inferior (grilla mediana roja)
        
        vec3 finalColor = vec3(0.08, 0.08, 0.12); // Base metalizada oscura
        
        // 1. ZONA CUDA CORES (Centro)
        float isCuda = step(0.18, uv.x) * step(0.18, 1.0 - uv.x) * step(0.15, uv.y) * step(0.15, 1.0 - uv.y);
        if (isCuda > 0.0) {
          float grid = drawGrid(uv, 32.0, 32.0, 8.0 * uActivity);
          vec3 cudaColor = vec3(0.0, 0.85, 1.0) * grid * 1.5;
          
          // Resaltar al hover
          if (uHoveredSection == 1.0) {
            cudaColor *= 1.8 + 0.5 * sin(uTime * 15.0);
          }
          finalColor = mix(finalColor, cudaColor, 0.85);
        }
        
        // 2. ZONA TENSOR CORES (Laterales izquierdo y derecho)
        float isTensor = (step(uv.x, 0.18) + step(0.82, uv.x)) * step(0.15, uv.y) * step(0.15, 1.0 - uv.y);
        if (isTensor > 0.0) {
          float grid = drawGrid(uv, 14.0, 18.0, 4.0 * uActivity);
          vec3 tensorColor = vec3(0.75, 0.15, 1.0) * grid * 1.6;
          
          if (uHoveredSection == 3.0) {
            tensorColor *= 1.8 + 0.5 * sin(uTime * 15.0);
          }
          finalColor = mix(finalColor, tensorColor, 0.85);
        }
        
        // 3. ZONA RT CORES (Bordes superior e inferior)
        float isRt = (step(uv.y, 0.15) + step(0.85, uv.y));
        if (isRt > 0.0) {
          float grid = drawGrid(uv, 24.0, 8.0, 5.0 * uActivity);
          vec3 rtColor = vec3(1.0, 0.15, 0.15) * grid * 1.4;
          
          if (uHoveredSection == 2.0) {
            rtColor *= 1.8 + 0.5 * sin(uTime * 15.0);
          }
          finalColor = mix(finalColor, rtColor, 0.85);
        }
        
        // Añadir destellos dorados en las uniones metálicas
        float borderLines = step(0.98, uv.x) + step(uv.x, 0.02) + step(0.98, uv.y) + step(uv.y, 0.02);
        if (borderLines > 0.0) {
          finalColor += vec3(0.9, 0.7, 0.2) * (0.5 + 0.5 * sin(uTime * 2.0));
        }
        
        // Mezclar reflejos Fresnel (brillo cristalino del silicio)
        vec3 skyColor = vec3(0.0, 0.5, 0.8) * fresnel * 0.8;
        if (uViewMode == 1) { // Modo Raytracing: resplandor rojo general
          skyColor += vec3(0.6, 0.0, 0.0) * fresnel * 1.2;
        }
        
        finalColor += skyColor;
        
        // En modo Wireframe, atenuar la base para destacar las líneas
        if (uViewMode == 2) {
          finalColor *= 0.15;
        }
        
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `
  },
  
  // 2. SHADER DE TRAZAS DE DATOS EN EL PCB
  pcbTraces: {
    uniforms: {
      uTime: { value: 0 },
      uTraceColor: { value: new THREE.Color(0x00d9ff) }
    },
    
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTraceColor;
      varying vec2 vUv;
      
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      
      void main() {
        vec2 uv = vUv;
        
        // Simular trazas de circuito ortogonales
        float traces = 0.0;
        
        // Crear líneas de circuito usando funciones senoidales y condicionales
        float gridX = floor(uv.x * 50.0) / 50.0;
        float lineActive = step(0.95, hash(vec2(gridX, 12.4)));
        
        if (lineActive > 0.0) {
          // Líneas que bajan verticales
          float lineX = abs(fract(uv.x * 50.0) - 0.5) * 2.0;
          float flow = step(0.96, fract(uv.y - uTime * 0.6 + hash(vec2(gridX))));
          traces += step(0.8, 1.0 - lineX) * flow;
        }
        
        float gridY = floor(uv.y * 50.0) / 50.0;
        float lineActiveY = step(0.95, hash(vec2(18.9, gridY)));
        
        if (lineActiveY > 0.0) {
          // Líneas horizontales
          float lineY = abs(fract(uv.y * 50.0) - 0.5) * 2.0;
          float flowY = step(0.96, fract(uv.x - uTime * 0.5 + hash(vec2(gridY))));
          traces += step(0.8, 1.0 - lineY) * flowY;
        }
        
        // Trazas doradas tenues de fondo
        float staticTraces = 0.0;
        float tracePattern = abs(sin(uv.x * 300.0) * sin(uv.y * 300.0));
        staticTraces = step(0.992, tracePattern) * 0.08;
        
        vec3 finalColor = vec3(0.02, 0.02, 0.04) + staticTraces * vec3(0.9, 0.7, 0.2); // Base verde-negra con oro estático
        
        // Trazas cian de alta velocidad activas
        if (traces > 0.0) {
          finalColor += uTraceColor * traces * 2.0;
        }
        
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `
  },
  
  // 3. SHADER DE VOLUMETRÍA DE RAYOS (LASERS DE RAYTRACING)
  rayBeam: {
    uniforms: {
      uTime: { value: 0 },
      uLaserColor: { value: new THREE.Color(0xff2222) }
    },
    
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vPosition;
      
      void main() {
        vUv = uv;
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uLaserColor;
      varying vec2 vUv;
      varying vec3 vPosition;
      
      void main() {
        // Un rayo que se atenúa en los bordes para verse volumétrico
        float glow = 1.0 - abs(vUv.x - 0.5) * 2.0;
        glow = pow(glow, 3.5);
        
        // Pulso a lo largo del rayo
        float pulse = sin(vUv.y * 30.0 - uTime * 15.0) * 0.5 + 0.5;
        pulse = pow(pulse, 4.0);
        
        // Combinar intensidad
        float intensity = glow * (0.6 + 0.4 * pulse);
        
        // Color neón brillante
        vec3 col = uLaserColor * intensity * 2.2;
        
        // Agregar centro hiper-brillante blanco
        float centerGlow = step(0.93, glow);
        col += vec3(1.0, 0.8, 0.8) * centerGlow * 1.5;
        
        gl_FragColor = vec4(col, intensity);
      }
    `
  }
};

// Exportar para que app.js lo importe
if (typeof module !== 'undefined') {
  module.exports = GPUShaders;
}
