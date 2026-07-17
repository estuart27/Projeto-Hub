// jarvisStatsTracker.js
console.log("🍟🦅 Jarvis Core Tracker: Escudo Anti-Apagão Calibrado (Tolerância de 3 min)");

const CARENCIA_MC_MS = 3 * 60 * 1000; 
const LIMITE_MC_MS = 15 * 60 * 1000; 
const LIMITE_TRM5_MS = 5 * 60 * 1000; 

let isBooting = true;
let ultimaLeituraValida = 0; // Começa em 0 para forçar o escudo no primeiro carregamento (F5)

setTimeout(() => { isBooting = false; console.log("🟢 Jarvis Tracker: Leitura de tela liberada."); }, 8000);

function getKey(type) { return `jarvis_stats_${type}_${new Date().toISOString().split('T')[0]}`; }
async function carregarBanco(type, defaultData) { const key = getKey(type); const res = await chrome.storage.local.get([key]); return res[key] || defaultData; }
async function salvarBanco(type, dados) { const key = getKey(type); await chrome.storage.local.set({ [key]: dados }); }

function extrairNomeRestauranteGenerico(texto, id, restMap) {
    if (restMap && id && restMap[id]) return restMap[id];
    
    if (!texto) return "Loja não identificada";
    const linhas = texto.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    
    if (linhas.length > 1) {
        const possivelLoja = linhas[1];
        const lixoSistema = ["pronto", "pedido", "chegou", "atraso", "trm5", "coleta", "entrega", "hub"];
        if (!lixoSistema.some(termo => possivelLoja.toLowerCase().includes(termo))) {
            return possivelLoja;
        }
    }
    return "Loja não identificada";
}

setInterval(async () => {
    if (isBooting) return; 
    
    // 🛡️ ESCUDO 1: Sem internet? Aborta para não gerar falsos positivos.
    if (!navigator.onLine) return; 

    const resSwitch = await chrome.storage.local.get(['jarvisMasterSwitch']);
    if (resSwitch.jarvisMasterSwitch === false) return;

    const h2 = document.querySelector('h2');
    const paginaAtiva = h2 && h2.innerText.includes("Listagem de pedidos de Hubs");

    // 🛡️ ESCUDO 2: Se não estiver na página correta (ex: aba Devoluções), aborta.
    if (!paginaAtiva) return;

    // 🔥 ESCUDO 3: DETECTOR DE APAGÃO CALIBRADO 🔥
    // Agora o robô tolera até 3 minutos (180000 ms) de ausência antes de descartar os dados!
    const agora = Date.now();
    const isBlackout = (agora - ultimaLeituraValida) > 180000; 

    const memoriaAtuais = await chrome.storage.local.get(['jarvis_mc_ativos', 'jarvis_trm5_ativos', 'jarvis_order_restaurant_map']);
    let mcAtivos = memoriaAtuais.jarvis_mc_ativos || {};
    let trm5Ativos = memoriaAtuais.jarvis_trm5_ativos || {};
    let restMap = memoriaAtuais.jarvis_order_restaurant_map || {};

    const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
    let idsMcNaTela = new Set();
    let idsTrm5NaTela = new Set();
    const lojasMequi = ["mcdonald", "chickens do méqui", "sobremesas do méqui", "mccafé o dia todo"];

    cards.forEach(card => {
        const text = card.innerText;
        if (!text) return;
        const id = text.match(/\b\d{4,6}\b/) ? text.match(/\b\d{4,6}\b/)[0] : null;
        if (!id) return;

        const isMequi = lojasMequi.some(loja => text.toLowerCase().includes(loja));
        const isProntoParaEntrega = text.includes("Pronto para entrega");
        const isNoHub = text.includes("Pedido no Hub");

        if (isMequi) {
            let temColetaProxima = false;
            let nomeMotoboy = "Entregador a caminho";
            const pickerContainer = card.querySelector('[data-testid="picker-card-container-test-id"]');
            if (pickerContainer) {
                const textoLower = pickerContainer.innerText.toLowerCase();
                const semEntregador = ["buscando", "aguardando", "procurando", "atribuindo"];
                if (textoLower.includes("coleta próxima") || !semEntregador.some(p => textoLower.includes(p))) {
                    let limpo = pickerContainer.innerText.replace(/coleta pr[oó]xima/ig, "").replace(/chegou no hub/ig, "").replace(/[!--!]/g, "").trim();
                    if (limpo.length > 2) nomeMotoboy = limpo;
                    temColetaProxima = true;
                }
            }
            if (temColetaProxima || mcAtivos[id]) {
                idsMcNaTela.add(id);
                if (!mcAtivos[id]) mcAtivos[id] = { entregador: nomeMotoboy, startTime: Date.now() + CARENCIA_MC_MS };
                else if (nomeMotoboy !== "Entregador a caminho" && mcAtivos[id].entregador === "Entregador a caminho") mcAtivos[id].entregador = nomeMotoboy;
            }
        }

        if (isProntoParaEntrega && !isNoHub) {
            idsTrm5NaTela.add(id);
            if (!trm5Ativos[id]) {
                trm5Ativos[id] = { 
                    startTime: Date.now(),
                    restaurante: extrairNomeRestauranteGenerico(text, id, restMap) 
                };
            }
        }
    });

    // 1. PROCESSA MCDONALD'S
    let bancoMc = await carregarBanco('mc', { noPrazo: 0, atrasados: 0, historico: [] });
    let mudouMc = false;
    for (const id in mcAtivos) {
        if (!idsMcNaTela.has(id)) {
            if (isBlackout) {
                console.log(`[Blindagem] Pedido Méqui #${id} ignorado (ausência longa detectada).`);
                delete mcAtivos[id];
            } else {
                const info = mcAtivos[id];
                let tempoEsperaMs = Date.now() - info.startTime;
                if (tempoEsperaMs < 0) tempoEsperaMs = 0;
                const tempoMinsDecimal = Number((tempoEsperaMs / 60000).toFixed(2));

                const registro = { id: id, entregador: info.entregador, minutosEsperados: tempoMinsDecimal, horaColeta: new Date().toLocaleTimeString('pt-BR') };
                if (tempoEsperaMs > LIMITE_MC_MS) bancoMc.atrasados++; else bancoMc.noPrazo++;
                bancoMc.historico.push(registro);
                delete mcAtivos[id];
                mudouMc = true;
            }
        }
    }
    if (mudouMc) await salvarBanco('mc', bancoMc);

    // 2. PROCESSA TRM5 GERAL
    let bancoTrm5 = await carregarBanco('trm5', { noPrazo: 0, atrasados: 0, historicoTempos: [], gargalosLojas: {} });
    let mudouTrm5 = false;
    for (const id in trm5Ativos) {
        if (!idsTrm5NaTela.has(id)) {
            if (isBlackout) {
                console.log(`[Blindagem] Pedido TRM5 #${id} ignorado (ausência longa detectada).`);
                delete trm5Ativos[id];
            } else {
                const info = trm5Ativos[id];
                const tempoFicouMs = Date.now() - info.startTime;
                const tempoMinsDecimal = Number((tempoFicouMs / 60000).toFixed(2));

                if (tempoMinsDecimal >= 0 && tempoMinsDecimal <= 60) {
                    if (!bancoTrm5.historicoTempos) bancoTrm5.historicoTempos = [];
                    bancoTrm5.historicoTempos.push(tempoMinsDecimal);

                    if (tempoFicouMs > LIMITE_TRM5_MS) {
                        bancoTrm5.atrasados++;
                        if (!bancoTrm5.gargalosLojas) bancoTrm5.gargalosLojas = {};
                        const nomeDaLoja = info.restaurante || "Loja não identificada";
                        bancoTrm5.gargalosLojas[nomeDaLoja] = (bancoTrm5.gargalosLojas[nomeDaLoja] || 0) + 1;
                    } else {
                        bancoTrm5.noPrazo++;
                    }
                }
                delete trm5Ativos[id];
                mudouTrm5 = true;
            }
        }
    }
    if (mudouTrm5) await salvarBanco('trm5', bancoTrm5);

    await chrome.storage.local.set({ jarvis_mc_ativos: mcAtivos, jarvis_trm5_ativos: trm5Ativos });

    // Tudo rodou perfeitamente? Atualiza o carimbo de tempo mestre
    ultimaLeituraValida = Date.now(); 

}, 3000);