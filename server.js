const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Servir la carpeta raíz como estática (permitirá cargar index.html y la carpeta public)
app.use(express.static(__dirname));

// Crear servidor HTTP integrado
const server = http.createServer(app);

// Inicializar el servidor WebSocket para Live Reload en el mismo puerto
const wss = new WebSocket.Server({ server });

// Lista de clientes WebSocket activos
const clients = new Set();

wss.on('connection', (ws) => {
  clients.add(ws);
  ws.on('close', () => {
    clients.delete(ws);
  });
});

// Función para notificar a los clientes sobre cambios
function broadcastReload() {
  console.log('[Live Reload] Cambios detectados. Recargando clientes...');
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send('reload');
    }
  }
}

// Watcher de archivos nativo de Windows (soporta recursive)
let watchTimeout;
try {
  // Observamos la raíz excepto node_modules y .git
  fs.watch(__dirname, { recursive: true }, (eventType, filename) => {
    if (!filename) return;
    
    // Ignorar cambios en node_modules, carpetas temporales de gemini o archivos ocultos
    if (filename.includes('node_modules') || 
        filename.includes('.git') || 
        filename.includes('.system_generated') ||
        filename.includes('brain') ||
        filename.includes('package-lock.json') ||
        filename.includes('task.md') ||
        filename.includes('implementation_plan.md')) {
      return;
    }

    // Debounce para evitar recargas múltiples y simultáneas en ráfagas de guardado
    clearTimeout(watchTimeout);
    watchTimeout = setTimeout(() => {
      console.log(`[Watch] Archivo modificado: ${filename}`);
      broadcastReload();
    }, 150);
  });
  console.log('[Watch] Monitor de archivos iniciado con éxito (Live-Reload activo).');
} catch (error) {
  console.error('[Watch] Error al inicializar el monitor de archivos:', error);
}

// Iniciar servidor
server.listen(PORT, () => {
  console.log('========================================================');
  console.log(`🚀 Servidor RTX 2080 Ti iniciado en: http://localhost:${PORT}`);
  console.log('========================================================');
});
