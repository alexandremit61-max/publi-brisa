/**
 * ARQUIVO PRINCIPAL JS - DASHBOARD PUBLI-BRISA
 */

let map;
let markerLayer = L.layerGroup();
let currentMapTheme = 'dark'; 

// --- LÓGICA DO CHAT ---
function askIA() {
    const input = document.getElementById('chat-input');
    const box = document.getElementById('chat-box');
    if (!input || !input.value.trim()) return;

    box.innerHTML += `<div class="msg user">${input.value}</div>`;
    input.value = '';
    box.scrollTop = box.scrollHeight;

    setTimeout(() => {
        const botResponse = `
            <div>Análise concluída: Detectei latência no link de rede.</div>
            <button class="ai-action-btn" onclick="showPage('fibra')"><i class="fas fa-project-diagram"></i> Ver Diagnóstico</button>
            <button class="ai-action-btn" onclick="alert('Relatório gerado!')"><i class="fas fa-file-download"></i> Relatório</button>
            <div style="margin-top:10px; display:flex; gap:10px; font-size: 14px;">
                <i class="fas fa-thumbs-up" onclick="alert('Obrigado!')" style="cursor:pointer;"></i>
                <i class="fas fa-thumbs-down" onclick="alert('Vamos melhorar!')" style="cursor:pointer;"></i>
            </div>
        `;
        const msgDiv = document.createElement('div');
        msgDiv.className = 'msg bot';
        msgDiv.innerHTML = botResponse;
        box.appendChild(msgDiv);
        box.scrollTop = box.scrollHeight;
    }, 1000);
}

// --- GRÁFICOS (DASHBOARD) ---
function initCharts() {
    const ctxPizza = document.getElementById('chartPizza');
    const ctxLinha = document.getElementById('chartLinha');
    
    // Destroi instâncias anteriores se existirem para evitar erro de canvas
    if (window.pizzaChart instanceof Chart) window.pizzaChart.destroy();
    if (window.linhaChart instanceof Chart) window.linhaChart.destroy();

    window.pizzaChart = new Chart(ctxPizza, {
        type: 'doughnut',
        data: {
            labels: ['Ativos', 'Inoperantes'],
            datasets: [{ data: [100, 1], backgroundColor: ['#00ff9d', '#ff3131'] }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });

    window.linhaChart = new Chart(ctxLinha, {
        type: 'line',
        data: {
            labels: ['08:00', '10:00', '12:00', '14:00', '16:00'],
            datasets: [{ label: 'Latência (ms)', data: [20, 35, 25, 40, 30], borderColor: '#FF4500', fill: true }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

// --- CONTROLES DE UI ---
function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('collapsed');
    setTimeout(() => { window.dispatchEvent(new Event('resize')); }, 300);
}

function toggleChatWindow() {
    const panel = document.getElementById('ai-chat-panel');
    const box = document.getElementById('chat-box');
    const isHidden = panel.style.display === 'none';
    if(isHidden) {
        box.innerHTML = '<div class="msg bot" style="background:#1e2a35; padding:10px; border-radius:8px; font-size:13px;">Olá! Como posso otimizar sua rede hoje?</div>';
        panel.style.display = 'flex';
        document.getElementById('chat-input').focus();
    } else {
        panel.style.display = 'none';
    }
}

function toggleTheme() {
    document.getElementById('view-area').classList.toggle('light-theme-content');
    currentMapTheme = currentMapTheme === 'dark' ? 'light' : 'dark';
    updateMapTheme();
    // Atualiza gráficos se estiver no dashboard
    if(document.getElementById('dashboard').classList.contains('active')) initCharts();
}

// --- NAVEGAÇÃO E MAPAS ---
function showPage(pageId) {
    document.querySelectorAll('.page-content').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    
    const targetPage = document.getElementById(pageId);
    if(targetPage) {
        targetPage.classList.add('active');
        document.getElementById('page-title').innerText = pageId.toUpperCase();
        
        if (pageId === 'dashboard') initCharts();
        
        if(['fibra', 'metro', 'dwdm', '5g'].includes(pageId)) {
            setTimeout(() => { initMap('map-' + pageId); renderNetwork(pageId); }, 300);
        }
    }
    if(event && event.currentTarget) event.currentTarget.classList.add('active');
}

function initMap(mapId) {
    if (map) { map.remove(); map = null; }
    const mapDiv = document.getElementById(mapId);
    if (mapDiv) {
        map = L.map(mapId, { zoomControl: false }).setView([-7.00, -38.50], 6);
        updateMapTheme();
        markerLayer = L.layerGroup().addTo(map);
    }
}

function updateMapTheme() {
    if (!map) return;
    map.eachLayer((layer) => { if (layer instanceof L.TileLayer) map.removeLayer(layer); });
    const url = currentMapTheme === 'dark' 
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png' 
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
    L.tileLayer(url).addTo(map);
}

function renderNetwork(type) {
    markerLayer.clearLayers();
    const colors = { 'fibra': '#2ecc71', 'metro': '#f1c40f', 'dwdm': '#bc13fe', '5g': '#00f2ff' };
    let color = colors[type] || '#fff';

    const nodes = [
        {name: "Fortaleza", lat: -3.71, lng: -38.54}, {name: "Sobral", lat: -3.68, lng: -40.34},
        {name: "Mossoró", lat: -5.19, lng: -37.33}, {name: "Natal", lat: -5.79, lng: -35.20},
        {name: "João Pessoa", lat: -7.11, lng: -34.86}, {name: "Recife", lat: -8.05, lng: -34.88},
        {name: "Maceió", lat: -9.66, lng: -35.73}, {name: "Aracaju", lat: -10.94, lng: -37.07},
        {name: "Salvador", lat: -12.97, lng: -38.50}
    ];

    if (type === '5g') {
        nodes.forEach(n => L.circleMarker([n.lat, n.lng], { radius: 6, color: color, fillOpacity: 0.8 }).addTo(markerLayer).bindPopup(n.name));
    } else {
        for (let i = 0; i < nodes.length - 1; i++) {
            L.polyline([[nodes[i].lat, nodes[i].lng], [nodes[i+1].lat, nodes[i+1].lng]], {color: color, weight: 2, opacity: 0.6}).addTo(markerLayer);
        }
        nodes.forEach(n => L.circleMarker([n.lat, n.lng], { radius: 4, color: color, fillOpacity: 1 }).addTo(markerLayer).bindPopup(n.name));
    }
}

// --- EVENTOS ---
document.getElementById('chat-input').addEventListener('keypress', (e) => { if (e.key === 'Enter') askIA(); });
document.getElementById('file-upload').addEventListener('change', function(e) { if(this.files.length > 0) alert("Arquivo carregado!"); });

window.addEventListener('load', () => { 
    initCharts(); 
    console.log("Dashboard Publi-Brisa v2.0 carregado."); 
});