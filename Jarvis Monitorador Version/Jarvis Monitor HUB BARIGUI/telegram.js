// telegram.js

const TELEGRAM_TOKEN = "8964662247:AAEed5K0Jy-xXH2tL7vLI7nFUbVG7849LxA"; // Ex: 123456789:ABCdefGHI...
const CHAT_ID = "6662355881"; // Ex: 123456789

let pedidosTelegram = [];
let lastUpdateId = 0;
let lastAlertTime = 0;
const COOLDOWN_ALERTA = 10 * 60 * 1000; // 10 minutos de intervalo entre alertas automáticos

// Base de rotas
const DEFAULT_ROTAS = {
    "1": ["Chef Verge", "Clicky Slime", "It's Grill", "Zapata Nachos", "Abacazo", "Oven Pizza", "Montana Grill", "KFC", "Sucão Wraps", "Sfiha Grill", "Spoleto", "Triamicci", "Giraffas", "Zhu Marmitas", "Di Frango", "Brasa Braba", "Sucão", "Tropical Banana"],
    "2": ["Bello Strogonoff", "Bendita Cozinha", "Buona Massa", "Capitão Camarão", "Divina Cozinha", "Doffee Donuts", "Funfit", "Gelato Borelli", "Massa & Pasta", "Spedini Trattoria", "Spettacolo", "Strogomania", "Vivenda do Camarão", "Salsa Grill", "Família Madalosso", "Fastalle"],
    "3": ["Naturalli Tapioca & Marmitas Fit", "Starbucks", "Dengo Chocolates", "Kopenhagen", "Nespresso", "Nespresso Shopping", "Zapata La Taqueria", "Fini", "Lindt", "Maria Açaí", "Yaca Mix de Açaí", "Coco Bambu Conceito", "Bio Mundo", "Casa Bauducco", "Dark Sugar Confeitaria", "Go Coffee", "Freddo Gelateria", "The Coffee", "Bacio di Latte", "Bubble Mix", "Multicoisas", "PBKids", "Granado", "Cacau Show"],
    "4": ["Barolo", "Badida", "Damarate", "Jun Sakamoto", "Baraquias", "Ninetto", "Roister", "Outback", "La Pasta"],
    "5": ["All Natural", "Frutaria São Paulo", "Legno", "Madero", "Milky Moo", "Vó Maria", "Ernesto Pizza"]
};

let configRotasTg = { ...DEFAULT_ROTAS };
chrome.storage.local.get(['jarvisRotasConfig'], (res) => {
    if(res.jarvisRotasConfig) configRotasTg = res.jarvisRotasConfig;
});
chrome.storage.onChanged.addListener((changes) => {
    if(changes.jarvisRotasConfig) configRotasTg = changes.jarvisRotasConfig.newValue;
});

// Intercepta os dados
chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "JARVIS_DADOS_ATUALIZADOS") {
        pedidosTelegram = message.payload;
    }
});

function identificarRotaTg(textoNorm) {
    for (const [rota, restaurantes] of Object.entries(configRotasTg)) {
        for (const rest of restaurantes) {
            if (textoNorm.includes(rest.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""))) return rota;
        }
    }
    return "N";
}

function getResumo() {
    let emPreparoParaColetar = 0;
    let countRoutes = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "N": 0 };
    
    // Contadores para os restaurantes de alto fluxo
    let contagemLojas = {
        "outback": 0,
        "madero": 0,
        "badida": 0,
        "kfc": 0,
        "barolo": 0
    };
    
    pedidosTelegram.forEach(p => {
        const textoNorm = p.textoRaw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const r = identificarRotaTg(textoNorm);
        
        if (!p.isPronto) {
            emPreparoParaColetar++;
            countRoutes[r]++;
        }

        // Checa se o restaurante é um dos monitorados (mesmo se estiver pronto ou no hub)
        if (textoNorm.includes("outback")) contagemLojas["outback"]++;
        if (textoNorm.includes("madero")) contagemLojas["madero"]++;
        if (textoNorm.includes("badida")) contagemLojas["badida"]++;
        if (textoNorm.includes("kfc")) contagemLojas["kfc"]++;
        if (textoNorm.includes("barolo")) contagemLojas["barolo"]++;
    });

    let status = "🟢 ESTÁVEL";
    if (emPreparoParaColetar > 25 && emPreparoParaColetar <= 35) status = "🟡 MODERADA";
    else if (emPreparoParaColetar > 35 && emPreparoParaColetar <= 40) status = "🔴 ELEVADA";
    else if (emPreparoParaColetar > 40) status = "🚨 ALERTA";

    return { total: pedidosTelegram.length, preparo: emPreparoParaColetar, status, countRoutes, contagemLojas };
}

function enviarMsg(texto) {
    if (!TELEGRAM_TOKEN || !CHAT_ID) return;
    fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: CHAT_ID, text: texto, parse_mode: "Markdown" })
    }).catch(()=>{});
}

// ================= LÓGICA DE ALERTA CRÍTICO AUTOMÁTICO =================
setInterval(() => {
    if (pedidosTelegram.length === 0) return;
    
    const r = getResumo();
    let msgAlerta = "";

    // 1. Alerta de Volume Geral
    if (r.total >= 100) {
        msgAlerta += `🚨 *ALERTA GERAL:* Mais de 100 pedidos na tela! (Total: ${r.total})\n`;
    }

    // 2. Alerta de Lojas Específicas
    for (const [loja, qtd] of Object.entries(r.contagemLojas)) {
        if (qtd >= 15) {
            msgAlerta += `🍔 *ALTO FLUXO:* ${qtd} pedidos do ${loja.toUpperCase()} na tela!\n`;
        }
    }

    // Só envia se tiver algo crítico e se tiver passado o cooldown
    if (msgAlerta !== "") {
        const agora = Date.now();
        if (agora - lastAlertTime > COOLDOWN_ALERTA) {
            enviarMsg(msgAlerta);
            lastAlertTime = agora;
        }
    }
}, 15000); // Verifica a cada 15 segundos

// ================= LÓGICA DE COMANDOS (POLLING CORRIGIDO) =================
async function escutarComandosTelegram() {
    if (!TELEGRAM_TOKEN) {
        setTimeout(escutarComandosTelegram, 5000); // Se não configurou, tenta de novo em 5s
        return;
    }
    
    try {
        const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/getUpdates?offset=${lastUpdateId + 1}&timeout=10`);
        const data = await res.json();
        
        if (data.ok && data.result.length > 0) {
            for (const item of data.result) {
                lastUpdateId = item.update_id;
                
                if (item.message && item.message.text) {
                    const texto = item.message.text.trim().toLowerCase();
                    
                    if (texto === "/status" || texto === "status") {
                        const r = getResumo();
                        let msg = `📊 *Jarvis Hub - Status*\n\n` +
                                  `📦 *Total na tela:* ${r.total}\n` +
                                  `⏳ *Para coletar:* ${r.preparo}\n` +
                                  `📈 *Demanda:* ${r.status}\n\n` +
                                  `*Fila de Coleta por Rota:*\n` +
                                  `Rota 1 (L2): ${r.countRoutes["1"]}\n` +
                                  `Rota 2 (L2): ${r.countRoutes["2"]}\n` +
                                  `Rota 3 (Apoio): ${r.countRoutes["3"]}\n` +
                                  `Rota 4 (L3 Outback): ${r.countRoutes["4"]}\n` +
                                  `Rota 5 (L3 Madero): ${r.countRoutes["5"]}\n` +
                                  `S/ Rota: ${r.countRoutes["N"]}\n\n` +
                                  `*Lojas em Alta:*\n` +
                                  `Outback: ${r.contagemLojas["outback"]} | Madero: ${r.contagemLojas["madero"]}\n` +
                                  `Badida: ${r.contagemLojas["badida"]} | KFC: ${r.contagemLojas["kfc"]}\n` +
                                  `Barolo: ${r.contagemLojas["barolo"]}`;
                        enviarMsg(msg);
                    }
                }
            }
        }
    } catch(e) {
        // Ignora erros de rede temporários
    }
    
    // Chama a função novamente assim que terminar, evitando encavalamento de comandos!
    setTimeout(escutarComandosTelegram, 2000); 
}

// Inicia o loop infinito do bot
escutarComandosTelegram();