# RTX 2080 Ti: 3D Architecture Explorer ⚡

Una experiencia web tridimensional interactiva y de alto rendimiento que permite explorar detalladamente el diseño de ingeniería física interna de la legendaria tarjeta gráfica **NVIDIA GeForce RTX 2080 Ti Founders Edition (Arquitectura Turing TU102)**.

El proyecto está construido enteramente mediante **Three.js** puro con geometrías procedimentales avanzadas y shaders personalizados GLSL. No requiere la descarga de archivos `.glb` o `.gltf` pesados, cargando instantáneamente y alcanzando **60 FPS fluidos** con efectos de post-procesamiento cinematográficos (Bloom, HDR, ACES Filmic Tone Mapping).

---

## 🚀 Características Principales

1.  **Cámara Orbital Táctica**: Control inercial completo con el mouse (rotación suave, zoom delimitado y oscilación de altura) para inspeccionar la tarjeta desde cualquier ángulo.
2.  **Modelo 3D Procedimental Avanzado**:
    *   **PCB**: Placa madre multicapa detallada con conectores PCIe dorados y puertos traseros DisplayPort/HDMI/VirtualLink.
    *   **GPU Turing TU102**: Espejo de silicio grabado con sub-regiones dinámicas de silicio reactivo.
    *   **GDDR6 VRAM**: 11 chips colocados en "U" simétrica a alta velocidad.
    *   **VRM de 13 Fases**: Inductores y condensadores de regulación de potencia DrMOS.
    *   **Bloque Térmico**: Cámara de vapor masiva de cobre y 4 heatpipes curvados.
    *   **Disipador**: ~50 aletas de refrigeración de aluminio paralelas y delgadas.
    *   **Carcasa Founders Edition**: Exoesqueleto de aluminio pulido con logotipo brillante *GEFORCE RTX*.
    *   **Ventiladores Dobles**: Aspas detalladas que giran continuamente (velocidad ajustable).
3.  **Vista Explotada Interactiva (Exploded View)**: Un deslizador de precisión y un botón de animación permiten separar la tarjeta en capas verticales (Carcasa ➔ Disipador ➔ PCB) con transiciones suaves basadas en LERP físico.
4.  **Shaders GLSL Personalizados**:
    *   *Silicon Core Shader*: Renderiza micro-grids independientes pulsando en tiempo real para CUDA Cores (Cian), RT Cores (Rojo) y Tensor Cores (Morado). Reacciona al hover del ratón iluminando la sección señalada.
    *   *PCB Traces Shader*: Flujo cibernético de pulsos de datos recorriendo las pistas del circuito.
    *   *Ray Beam Shader*: Haces láser volumétricos brillantes para el modo de trazado de rayos.
5.  **3 Modos de Visualización**:
    *   **Normal**: Materiales realistas de aluminio anodizado, cobre pulido, plásticos y vidrios de silicio.
    *   **Raytracing (RT)**: Entorno translúcido que visualiza los nodos del árbol BVH (Bounding Volume Hierarchy) mediante cubos rojos de colisión y simula el cálculo físico de trazado de rayos mediante haces de láser e impactos brillantes en tiempo real.
    *   **Wireframe (Holograma)**: Representa la tarjeta gráfica completa en finas mallas moradas y cian neón sobre un plano infinito de grilla táctica cibernética.
6.  **Laboratorio Deep Learning & DLSS**:
    *   *Grafo Neuronal Activo*: Animación interactiva en Canvas de una red convolucional con flujos de partículas cian/moradas que se aceleran mediante un control deslizante de inferencia.
    *   *Grilla Tensor Cores*: Representación del procesamiento matricial en paralelo de los 544 Tensor Cores mediante 144 puntos de computación parpadeantes en tiempo real.
    *   *Comparativa Temporal TAA vs DLSS*: Slider interactivo con efecto de pantalla dividida (Split Screen) que amplía un objeto 3D en movimiento mostrando de un lado el desenfoque y dientes de sierra de TAA nativo y del otro la reconstrucción estable y súper nítida mediante IA a resolución 4K.
7.  **Monitor de Stats en Tiempo Real**: Instrumentación que calcula de forma nativa los FPS, número de polígonos activos en pantalla y simula el consumo térmico y de memoria VRAM según los shaders cargados.

---

## 🛠️ Estructura del Código

*   `index.html`: Carga librerías de soporte (Three.js + Postprocessing Bloom), fuentes y compone los paneles de interfaz en la pantalla.
*   `public/css/style.css`: Estilo estético táctico oscuro gótico-cyberpunk con glassmorphism, transparencias avanzadas de desenfoque (`backdrop-filter`) y efectos de escaneo HUD.
*   `public/js/shaders.js`: Definición pura de los vertex y fragment shaders escritos en GLSL.
*   `public/js/gpu-model.js`: Ensamblador procedural de la estructura de la tarjeta gráfica y control de movimientos LERP.
*   `public/js/dlss-viz.js`: Lógica y bucles de animación 2D en Canvas para la red neuronal y demostración TAA vs DLSS.
*   `public/js/app.js`: Corazón técnico de la escena, post-procesamiento HDR con `EffectComposer`, luces, cámara, eventos y detector hover (Raycasting).
*   `server.js`: Servidor local Node.js/Express con WebSocket integrado para **Live Reload** instantáneo (se recarga automáticamente al guardar cambios).
*   `start.bat`: Automatizador para abrir todo con un clic en Windows.

---

## 💻 Ejecución Local

### Opción 1: Un solo clic (Windows)
Simplemente haz doble clic en el archivo **`start.bat`** en la carpeta raíz.
*El script verificará tu versión de Node.js, instalará silenciosamente Express y WebSocket (`ws`) si no los tienes y abrirá tu navegador predeterminado en `http://localhost:3000` con el servidor activo.*

### Opción 2: Manual por consola de comandos
1.  Abre una consola de comandos en la carpeta raíz del proyecto.
2.  Instala las dependencias necesarias:
    ```bash
    npm install
    ```
3.  Inicia el servidor local:
    ```bash
    npm start
    ```
4.  Abre en tu navegador la dirección: **`http://localhost:3000`**

---

## 🌐 Instrucciones de Despliegue Público (Share Link)

Dado que toda la lógica gráfica principal está autocontenida en código estático en la carpeta `/public`, la aplicación es **100% compatible con despliegues de hosting estáticos gratuitos** sin necesidad de configurar compiladores complejos.

> [!NOTE]
> El sistema de recarga en caliente (**Live Reload**) por WebSocket detectará automáticamente si el host no es `localhost` y se apagará de forma silenciosa para que no ocurran errores de conexión en la consola del navegador.

### Despliegue en Netlify (Recomendado - 1 Minuto)
1.  Ingresa a [Netlify Drop](https://app.netlify.com/drop).
2.  Arrastra y suelta la carpeta completa del proyecto (`Proyecto Antigravity UNA26`) en el cuadro azul.
3.  ¡Listo! En unos segundos Netlify te generará un enlace público único (ej. `https://rtx2080ti-explorer.netlify.app`) listo para compartir en tu servidor de Discord.

### Despliegue en GitHub Pages
1.  Crea un nuevo repositorio público en tu cuenta de GitHub.
2.  Sube todos los archivos del proyecto a la rama principal (ej. `main` o `master`).
3.  Ve a la pestaña de **Settings** (Configuración) del repositorio.
4.  En la barra lateral izquierda, haz clic en **Pages**.
5.  En la sección *Build and deployment*, bajo *Source*, selecciona **Deploy from a branch**.
6.  En *Branch*, elige la rama principal (`main`) y la carpeta `/ (root)` y haz clic en **Save** (Guardar).
7.  En un par de minutos, GitHub generará tu enlace público oficial en el formato: `https://tu-usuario.github.io/tu-nombre-de-repo/`.

---

## 🛡️ Estética y Restricciones Visuales
El laboratorio sigue un marco técnico de diseño estricto:
*   Fondo completamente negro con fotones simulados flotando para representar el vacío virtual de la GPU.
*   Sin figuras orgánicas, humanas, florales o animales.
*   Enfoque puro en líneas cibernéticas de silicio e interfaces holográficas de comandos.
