console.log("✅ Jarvis Routes 5.1 - Correção de Escopo, Rotas Editáveis, Timer");

// ================= LISTA PADRÃO INICIAL =================
const DEFAULT_ROTAS_CONTENT = {
    "1": [
        "Chef Verge", "Clicky Slime", "It's Grill", "Zapata Nachos", "Abacazo", 
        "Oven Pizza", "Montana Grill", "KFC", "Sucão Wraps", "Sfiha Grill", 
        "Spoleto", "Triamicci", "Giraffas", "Zhu Marmitas", "Di Frango", 
        "Brasa Braba", "Sucão", "Tropical Banana"
    ],
    "2": [
        "Bello Strogonoff", "Bendita Cozinha", "Buona Massa", "Capitão Camarão", 
        "Divina Cozinha", "Doffee Donuts", "Funfit", "Gelato Borelli", "Massa & Pasta", 
        "Spedini Trattoria", "Spettacolo", "Strogomania", "Vivenda do Camarão", 
        "Salsa Grill", "Família Madalosso", "Fastalle"
    ],
    "3": [
        "Naturalli Tapioca & Marmitas Fit", "Starbucks", "Dengo Chocolates", "Kopenhagen", 
        "Nespresso", "Nespresso Shopping", "Zapata La Taqueria", "Fini", "Lindt", 
        "Maria Açaí", "Yaca Mix de Açaí", "Coco Bambu Conceito", "Bio Mundo", 
        "Casa Bauducco", "Dark Sugar Confeitaria", "Go Coffee", "Freddo Gelateria", 
        "The Coffee", "Bacio di Latte", "Bubble Mix", "Multicoisas", "PBKids", 
        "Granado", "Cacau Show"
    ],
    "4": [
        "Barolo", "Badida", "Damarate", "Jun Sakamoto", "Baraquias", 
        "Ninetto", "Roister", "Outback", "La Pasta"
    ],
    "5": [
        "All Natural", "Frutaria São Paulo", "Legno", "Madero", "Milky Moo", 
        "Vó Maria", "Ernesto Pizza"
    ]
};

let responsaveisRotas = { "1": "Não definido", "2": "Não definido", "3": "Não definido", "4": "Não definido", "5": "Não definido" };
let configRotas = DEFAULT_ROTAS_CONTENT;
let entregadoresCriticos = [];

// Sincroniza configurações e dados do chat.js
chrome.storage.local.get(['jarvisResponsaveis', 'jarvisTargetDrivers', 'jarvisRotasConfig'], (res) => {
    if(res.jarvisResponsaveis) responsaveisRotas = res.jarvisResponsaveis;
    if(res.jarvisTargetDrivers) entregadoresCriticos = res.jarvisTargetDrivers;
    if(res.jarvisRotasConfig) configRotas = res.jarvisRotasConfig;
});

chrome.storage.onChanged.addListener((changes, area) => {
    if(area === 'local') {
        if(changes.jarvisResponsaveis) responsaveisRotas = changes.jarvisResponsaveis.newValue;
        if(changes.jarvisTargetDrivers) entregadoresCriticos = changes.jarvisTargetDrivers.newValue;
        if(changes.jarvisRotasConfig) configRotas = changes.jarvisRotasConfig.newValue;
    }
});

// Injeta script para capturar nomes dos motoboys (via background/intercept)
const script = document.createElement('script');
script.src = chrome.runtime.getURL('injected.js');
script.onload = function() { this.remove(); };
(document.head || document.documentElement).appendChild(script);

// ================= ESTILOS VISUAIS =================
function injetarEstilos() {
  if (document.getElementById("jarvis-styles-content")) return;
  const style = document.createElement("style");
  style.id = "jarvis-styles-content";
  style.textContent = `
    /* Cores visuais para duplicados idênticos */
    .jarvis-card-dup { background-color: #ffcdd2 !important; transition: background 0.3s; border-left: 6px solid #b71c1c !important;}
    
    /* Badges de Rotas (Tamanho reduzido) */
    .jarvis-rota-badge {
        display: inline-block; padding: 3px 8px; border-radius: 4px; font-weight: bold; font-size: 11px; color: white; margin-top: 5px; font-family: sans-serif; box-shadow: 0 2px 4px rgba(0,0,0,0.1); cursor: help;
    }
    .rota-1 { background-color: #1565C0; } /* Azul */
    .rota-2 { background-color: #2E7D32; } /* Verde */
    .rota-3 { background-color: #6A1B9A; } /* Roxo */
    .rota-4 { background-color: #E65100; } /* Laranja */
    .rota-5 { background-color: #C62828; } /* Vermelho */
    .rota-N { background-color: #757575; cursor: default; } /* Cinza */

    /* Alerta de Tempo Estourado (Passou de 15 min) */
    .timer-estourado {
        color: #ffeb3b; 
        animation: piscarAlerta 1s infinite;
    }

    /* Alerta Embutido Entregador Crítico */
    .jarvis-driver-alert {
        background-color: #ffebee; color: #d32f2f; border: 1px solid #d32f2f; padding: 4px 8px; border-radius: 4px; font-weight: bold; font-size: 11px; margin-top: 5px; display: inline-block; animation: driverPulse 2s infinite;
    }

    @keyframes piscarAlerta { 0% { opacity: 1; } 50% { opacity: 0.3; color: #fff; } 100% { opacity: 1; } }
    @keyframes driverPulse { 0% { opacity: 0.8; } 50% { opacity: 1; transform: scale(1.02);} 100% { opacity: 0.8; } }
  `;
  document.head.appendChild(style);
}
injetarEstilos();

// ================= UTILITÁRIOS =================
function extrairNumeroPedido(texto) {
  const match = texto.match(/\b\d{4,6}\b/);
  return match ? match[0] : null;
}

function identificarRota(textoCard) {
    const textoNormalizado = textoCard.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    
    for (const [rota, restaurantes] of Object.entries(configRotas)) {
        for (const restaurante of restaurantes) {
            if (!restaurante) continue;
            const restNormalizado = restaurante.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            if (textoNormalizado.includes(restNormalizado)) {
                return rota;
            }
        }
    }
    return "N"; 
}

function acharElementoNome(card) {
    const spans = card.querySelectorAll('span, div');
    for (let el of spans) {
        if (el.innerText.length > 10 && !el.innerText.includes("Pronto") && !el.innerText.includes("Hub") && !el.innerText.includes("atraso") && !el.innerText.includes("ROTA")) {
            return el;
        }
    }
    return null;
}

// Retorna as especificações para o título (tooltip hover)
function getTooltipRota(rota) {
    if (rota === "1" || rota === "2") return "Especificação: L2";
    if (rota === "3") return "Especificação: Apoio (L2 + L1)";
    if (rota === "4") return "Especificação: L3 - Reta do Outback";
    if (rota === "5") return "Especificação: L3 - Reta do Madero";
    return "";
}

// Retorna o rótulo principal da Rota
function getRotuloRota(rota) {
    if (rota === "1" || rota === "2") return `ROTA ${rota} (L2)`;
    if (rota === "3") return `ROTA 3 (APOIO)`;
    if (rota === "4" || rota === "5") return `ROTA ${rota} (L3)`;
    return `ROTA ${rota}`;
}

// ================= MOTOR PRINCIPAL DE ANÁLISE =================
function processarTela() {
    const h2 = document.querySelector('h2');
    if (!h2 || !h2.innerText.includes("Listagem de pedidos de Hubs")) return;

    const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
    let pedidosParaAnalise = [];

    // Limpa cores anteriores de duplicados
    document.querySelectorAll('.jarvis-card-dup').forEach(el => {
        el.classList.remove('jarvis-card-dup');
    });

    cards.forEach(card => {
        const texto = card.innerText;
        if (!texto) return;
        
        const id = extrairNumeroPedido(texto);
        if (!id) return;

        pedidosParaAnalise.push({ id, texto, element: card });

        // == Lógica da Rota e Cronômetro ==
        const isProntoParaEntrega = texto.includes("Pronto para entrega");
        const isPedidoNoHub = texto.includes("Pedido no Hub");
        const mostrarRelogio = isProntoParaEntrega && !isPedidoNoHub; // Só mostra se estiver aguardando coleta

        const rotaIdentificada = identificarRota(texto);
        const nomeResponsavel = rotaIdentificada !== "N" ? responsaveisRotas[rotaIdentificada] : "Desconhecido";
        
        let badge = card.querySelector('.jarvis-rota-badge');
        if (!badge) {
            badge = document.createElement('div');
            badge.className = `jarvis-rota-badge rota-${rotaIdentificada}`;
            const elAlvo = acharElementoNome(card) || card;
            elAlvo.appendChild(badge);
        }

        // Tooltip ao passar o mouse
        badge.title = getTooltipRota(rotaIdentificada);
        const rotuloFormatado = rotaIdentificada !== "N" ? getRotuloRota(rotaIdentificada) : "SEM ROTA MAPEADA";

        // Atualiza relógio
        if (mostrarRelogio && rotaIdentificada !== "N") {
            let startTime = localStorage.getItem('jarvis_timer_' + id);
            if (!startTime) {
                startTime = Date.now();
                localStorage.setItem('jarvis_timer_' + id, startTime);
            }
            
            const elapsedSeconds = Math.floor((Date.now() - parseInt(startTime)) / 1000);
            const min = Math.floor(elapsedSeconds / 60);
            const sec = elapsedSeconds % 60;
            const tempoFormatado = `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
            
            // Limite de 15 minutos (900 segundos)
            if (elapsedSeconds >= 900) {
                badge.innerHTML = `${rotuloFormatado}: ${nomeResponsavel} &nbsp;|&nbsp; <span class="timer-estourado">⚠️ ${tempoFormatado}</span>`;
            } else {
                badge.innerHTML = `${rotuloFormatado}: ${nomeResponsavel} &nbsp;|&nbsp; ⏱️ ${tempoFormatado}`;
            }
        } else {
            // Se foi coletado ("Pedido no Hub"), remove o cronômetro da memória e esconde do card
            localStorage.removeItem('jarvis_timer_' + id);
            badge.innerHTML = `${rotuloFormatado}: ${nomeResponsavel}`;
        }
    });

    // == Lógica Visual de Duplicados (Apenas Idênticos) ==
    for (let i = 0; i < pedidosParaAnalise.length; i++) {
        for (let j = i + 1; j < pedidosParaAnalise.length; j++) {
            const p1 = pedidosParaAnalise[i];
            const p2 = pedidosParaAnalise[j];
            
            if (p1.id === p2.id) {
                p1.element.classList.add('jarvis-card-dup');
                p2.element.classList.add('jarvis-card-dup');
            }
        }
    }
}

// ================= LISTENER DE ENTREGADOR CRÍTICO =================
window.addEventListener("message", (event) => {
    if (event.source !== window || !event.data || event.data.type !== "JARVIS_REDE_INTERCEPTADA") return;

    const lista = event.data.payload;
    if (!Array.isArray(lista)) return;

    const cardsNaTela = document.querySelectorAll('li[data-testid="orders-list-test-id"]');

    lista.forEach(pedido => {
        const codPedido = pedido.delivery?.code;
        if (!codPedido) return;

        if (pedido.driver && pedido.driver.name) {
            const normalizar = (texto) => texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            const driverNormalizado = normalizar(pedido.driver.name);
            
            const ehCritico = entregadoresCriticos.some(e => driverNormalizado.includes(normalizar(e)));
            
            if (ehCritico) {
                cardsNaTela.forEach(card => {
                    if (card.innerText.includes(codPedido) && !card.querySelector('.jarvis-driver-alert')) {
                        const alertDiv = document.createElement('div');
                        alertDiv.className = 'jarvis-driver-alert';
                        alertDiv.innerText = `🚨 ENTREGADOR CRÍTICO: ${pedido.driver.name}`;
                        
                        const elAlvo = acharElementoNome(card) || card;
                        elAlvo.appendChild(alertDiv);
                        card.style.borderLeft = "6px solid #d32f2f";
                    }
                });
            }
        }
    });
});

setInterval(processarTela, 1000);