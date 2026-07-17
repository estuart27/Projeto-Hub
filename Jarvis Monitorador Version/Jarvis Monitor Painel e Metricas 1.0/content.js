console.log("✅ Jarvis Monitor 1.0 - Produção Completa (Clima, Filtros, Tags, TRM5 e Promo)");

// ================= ESTADO GLOBAL LIGADO/DESLIGADO =================
let isSpecialAlertsActive = true; 
let isJarvisMasterActive = true; 
let alertaTrm5Ativo = false; 
let lojasAlertaDisparado = {}; // Guarda quais lojas já mandaram alerta de >10 pedidos
let promoAlertaDisparado = null; // Guarda se a promoção atual já foi avisada no Telegram

chrome.storage.local.get(['jarvisSpecialAlerts', 'jarvisMasterSwitch'], (res) => {
    if(res.jarvisSpecialAlerts !== undefined) isSpecialAlertsActive = res.jarvisSpecialAlerts;
    if(res.jarvisMasterSwitch !== undefined) {
        isJarvisMasterActive = res.jarvisMasterSwitch;
        if (!isJarvisMasterActive) limparInterface(); 
    }
});

chrome.storage.onChanged.addListener((changes, area) => {
    if(area === 'local') {
        if(changes.jarvisSpecialAlerts) isSpecialAlertsActive = changes.jarvisSpecialAlerts.newValue;
        if(changes.jarvisMasterSwitch) {
            isJarvisMasterActive = changes.jarvisMasterSwitch.newValue;
            if (!isJarvisMasterActive) limparInterface(); 
        }
    }
});

function limparInterface() {
    document.querySelectorAll('.jarvis-trm5-badge, .tag-pronto-jarvis, .tag-valor-jarvis').forEach(el => el.remove());
    document.querySelectorAll('.jarvis-card-dup, .jarvis-card-sim').forEach(el => el.classList.remove('jarvis-card-dup', 'jarvis-card-sim'));
    document.querySelectorAll('li[data-testid="orders-list-test-id"]').forEach(card => { card.style.display = ''; card.style.borderLeft = ''; });

    ['jarvis-counter-badge', 'jarvis-coletar-badge', 'jarvis-filtro-top-btn', 'jarvis-weather-badge', 'jarvis-promo-badge'].forEach(id => {
        const el = document.getElementById(id); if (el) el.style.display = 'none';
    });
    const nuvem = document.getElementById('jarvis-weather-cloud'); if (nuvem) nuvem.remove();
}

const CONFIG = {
  meuChatIdTelegram: "6662355881", // 👈 ADICIONE ESSA LINHA COM SEU ID (NUMÉRICO)
  telefones: { pastelMel: "5543996341638", padrao: "557798503042" },
  restaurantesEspeciais: [
    "The Best Açai Aurora Shopping", "O Boticário", "Biscoitê", "Pé de Bolacha", "Kopenhagen", 
    "Gelato Borelli", "GOCOFFEE", "Drogamais", "Fini", "Mundo Verde", "Havanna", "Milky Moo", 
    "Festa Feliz", "Mania de Churrasco",
  ],
  linkAvaliacao: "https://gestao.amnos.shop/"
};

// ================= INTELIGÊNCIA CLIMÁTICA =================
async function obterClimaLocal() {
    const cacheKey = 'jarvis_weather_cache';
    const now = Date.now();
    const cached = JSON.parse(localStorage.getItem(cacheKey) || '{"time":0}');
    if (now - cached.time < 30 * 60 * 1000) return cached.data;
    try {
        const res = await fetch("https://api.open-meteo.com/v1/forecast?latitude=-23.3103&longitude=-51.1628&current_weather=true&hourly=precipitation_probability&timezone=America%2FSao_Paulo");
        const data = await res.json();
        const temp = Math.round(data.current_weather.temperature);
        const code = data.current_weather.weathercode;
        const horaAtual = new Date().getHours();
        const precip = data.hourly.precipitation_probability[horaAtual] || 0;
        let icon = "☀️", state = "normal";
        if (code >= 51 && code <= 99) { icon = "🌧️"; state = "chuva"; }
        else if (code >= 1 && code <= 3) { icon = "⛅"; }
        else if (temp > 29) { state = "quente"; }
        else if (temp <= 16) { state = "frio"; icon = "🥶"; }
        const result = { temp, icon, precip, state };
        localStorage.setItem(cacheKey, JSON.stringify({ time: now, data: result }));
        return result;
    } catch (e) { return null; }
}

function verificarFeedbackClima() {
    const agora = new Date();
    const h = agora.getHours(), m = agora.getMinutes();
    const isAlmoco = (h === 12 && m >= 30 && m <= 45);
    const isJanta = (h === 19 && m >= 30 && m <= 45);
    if (isAlmoco || isJanta) {
        const turno = isAlmoco ? "Almoço" : "Janta";
        const flagKey = `jarvis_weather_alert_${agora.toISOString().split('T')[0]}_${turno}`;
        if (!localStorage.getItem(flagKey)) {
            obterClimaLocal().then(clima => {
                if (clima) exibirNuvemClima(clima, turno);
                localStorage.setItem(flagKey, "ok"); 
            });
        }
    }
}

function exibirNuvemClima(clima, turno) {
    const nuvemAntiga = document.getElementById('jarvis-weather-cloud');
    if (nuvemAntiga) nuvemAntiga.remove();

    let msg = "", titulo = "", corBorda = "#EA1D2C";
    if (clima.state === "chuva" || clima.precip > 35) {
        titulo = "🚨 Risco Operacional!";
        msg = `Previsão de <strong>chuva (${clima.precip}%)</strong> para o pico do ${turno}! Risco altíssimo de falta de motocas no Hub e pedidos parados. Dobre a atenção na descida!`;
    } else if (clima.state === "quente") {
        titulo = "🔥 Dia Quente!"; corBorda = "#ff9800";
        msg = `Temperatura batendo <strong>${clima.temp}°C</strong>. Clima bom para a frota rodar, ótimo para bater metas. Lembre a hidratação dos entregadores!`;
    } else if (clima.state === "frio") {
        titulo = "🥶 Clima Frio!"; corBorda = "#03A9F4";
        msg = `A temperatura caiu para <strong>${clima.temp}°C</strong>. O frio reduz entregadores e gera lentidão. Atenção ao acúmulo e ofereça um café quente pra rapaziada! ☕`;
    } else {
        titulo = "✅ Clima Perfeito"; corBorda = "#4CAF50";
        msg = `Tempo tranquilo (<strong>${clima.temp}°C</strong> e <strong>${clima.precip}%</strong> chuva). Previsão de fluxo normal de frota para o pico do ${turno}. Vamos amassar nas métricas! 🚀`;
    }

    const nuvem = document.createElement("div");
    nuvem.id = 'jarvis-weather-cloud';
    nuvem.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 12px;">
            <strong style="color:${corBorda}; font-size:18px; display:flex; align-items:center; gap:8px;">${clima.icon} ${titulo}</strong>
            <span id="close-nuvem" style="cursor:pointer; color:#999; font-weight:bold; font-size: 20px; padding:0 5px;">✕</span>
        </div>
        <p style="margin:0; font-size:15px; color:#444; line-height: 1.5;">${msg}</p>
    `;
    const style = document.createElement('style');
    style.textContent = `
        @keyframes bounceCloud { 0% { transform: scale(0.5); opacity: 0; } 70% { transform: scale(1.05); opacity: 1; } 100% { transform: scale(1); } }
        #jarvis-weather-cloud { position: fixed; bottom: 110px; left: 20px; width: 380px; background: white; border: 2px solid ${corBorda}; border-radius: 16px; padding: 20px; box-shadow: 0 15px 35px rgba(0,0,0,0.25); z-index: 2147483648; animation: bounceCloud 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275); font-family: 'Segoe UI', sans-serif; }
        #jarvis-weather-cloud::after { content: ''; position: absolute; bottom: -12px; left: 32px; border-width: 12px 12px 0; border-style: solid; border-color: ${corBorda} transparent transparent; display: block; width: 0; }
        #jarvis-weather-cloud::before { content: ''; position: absolute; bottom: -8px; left: 34px; border-width: 10px 10px 0; border-style: solid; border-color: white transparent transparent; display: block; width: 0; z-index: 1; }
    `;
    document.head.appendChild(style);
    document.body.appendChild(nuvem);
    new Audio(chrome.runtime.getURL("som-normal.mp3")).play().catch(()=>{});
    document.getElementById('close-nuvem').onclick = () => {
        nuvem.style.animation = "none"; nuvem.style.transform = "scale(0)"; nuvem.style.opacity = "0"; nuvem.style.transition = "all 0.3s ease"; setTimeout(() => nuvem.remove(), 300);
    };
}

function injetarEstilos() {
  if (document.getElementById("jarvis-styles")) return;
  const style = document.createElement("style");
  style.id = "jarvis-styles";
  style.textContent = `
    .jarvis-card-dup { background-color: #ffcdd2 !important; transition: background 0.3s; }
    .jarvis-card-sim { background-color: #fff9c4 !important; transition: background 0.3s; }
    .jarvis-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.6); backdrop-filter: blur(3px); z-index: 999999; display: flex; align-items: center; justify-content: center; animation: jarvisFadeIn 0.3s ease; font-family: 'Segoe UI', sans-serif; }
    .jarvis-modal { background: #fff; border-radius: 10px; width: 90%; max-width: 450px; box-shadow: 0 15px 30px rgba(0,0,0,0.4); overflow: hidden; }
    .jarvis-header { padding: 15px 20px; font-weight: bold; color: #fff; display: flex; align-items: center; gap: 10px; font-size: 16px;}
    .jarvis-header.erro { background: #d32f2f; }
    .jarvis-header.sucesso { background: #2e7d32; }
    .jarvis-header.info { background: #1565c0; }
    .jarvis-header.telegram { background: #0088cc; } 
    .jarvis-body { padding: 20px; color: #333; line-height: 1.5; font-size: 14px; }
    .jarvis-footer { padding: 12px 20px; background: #f5f5f5; display: flex; justify-content: flex-end; gap: 10px; border-top: 1px solid #eee; }
    .jarvis-btn { padding: 8px 16px; border-radius: 4px; border: none; cursor: pointer; font-weight: bold; transition: 0.2s; }
    .jarvis-btn-primary { background: #333; color: white; }
    .jarvis-btn-primary:hover { opacity: 0.9; }
    .jarvis-btn-secondary { background: #e0e0e0; color: #333; }
    .jarvis-card-info { background: #fff; border: 1px solid #ccc; padding: 8px; margin-top: 5px; border-radius: 4px; font-size: 13px; }
    textarea.jarvis-copy-area { width: 100%; height: 60px; margin-top: 10px; padding: 8px; border: 1px solid #ddd; border-radius: 4px; resize: none; }
    @keyframes jarvisFadeIn { from { opacity: 0; } to { opacity: 1; } }
  `;
  document.head.appendChild(style);
}
injetarEstilos();

let idsNotificados = new Set();
const somEspecial = new Audio(chrome.runtime.getURL("som-naturela.mp3"));
const somAlerta = new Audio(chrome.runtime.getURL("som-alerta.mp3"));

function paginaCorreta() {
    const h2 = document.querySelector('h2');
    return h2 && h2.innerText.includes("Listagem de pedidos de Hubs");
}
function extrairNumeroPedido(texto) {
  const match = texto.match(/\b\d{4,6}\b/);
  return match ? match[0] : null;
}
function extrairRestaurante(texto, id) {
    if (!texto || !id) return "Restaurante Desconhecido";
    const linhas = texto.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const indexId = linhas.findIndex(l => l.includes(id));
    if (indexId !== -1 && linhas[indexId + 1]) {
        if (!["Pronto", "Pedido", "Chegou", "Atraso", "TRM5"].some(p => linhas[indexId + 1].includes(p))) {
            return linhas[indexId + 1];
        }
    }
    const especial = CONFIG.restaurantesEspeciais.find(r => texto.includes(r));
    return especial || "Loja não identificada";
}
function numerosParecidos(a, b) {
  if (a === b) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  let dif = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] !== b[i]) dif++;
  }
  return dif <= 1;
}

function criarModalSimples(id, html, tipo) {
    if (document.getElementById(id)) return;
    const overlay = document.createElement("div");
    overlay.id = id;
    overlay.className = "jarvis-overlay";
    let corHeader = tipo; 
    let icone = tipo === 'erro' ? '⚠️' : (tipo === 'telegram' ? '💬' : 'ℹ️');
    let titulo = tipo === 'erro' ? 'ATENÇÃO' : (tipo === 'telegram' ? 'MENSAGEM DA SUPERVISÃO' : 'LEMBRETE');
    overlay.innerHTML = `
      <div class="jarvis-modal">
        <div class="jarvis-header ${corHeader}"><span>${icone}</span> ${titulo}</div>
        <div class="jarvis-body">${html}</div>
        <div class="jarvis-footer">
            <button class="jarvis-btn jarvis-btn-primary" id="btn-fechar-${id}">Entendido</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    document.getElementById(`btn-fechar-${id}`).onclick = () => overlay.remove();
}

function criarModalCopiar(restaurante, idPedido) {
    const isPastelMel = restaurante.toLowerCase().includes("pastel mel");
    const idModal = `modal-esp-${idPedido}`;
    if (document.getElementById(idModal)) return;

    const overlay = document.createElement("div");
    overlay.id = idModal;
    overlay.className = "jarvis-overlay";
    overlay.innerHTML = `
      <div class="jarvis-modal">
        <div class="jarvis-header sucesso"><span>📲</span> PEDIDO ESPECIAL</div>
        <div class="jarvis-body">
            <div class="jarvis-card-info"><strong>${restaurante}</strong><br>Pedido #${idPedido}</div>
            <p style="margin-top:10px; font-size:13px; color:#666;">Mensagem padrão:</p>
            <textarea id="txt-${idPedido}" class="jarvis-copy-area">Olá Tudo bem? 😊 Gostaríamos de confirmar se o pedido *#${idPedido}* já está pronto para retirada. Ficamos no aguardo!</textarea>
        </div>
        <div class="jarvis-footer">
            <button id="btn-fechar-${idPedido}" class="jarvis-btn jarvis-btn-secondary">Fechar</button>
            <button id="btn-copiar-${idPedido}" class="jarvis-btn jarvis-btn-primary">📋 Copiar</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    const btnCopiar = document.getElementById(`btn-copiar-${idPedido}`);
    btnCopiar.onclick = () => {
        document.getElementById(`txt-${idPedido}`).select();
        document.execCommand("copy");
        btnCopiar.innerText = "Copiado!";
        btnCopiar.style.background = "#1b5e20";
    };
    document.getElementById(`btn-fechar-${idPedido}`).onclick = () => overlay.remove();
}

function verificarLembretes() {
    const agora = new Date();
    const diaSemana = agora.getDay(), diaMes = agora.getDate(), hora = agora.getHours();
    const dataHoje = agora.toISOString().split('T')[0];

    if (diaSemana === 2 && hora === 11) {
        const chave = `jarvis_limpeza_${dataHoje}`;
        if (!localStorage.getItem(chave)) {
            criarModalSimples(`modal-limpeza`, `<strong>Hora da Limpeza! 🧹</strong><br><br>Equipe, favor verificar:<br>- Nichos e Mesa do Café<br>- Carrinho e Bag<br>- Bebedouro e Armário`, 'info');
            localStorage.setItem(chave, "ok");
        }
    }
    if (diaMes === 5) {
        const chave = `jarvis_avaliacao_${dataHoje}`;
        if (!localStorage.getItem(chave)) {
            criarModalSimples(`modal-aval`, `<strong>Dia de Avaliação! ⭐</strong><br><br>Acesse a gestão para avaliar a equipe.<br><br><a href="${CONFIG.linkAvaliacao}" target="_blank" style="color:#1565C0; font-weight:bold;">🔗 Acessar Sistema</a>`, 'info');
            localStorage.setItem(chave, "ok");
        }
    }
}

function atualizarContadorVisual(quantidade, qtdColetar, promoRestaurante, promoQtd) {
    const h2 = document.querySelector('h2');
    if (!h2 || !h2.innerText.includes("Listagem de pedidos de Hubs")) return;

    let contadorTotal = document.getElementById('jarvis-counter-badge');
    if (!contadorTotal) {
        contadorTotal = document.createElement('span');
        contadorTotal.id = 'jarvis-counter-badge';
        contadorTotal.style.cssText = `display: inline-block; margin-left: 15px; font-size: 14px; font-weight: bold; border: 1px solid; border-radius: 12px; padding: 2px 10px; vertical-align: middle; background-color: #fff; font-family: 'Segoe UI', sans-serif; transition: all 0.3s;`;
        h2.appendChild(contadorTotal);
    }
    contadorTotal.style.display = 'inline-block';
    contadorTotal.innerText = `${quantidade} PEDIDOS NA TELA`;
    contadorTotal.style.borderColor = quantidade > 40 ? '#d32f2f' : '#33B5E5';
    contadorTotal.style.color = quantidade > 40 ? '#d32f2f' : '#33B5E5';

    let contadorColetar = document.getElementById('jarvis-coletar-badge');
    if (!contadorColetar) {
        contadorColetar = document.createElement('span');
        contadorColetar.id = 'jarvis-coletar-badge';
        contadorColetar.style.cssText = `
            margin-left: 10px;
            font-size: 14px;
            font-weight: bold;
            color: #33B5E5;
            border: 1px solid #33B5E5;
            border-radius: 12px;
            padding: 2px 10px;
            vertical-align: middle;
            background-color: #fff;
            font-family: 'Segoe UI', sans-serif;
            transition: all 0.3s;
        `;
        h2.appendChild(contadorColetar);
    }

    if (quantidade > 0) {
        contadorColetar.style.display = 'inline-block';
        contadorColetar.innerText = `${qtdColetar} PARA SEREM COLETADOS`;

        if (qtdColetar > 25) {
            contadorColetar.style.color = '#d32f2f';
            contadorColetar.style.border = '1px solid #d32f2f';
        } else {
            contadorColetar.style.color = '#33B5E5';
            contadorColetar.style.border = '1px solid #33B5E5';
        }
    } else {
        contadorColetar.style.display = 'none';
    }

    let promoBadge = document.getElementById('jarvis-promo-badge');
    if (!promoBadge) {
        promoBadge = document.createElement('span');
        promoBadge.id = 'jarvis-promo-badge';
        promoBadge.style.cssText = `margin-left: 10px; font-size: 14px; font-weight: bold; color: white; border: 1px solid #d32f2f; border-radius: 12px; padding: 2px 10px; vertical-align: middle; background-color: #d32f2f; font-family: 'Segoe UI', sans-serif; animation: pulseRed 2s infinite; display: none;`;
        h2.appendChild(promoBadge);
    }

    if (promoRestaurante) {
        promoBadge.style.display = 'inline-block';
        promoBadge.innerText = `🔥 PROMO: ${promoRestaurante}`;
    } else {
        promoBadge.style.display = 'none';
    }

    obterClimaLocal().then(clima => {
        if (!clima) return;

        let weatherBadge = document.getElementById('jarvis-weather-badge');

        if (!weatherBadge) {
            weatherBadge = document.createElement('span');
            weatherBadge.id = 'jarvis-weather-badge';

            // let corBase = clima.precip > 35 ? '#d32f2f' : '#2e7d32';
            // let corFundo = clima.precip > 35 ? '#ffebee' : '#e8f5e9';
            let corBase = '#33B5E5';
            let corFundo = '#fff';

            weatherBadge.style.cssText = `
                display: inline-flex;
                align-items: center;
                margin-left: 10px;
                font-size: 14px;
                font-weight: bold;
                color: ${corBase};
                border: 1px solid ${corBase};
                border-radius: 12px;
                padding: 2px 10px;
                vertical-align: middle;
                background-color: ${corFundo};
                font-family: 'Segoe UI', sans-serif;
                cursor: help;
            `;

            h2.appendChild(weatherBadge);
        }

        weatherBadge.style.color = '#33B5E5';
        weatherBadge.style.border = '1px solid #33B5E5';
        weatherBadge.style.backgroundColor = '#fff';
        weatherBadge.innerHTML = `${clima.icon} ${clima.temp}°C | 💧 ${clima.precip}%`;
        weatherBadge.style.display = 'inline-flex';
    });
}

function injetarBotaoFiltroNativo() {
    let btnFiltro = document.getElementById('jarvis-filtro-top-btn');
    if (!isJarvisMasterActive) { if (btnFiltro) btnFiltro.style.display = 'none'; return; }
    if (!btnFiltro) {
        const botoes = Array.from(document.querySelectorAll('button, div[role="button"]'));
        const btnNativo = botoes.find(b => b.innerText.includes('Filtros') && b.id !== 'jarvis-filtro-top-btn');
        if (btnNativo && btnNativo.parentElement) {
            btnFiltro = document.createElement('button');
            btnFiltro.id = 'jarvis-filtro-top-btn';
            btnFiltro.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-left: 8px;"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>`;
            btnFiltro.style.cssText = `display: inline-flex; align-items: center; justify-content: center; margin-left: 12px; font-size: 16px; font-weight: 600; color: #EA1D2C; background-color: #FFFFFF; border: 1px solid #EA1D2C; border-radius: 4px; padding: 11px 24px; height: 49px; white-space: nowrap; cursor: pointer; font-family: inherit; transition: background-color 0.2s ease;`;
            btnFiltro.onmouseover = () => btnFiltro.style.backgroundColor = 'rgba(234, 29, 44, 0.05)';
            btnFiltro.onmouseout = () => btnFiltro.style.backgroundColor = '#FFFFFF';
            btnFiltro.onclick = () => { const modalFiltros = document.getElementById('ov-filtros'); if (modalFiltros) modalFiltros.classList.add('open'); };
            btnNativo.parentElement.style.display = 'flex';
            btnNativo.parentElement.style.alignItems = 'center';
            btnNativo.parentElement.appendChild(btnFiltro);
        }
    } else { btnFiltro.style.display = 'inline-flex'; }
}

window.addEventListener("message", (event) => {
    if (!isJarvisMasterActive) return; 

    if (event.data.type === "JARVIS_TESTE_CLIMA") {
        exibirNuvemClima(event.data.clima, "Teste");
        return;
    }

    if (event.data.type === "JARVIS_INJETAR_TAG_PRONTO") {
        marcarPedidoProntoNoPainel(event.data.codPedido);

        // 🔥 RESTAURADO: Toca o som de alerta para avisar o monitor na mesma hora! 🔥
        new Audio(chrome.runtime.getURL("som-normal.mp3")).play().catch(()=>{});
        
        // SALVA DADOS DE RASPAGEM NO COFRE ISOLADO
        const dateStr = new Date().toISOString().split('T')[0];
        const key = `jarvis_stats_scrape_${dateStr}`; // Cofre blindado
        
        chrome.storage.local.get([key], (res) => {
            let scrapeStats = res[key] || { prontos: 0, idsProntos: [] };
            
            if (!scrapeStats.idsProntos.includes(event.data.codPedido)) {
                scrapeStats.idsProntos.push(event.data.codPedido);
                scrapeStats.prontos++;
                chrome.storage.local.set({ [key]: scrapeStats });
            }
        });
    }

    if (event.data.type === "JARVIS_INJETAR_TAG_VALOR") marcarPedidoGrandeNoPainel(event.data.codPedido, event.data.valor);
    if (event.data.type === "JARVIS_REMOVER_TAG_PRONTO") removerPedidoProntoNoPainel(event.data.codPedido);
    if (event.data.type === "JARVIS_EXIBIR_AVISO") {
        criarModalSimples("modal-telegram-" + Date.now(), `<div style="text-align: center;"><img src="https://upload.wikimedia.org/wikipedia/commons/8/82/Telegram_logo.svg" style="width: 50px; margin-bottom: 15px;"><p style="font-size: 18px; color: #333; font-weight: bold;">${event.data.texto}</p></div>`, 'telegram');
        somAlerta.play().catch(()=>{});
    }
});

function acharElementoNome(card) {
    const spans = card.querySelectorAll('span, div');
    for (let el of spans) {
        if (el.innerText.length > 10 && !el.innerText.includes("Pronto") && !el.innerText.includes("Hub") && !el.innerText.includes("atraso") && !el.innerText.includes("TRM5")) return el;
    }
    return null;
}

function marcarPedidoProntoNoPainel(codPedido) {
    const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
    cards.forEach(card => {
        if (card.innerText.includes(codPedido) && !card.querySelector('.tag-pronto-jarvis')) {
            const elNome = acharElementoNome(card);
            if (elNome) {
                const tag = document.createElement('span');
                tag.className = 'tag-pronto-jarvis';
                tag.innerText = " - PEDIDO DADO PRONTO PELO RESTAURANTE";
                tag.style.cssText = "color: #d32f2f !important; font-weight: bold !important; font-size: 13px !important; animation: blinker 1.5s linear infinite;";
                if (!document.getElementById('jarvis-anim')) {
                    const s = document.createElement('style'); s.id = 'jarvis-anim'; s.textContent = "@keyframes blinker { 50% { opacity: 0; } }"; document.head.appendChild(s);
                }
                elNome.appendChild(tag);
                card.style.borderLeft = "8px solid #d32f2f";
            }
        }
    });
}

function marcarPedidoGrandeNoPainel(codPedido, valor) {
    const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
    cards.forEach(card => {
        if (card.innerText.includes(codPedido) && !card.querySelector('.tag-valor-jarvis')) {
            const elNome = acharElementoNome(card);
            if (elNome) {
                const tag = document.createElement('span'); tag.className = 'tag-valor-jarvis'; tag.innerText = ` [💰 PEDIDO GRANDE R$ ${valor.toFixed(2)}]`; tag.style.cssText = "color: #E65100 !important; font-weight: bold !important; font-size: 12px !important; background: #FFF3E0; padding: 2px 5px; border-radius: 4px; margin-left: 5px;"; elNome.appendChild(tag);
            }
        }
    });
}

function removerPedidoProntoNoPainel(codPedido) {
    const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
    cards.forEach(card => {
        if (card.innerText.includes(codPedido)) {
            const tag = card.querySelector('.tag-pronto-jarvis');
            if (tag) { tag.remove(); card.style.borderLeft = ""; }
        }
    });
}

// ⏱️ ================= CRONÔMETRO TRM5 AVANÇADO =================
// ⏱️ ================= CRONÔMETRO TRM5 AVANÇADO =================
function atualizarCronometros() {
    if (!paginaCorreta() || !isJarvisMasterActive) return;

    const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
    let qtdPedidosEstourados = 0; 
    
    cards.forEach(card => {
        const texto = card.innerText;
        if (!texto) return;
        const id = extrairNumeroPedido(texto);
        if (!id) return;
        
        const isColetado = texto.includes("Pronto para entrega");
        const isNoHub = texto.includes("Pedido no Hub");
        
        if (isColetado && !isNoHub) {
            let startTime = localStorage.getItem('jarvis_trm5_' + id);
            if (!startTime) {
                startTime = Date.now();
                localStorage.setItem('jarvis_trm5_' + id, startTime);
            }
            
            const elapsedSeconds = Math.floor((Date.now() - parseInt(startTime)) / 1000);
            const remainingSeconds = 300 - elapsedSeconds;
            
            let badge = card.querySelector('.jarvis-trm5-badge');
            if (!badge) {
                badge = document.createElement('div'); badge.className = 'jarvis-trm5-badge';
                const elNome = acharElementoNome(card);
                if (elNome) elNome.appendChild(badge); else card.appendChild(badge);
            }
            
            if (remainingSeconds > 0) {
                const min = Math.floor(remainingSeconds / 60), sec = remainingSeconds % 60;
                badge.innerHTML = `⏱️ TRM5: ${min}:${sec.toString().padStart(2, '0')}`;
                
                // 🔥 NOVIDADE: ALERTA DE 1 MINUTO FALTANDO 🔥
                if (remainingSeconds === 60 || remainingSeconds === 59) {
                    if (!badge.dataset.alerted1min) {
                        badge.dataset.alerted1min = "true";
                        new Audio(chrome.runtime.getURL("umminuto.mp3")).play().catch(()=>{});
                        badge.style.border = "2px solid #d32f2f"; // Borda vermelha pra chamar atenção
                    }
                }

                if (!badge.dataset.alerted1min) {
                    badge.style.cssText = "display: inline-block; background: #FFF3E0; color: #E65100; font-weight: bold; font-size: 13px; padding: 2px 6px; border-radius: 6px; margin-left: 8px; border: 1px solid #E65100;";
                } else {
                    // Mantém a borda vermelha avisando que tá no último minuto
                    badge.style.cssText = "display: inline-block; background: #FFF3E0; color: #d32f2f; font-weight: bold; font-size: 13px; padding: 2px 6px; border-radius: 6px; margin-left: 8px; border: 2px solid #d32f2f; animation: pulseRed 1s infinite;";
                }

            } else {
                qtdPedidosEstourados++; 
                const overSeconds = elapsedSeconds - 300, oMin = Math.floor(overSeconds / 60), oSec = overSeconds % 60;
                badge.innerHTML = `⚠️ TRM5 ESTOURADO (+${oMin}:${oSec.toString().padStart(2, '0')})`;
                badge.style.cssText = "display: inline-block; background: #d32f2f; color: white; font-weight: bold; font-size: 13px; padding: 2px 6px; border-radius: 6px; margin-left: 8px; animation: blinker 1s linear infinite;";
            }
        } else {
            localStorage.removeItem('jarvis_trm5_' + id);
            const badge = card.querySelector('.jarvis-trm5-badge'); if (badge) badge.remove();
        }
    });

    if (qtdPedidosEstourados > 5) {
        if (!alertaTrm5Ativo) {
            alertaTrm5Ativo = true; somAlerta.play().catch(()=>{});
            criarModalSimples("modal-gargalo-descida", `<div style="text-align: center;"><h3 style="color:#d32f2f; margin-top:0;">GARGALO DE DESCIDA!</h3><p style="font-size:15px; font-weight:bold;">Temos <strong>${qtdPedidosEstourados} pedidos</strong> com o TRM5 estourado no momento.</p><p style="margin-top:10px;">Por favor, acione os mensageiros via rádio ou WhatsApp para agilizarem a descida!</p></div>`, 'erro');
        }
    } else { alertaTrm5Ativo = false; }
}

setInterval(atualizarCronometros, 1000);

// ================= SCANNER PRINCIPAL =================
function escanearTela() {
    if (!paginaCorreta() || !isJarvisMasterActive) return;

    verificarLembretes();
    verificarFeedbackClima(); 
    injetarBotaoFiltroNativo(); 

    document.querySelectorAll('.jarvis-card-dup, .jarvis-card-sim').forEach(el => el.classList.remove('jarvis-card-dup', 'jarvis-card-sim'));

    const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
    let pedidos = [];
    let pedidosFaltandoColeta = 0; 
    let contagemRestaurantes = {};

    cards.forEach(el => {
        const texto = el.innerText;
        if (!texto) return;
        const id = extrairNumeroPedido(texto);
        if (!id) return;
        
        if (!texto.includes("Pronto para entrega")) pedidosFaltandoColeta++;
        
        const restaurante = extrairRestaurante(texto, id);
        pedidos.push({ id: id, texto: texto, element: el, restaurante: restaurante });

        if (restaurante !== "Restaurante Desconhecido" && restaurante !== "Loja não identificada") {
            contagemRestaurantes[restaurante] = (contagemRestaurantes[restaurante] || 0) + 1;
        }
    });

    // DETECÇÃO DE PROMOÇÃO
    let promoRestaurante = null;
    let promoQtd = 0;
    for (const [rest, qtd] of Object.entries(contagemRestaurantes)) {
        if (qtd > 20 && qtd > promoQtd) { promoRestaurante = rest; promoQtd = qtd; }
    }

    // 📢 NOTIFICADOR OPERACIONAL VIA TELEGRAM 📢
    if (typeof enviarMensagemTelegram === "function" && CONFIG.meuChatIdTelegram !== "COLOQUE_SEU_CHAT_ID_AQUI") {
        
        // 1. Agrupamento Inteligente de Lojas
        const variacoesMequi = ["mcdonald", "chickens do méqui", "sobremesas do méqui", "mccafé o dia todo", "chikens do mequi"];
        let totalMcdonaldsAgrupado = 0;
        let totalBurgerKing = 0;
        let totalMatsuri = 0;
        let totalSpoleto = 0;

        // Soma os pedidos das lojas específicas
        for (const [restaurante, qtd] of Object.entries(contagemRestaurantes)) {
            const nomeLower = restaurante.toLowerCase();
            
            if (variacoesMequi.some(v => nomeLower.includes(v))) {
                totalMcdonaldsAgrupado += qtd;
            } else if (nomeLower.includes("burger king")) {
                totalBurgerKing += qtd;
            } else if (nomeLower.includes("matsuri")) {
                totalMatsuri += qtd;
            } else if (nomeLower.includes("spoleto")) {
                totalSpoleto += qtd;
            }
        }

        // Função interna para disparar o alerta sem repetir código
        const dispararAlertaVolume = (nomeRede, qtdAtual) => {
            if (qtdAtual > 10) {
                // Só dispara se for a primeira vez batendo 10 ou se o volume subiu ainda mais
                if (!lojasAlertaDisparado[nomeRede] || qtdAtual > lojasAlertaDisparado[nomeRede]) {
                    lojasAlertaDisparado[nomeRede] = qtdAtual; 
                    
                    const msgVolume = `⚠️ *ALERTA DE VOLUME NO HUB*\n\nA rede *${nomeRede}* está com *${qtdAtual} pedidos* ativos na tela agora!\n\n🚨 _Risco de gargalo. Monitore o TRM5 e NRE15 da equipe!_`;
                    enviarMensagemTelegram(CONFIG.meuChatIdTelegram, msgVolume);
                }
            } else if (qtdAtual <= 5) {
                // Reseta a trava se acalmar para voltar a avisar se der pico de novo
                delete lojasAlertaDisparado[nomeRede];
            }
        };

        // Roda a checagem com os totais somados
        dispararAlertaVolume("McDonald's (Todas as Lojas)", totalMcdonaldsAgrupado);
        dispararAlertaVolume("Burger King", totalBurgerKing);
        dispararAlertaVolume("Matsuri", totalMatsuri);
        dispararAlertaVolume("Spoleto", totalSpoleto);

        // 2. Alerta de Promoção Geral Ativa (> 20 pedidos de qualquer OUTRA loja individual)
        if (promoRestaurante && promoRestaurante !== promoAlertaDisparado) {
            promoAlertaDisparado = promoRestaurante; 
            
            const msgPromo = `🔥 *ALERTA DE PROMOÇÃO DETECTADA*\n\n*${promoRestaurante}* estourou o volume e está com *${promoQtd} pedidos* na tela!\n\n📈 _Ação: Acione a liderança para checar disponibilidade de motoqueiros imediatamente._`;
            enviarMensagemTelegram(CONFIG.meuChatIdTelegram, msgPromo);
        } else if (!promoRestaurante) {
            promoAlertaDisparado = null; 
        }
    }
    
    // Salva a promoção globalmente para o Painel Dashboard e Telegram lerem
    chrome.storage.local.set({ jarvis_promo_ativa: promoRestaurante ? `${promoRestaurante} (${promoQtd})` : null });

    atualizarContadorVisual(pedidos.length, pedidosFaltandoColeta, promoRestaurante, promoQtd);

    if (isSpecialAlertsActive) {
        pedidos.forEach(p => {
            const nomeRestaurante = CONFIG.restaurantesEspeciais.find(r => p.texto.includes(r));
            if (nomeRestaurante) {
                if (!idsNotificados.has("especial_" + p.id)) {
                    somEspecial.play().catch(e => console.log("Som bloqueado", e));
                    criarModalCopiar(nomeRestaurante, p.id);
                    idsNotificados.add("especial_" + p.id);
                }
            }
        });
    }

    // COMPARAÇÃO DE DUPLICADOS (Apenas números 100% iguais)
    for (let i = 0; i < pedidos.length; i++) {
        for (let j = i + 1; j < pedidos.length; j++) {
            const p1 = pedidos[i], p2 = pedidos[j];
            if (p1.id === p2.id) {
                p1.element.classList.add('jarvis-card-dup'); 
                p2.element.classList.add('jarvis-card-dup');
                if (!idsNotificados.has("duplicado_" + p1.id)) {
                    somAlerta.play().catch(() => {});
                    criarModalSimples("modal-dup-" + p1.id, `<strong>PEDIDO DUPLICADO #${p1.id}</strong><br>Este número aparece 2x na tela.<br><div class="jarvis-card-info">${p1.restaurante}</div><div class="jarvis-card-info">${p2.restaurante}</div>`, 'erro');
                    idsNotificados.add("duplicado_" + p1.id);
                }
            }
        }
    }
    if (idsNotificados.size > 500) idsNotificados.clear();

    // for (let i = 0; i < pedidos.length; i++) {
    //     for (let j = i + 1; j < pedidos.length; j++) {
    //         const p1 = pedidos[i], p2 = pedidos[j];
    //         if (p1.id === p2.id) {
    //             p1.element.classList.add('jarvis-card-dup'); p2.element.classList.add('jarvis-card-dup');
    //             if (!idsNotificados.has("duplicado_" + p1.id)) {
    //                 somAlerta.play().catch(() => {});
    //                 criarModalSimples("modal-dup-" + p1.id, `<strong>PEDIDO DUPLICADO #${p1.id}</strong><br>Este número aparece 2x na tela.<br><div class="jarvis-card-info">${p1.restaurante}</div><div class="jarvis-card-info">${p2.restaurante}</div>`, 'erro');
    //                 idsNotificados.add("duplicado_" + p1.id);
    //             }
    //         } else if (numerosParecidos(p1.id, p2.id)) {
    //             p1.element.classList.add('jarvis-card-sim'); p2.element.classList.add('jarvis-card-sim');
    //             const chave = [p1.id, p2.id].sort().join("-");
    //             if (!idsNotificados.has("parecido_" + chave)) {
    //                 somAlerta.play().catch(() => {});
    //                 criarModalSimples("modal-sim-" + chave, `<strong>RISCO DE TROCA</strong><br>Números muito parecidos:<br><div class="jarvis-card-info">#${p1.id} - ${p1.restaurante}</div><div class="jarvis-card-info">#${p2.id} - ${p2.restaurante}</div>`, 'erro');
    //                 idsNotificados.add("parecido_" + chave);
    //             }
    //         }
    //     }
    // }
    // if (idsNotificados.size > 500) idsNotificados.clear();
}

setInterval(escanearTela, 3000);