// painel.js

const DEFAULT_ROTAS = {
    "1": ["Chef Verge", "Clicky Slime", "It's Grill", "Zapata Nachos", "Abacazo", "Oven Pizza", "Montana Grill", "KFC", "Sucão Wraps", "Sfiha Grill", "Spoleto", "Triamicci", "Giraffas", "Zhu Marmitas", "Di Frango", "Brasa Braba", "Sucão", "Tropical Banana"],
    "2": ["Bello Strogonoff", "Bendita Cozinha", "Buona Massa", "Capitão Camarão", "Divina Cozinha", "Doffee Donuts", "Funfit", "Gelato Borelli", "Massa & Pasta", "Spedini Trattoria", "Spettacolo", "Strogomania", "Vivenda do Camarão", "Salsa Grill", "Família Madalosso", "Fastalle"],
    "3": ["Naturalli Tapioca & Marmitas Fit", "Starbucks", "Dengo Chocolates", "Kopenhagen", "Nespresso", "Nespresso Shopping", "Zapata La Taqueria", "Fini", "Lindt", "Maria Açaí", "Yaca Mix de Açaí", "Coco Bambu Conceito", "Bio Mundo", "Casa Bauducco", "Dark Sugar Confeitaria", "Go Coffee", "Freddo Gelateria", "The Coffee", "Bacio di Latte", "Bubble Mix", "Multicoisas", "PBKids", "Granado", "Cacau Show"],
    "4": ["Barolo", "Badida", "Damarate", "Jun Sakamoto", "Baraquias", "Ninetto", "Roister", "Outback", "La Pasta"],
    "5": ["All Natural", "Frutaria São Paulo", "Legno", "Madero", "Milky Moo", "Vó Maria", "Ernesto Pizza"]
};

let config = {
    rotas: JSON.parse(JSON.stringify(DEFAULT_ROTAS)),
    responsaveis: { "1": "", "2": "", "3": "", "4": "", "5": "" },
    intervalos: [],
    criticos: [],
    vigiados: [],
    apiKey: "",
    prompt: "Você é um assistente operacional logístico.",
    darkMode: false
};

const somAlerta = new Audio("som-alerta.mp3");

// Filtro Ativo das Abas
let filtroAtual = "TODOS";
let lastPedidos = [];

// Guarda quais pedidos já apitaram para não apitar duas vezes
let pedidosJaVigiados = new Set();

// Init
chrome.storage.local.get(['jarvisRotasConfig', 'jarvisResponsaveis', 'jarvisIntervalos', 'jarvisTargetDrivers', 'jarvisVigiados', 'jarvisDarkMode', 'jarvisApiKey', 'jarvisPrompt'], (res) => {
    if(res.jarvisRotasConfig) config.rotas = res.jarvisRotasConfig;
    if(res.jarvisResponsaveis) config.responsaveis = res.jarvisResponsaveis;
    if(res.jarvisIntervalos) config.intervalos = res.jarvisIntervalos;
    if(res.jarvisTargetDrivers) config.criticos = res.jarvisTargetDrivers;
    if(res.jarvisVigiados) config.vigiados = res.jarvisVigiados;
    if(res.jarvisApiKey) config.apiKey = res.jarvisApiKey;
    if(res.jarvisPrompt) config.prompt = res.jarvisPrompt;
    if(res.jarvisDarkMode) { config.darkMode = true; document.body.classList.add('dark-mode'); }
    atualizarTitulosRotas();
});

// Eventos de Abas/Filtros
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.onclick = (e) => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        filtroAtual = e.target.dataset.filter;
        if (lastPedidos.length > 0) renderKanban(lastPedidos);
    };
});

// UI Basics
function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModals() { document.querySelectorAll('.overlay').forEach(el => el.classList.remove('open')); }
document.querySelectorAll('.modal-close').forEach(b => b.onclick = closeModals);
document.getElementById('btn-ciente-int').onclick = closeModals;

document.getElementById('btn-theme').onclick = () => {
    config.darkMode = document.body.classList.toggle('dark-mode');
    chrome.storage.local.set({ jarvisDarkMode: config.darkMode });
};

// Rotas
function atualizarTitulosRotas(contagens = {}) {
    for(let i=1; i<=5; i++) {
        let countTxt = contagens[i] !== undefined ? ` - 📦 ${contagens[i]} pedidos` : '';
        let spanResp = `<span>${config.responsaveis[i] || 'Ninguém escalado'}${countTxt}</span>`;
        let t = document.getElementById('titulo-r'+i);
        if(t) {
            if(i==1 || i==2) t.innerHTML = `ROTA ${i} (L2) ${spanResp}`;
            if(i==3) t.innerHTML = `ROTA 3 (Apoio) ${spanResp}`;
            if(i==4 || i==5) t.innerHTML = `ROTA ${i} (L3) ${spanResp}`;
        }
    }
    let tN = document.getElementById('titulo-rN');
    if(tN) {
        let countTxtN = contagens["N"] !== undefined ? `<span>📦 ${contagens["N"]} pedidos</span>` : '';
        tN.innerHTML = `S/ Rota / Retirados ${countTxtN}`;
    }
}

document.getElementById('btn-rotas').onclick = () => {
    for(let i=1; i<=5; i++) document.getElementById('inp-r'+i).value = config.responsaveis[i];
    openModal('modal-rotas');
};
document.getElementById('salvar-rotas').onclick = () => {
    for(let i=1; i<=5; i++) config.responsaveis[i] = document.getElementById('inp-r'+i).value.trim();
    chrome.storage.local.set({ jarvisResponsaveis: config.responsaveis }, () => {
        if(lastPedidos.length > 0) renderKanban(lastPedidos);
        else atualizarTitulosRotas();
        closeModals();
    });
};

// Lojas Tags
function renderTags() {
    for(let r=1; r<=5; r++) {
        const cont = document.getElementById('tags-r'+r);
        cont.innerHTML = '';
        if(config.rotas[r]) {
            config.rotas[r].forEach((loja, idx) => {
                const t = document.createElement('div'); t.className = 'tag';
                t.innerHTML = `${loja} <span class="tag-close" data-r="${r}" data-i="${idx}">×</span>`;
                cont.appendChild(t);
            });
        }
    }
    document.querySelectorAll('.tag-close').forEach(b => {
        b.onclick = (e) => {
            config.rotas[e.target.dataset.r].splice(e.target.dataset.i, 1);
            renderTags();
        }
    });
}
document.getElementById('btn-lojas').onclick = () => { renderTags(); openModal('modal-lojas'); };
document.querySelectorAll('[id^="add-tag-"]').forEach(inp => {
    inp.addEventListener('keypress', (e) => {
        if(e.key === 'Enter') {
            const val = e.target.value.trim();
            const r = e.target.id.split('-')[2];
            if(val && !config.rotas[r].includes(val)) {
                config.rotas[r].push(val);
                e.target.value = '';
                renderTags();
                const container = document.getElementById(`tags-r${r}`);
                container.scrollTop = container.scrollHeight;
            }
        }
    });
});
document.getElementById('salvar-lojas').onclick = () => { chrome.storage.local.set({ jarvisRotasConfig: config.rotas }, closeModals); };
document.getElementById('reset-lojas').onclick = () => {
    if(confirm("Restaurar lista oficial?")) {
        config.rotas = JSON.parse(JSON.stringify(DEFAULT_ROTAS));
        chrome.storage.local.set({ jarvisRotasConfig: config.rotas }, renderTags);
    }
};

// ================== CORREÇÃO AQUI (Intervalos, Críticos e Vigiados) ==================

// Intervalos
function renderIntervalos() {
    const box = document.getElementById('lista-intervalos');
    box.innerHTML = config.intervalos.map((int, i) => `
        <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-main); padding:12px; border:1px solid var(--border-color); border-radius:8px;">
            <span style="font-weight:600;">${int.nome} - <span style="color:var(--primary)">⏰ ${int.hora}</span></span>
            <button class="rm-int-btn" data-idx="${i}" style="color:#d32f2f; background:none; border:none; cursor:pointer; font-weight:bold; font-size:16px;">✕</button>
        </div>
    `).join('');

    // Adiciona a função de excluir após criar os botões no HTML
    document.querySelectorAll('.rm-int-btn').forEach(btn => {
        btn.onclick = (e) => {
            config.intervalos.splice(e.target.dataset.idx, 1);
            chrome.storage.local.set({ jarvisIntervalos: config.intervalos }, renderIntervalos);
        };
    });
}
document.getElementById('btn-intervalos').onclick = () => { renderIntervalos(); openModal('modal-intervalos'); };
document.getElementById('add-int').onclick = () => {
    const nome = document.getElementById('int-nome').value.trim();
    const hora = document.getElementById('int-hora').value;
    if(nome && hora) {
        config.intervalos.push({nome, hora});
        chrome.storage.local.set({ jarvisIntervalos: config.intervalos }, () => {
            document.getElementById('int-nome').value = ''; document.getElementById('int-hora').value = '';
            renderIntervalos();
        });
    }
};

setInterval(() => {
    const agora = new Date();
    const hh_mm = String(agora.getHours()).padStart(2,'0')+":"+String(agora.getMinutes()).padStart(2,'0');
    const dataHoje = agora.toISOString().split('T')[0];
    config.intervalos.forEach(int => {
        if(int.hora === hh_mm) {
            const ch = `jarvis_int_${dataHoje}_${int.nome}_${int.hora}`;
            if(!localStorage.getItem(ch)) {
                localStorage.setItem(ch, "ok");
                somAlerta.play().catch(()=>{});
                document.getElementById('alerta-int-nome').innerText = int.nome;
                openModal('alerta-intervalo-tela');
            }
        }
    });
}, 10000);

// Críticos
function renderCriticos() {
    const box = document.getElementById('lista-criticos');
    box.innerHTML = config.criticos.map((crit, i) => `
        <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-main); padding:12px; border:1px solid var(--border-color); border-radius:8px;">
            <span style="font-weight:600;">${crit}</span>
            <button class="rm-crit-btn" data-idx="${i}" style="color:#d32f2f; background:none; border:none; cursor:pointer; font-weight:bold; font-size:16px;">✕</button>
        </div>
    `).join('');

    document.querySelectorAll('.rm-crit-btn').forEach(btn => {
        btn.onclick = (e) => {
            config.criticos.splice(e.target.dataset.idx, 1);
            chrome.storage.local.set({ jarvisTargetDrivers: config.criticos }, renderCriticos);
        };
    });
}
document.getElementById('btn-criticos').onclick = () => { renderCriticos(); openModal('modal-criticos'); };
document.getElementById('add-crit').onclick = () => {
    const val = document.getElementById('crit-nome').value.trim();
    if(val && !config.criticos.includes(val)) {
        config.criticos.push(val);
        chrome.storage.local.set({ jarvisTargetDrivers: config.criticos }, () => { document.getElementById('crit-nome').value = ''; renderCriticos(); });
    }
};

// Restaurantes Vigiados (Notificações)
function renderVigiados() {
    const box = document.getElementById('lista-vigiados');
    box.innerHTML = config.vigiados.map((vig, i) => `
        <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-main); padding:12px; border:1px solid var(--border-color); border-radius:8px;">
            <span style="font-weight:600;">🔔 ${vig}</span>
            <button class="rm-vig-btn" data-idx="${i}" style="color:#d32f2f; background:none; border:none; cursor:pointer; font-weight:bold; font-size:16px;">✕</button>
        </div>
    `).join('');

    document.querySelectorAll('.rm-vig-btn').forEach(btn => {
        btn.onclick = (e) => {
            config.vigiados.splice(e.target.dataset.idx, 1);
            chrome.storage.local.set({ jarvisVigiados: config.vigiados }, renderVigiados);
        };
    });
}
document.getElementById('btn-vigiados').onclick = () => { renderVigiados(); openModal('modal-vigiados'); };
document.getElementById('add-vigiado').onclick = () => {
    const val = document.getElementById('vigiado-nome').value.trim();
    if(val && !config.vigiados.includes(val)) {
        config.vigiados.push(val);
        chrome.storage.local.set({ jarvisVigiados: config.vigiados }, () => { document.getElementById('vigiado-nome').value = ''; renderVigiados(); });
    }
};

// ====================================================================================

// IA
document.getElementById('btn-cfg').onclick = () => { document.getElementById('cfg-key').value = config.apiKey; document.getElementById('cfg-prompt').value = config.prompt; openModal('modal-cfg'); }
document.getElementById('salvar-cfg').onclick = () => { config.apiKey = document.getElementById('cfg-key').value; config.prompt = document.getElementById('cfg-prompt').value; chrome.storage.local.set({ jarvisApiKey: config.apiKey, jarvisPrompt: config.prompt }, closeModals); }
document.getElementById('btn-chat').onclick = () => { openModal('modal-chat'); document.getElementById('chat-input').focus(); }
document.getElementById('chat-send').onclick = envChat;
document.getElementById('chat-input').addEventListener('keypress', (e) => { if(e.key === 'Enter') envChat(); });

function formatarResposta(texto) {
    let formatado = texto.replace(/\[([^\]]+)\]\((https?:\/\/[^\s]+)\)/g, '<a href="$2" target="_blank">$1</a>');
    formatado = formatado.replace(/(^|[^"'])(https?:\/\/[^\s<]+)/g, '$1<a href="$2" target="_blank">$2</a>');
    formatado = formatado.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    formatado = formatado.replace(/\n/g, '<br>');
    return formatado;
}

async function envChat() {
    if(!config.apiKey) return alert("Configure a API Key em ⚙️.");
    const inp = document.getElementById('chat-input');
    const hist = document.getElementById('chat-history');
    const txt = inp.value.trim();
    if(!txt) return;

    hist.innerHTML += `<div class="msg user">${txt}</div>`;
    inp.value = '';
    const bDiv = document.createElement('div'); bDiv.className = 'msg bot'; bDiv.innerHTML = '<span style="opacity:0.5;">Digitando...</span>'; hist.appendChild(bDiv);
    hist.scrollTop = hist.scrollHeight;

    try {
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST", headers: { "Authorization": `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({ messages: [{ role: "system", content: config.prompt }, { role: "user", content: txt }], model: "openai/gpt-oss-120b", temperature: 0.4 })
        });
        const data = await res.json();
        bDiv.innerHTML = formatarResposta(data.choices[0].message.content);
    } catch (e) { bDiv.innerText = "❌ Erro ao conectar com o servidor da IA."; }
    hist.scrollTop = hist.scrollHeight;
}

// ================= RENDERIZADOR DO KANBAN =================
function identificarRotaPainel(textoNorm) {
    for (const [rota, restaurantes] of Object.entries(config.rotas)) {
        for (const rest of restaurantes) {
            if (textoNorm.includes(rest.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""))) return rota;
        }
    }
    return "N";
}

chrome.runtime.sendMessage({ type: "JARVIS_SOLICITAR_DADOS" }, (res) => { if(res) { lastPedidos = res; renderKanban(res); } });
chrome.runtime.onMessage.addListener((msg) => { if (msg.type === "JARVIS_SYNC_PAINEL") { lastPedidos = msg.payload; renderKanban(msg.payload); } });

function renderKanban(pedidos) {
    if (!pedidos || !Array.isArray(pedidos)) return;
    
    document.getElementById('status-conexao').innerHTML = `<span style="width:8px;height:8px;background:#16a34a;border-radius:50%;display:inline-block;"></span> Conectado às ${new Date().toLocaleTimeString()}`;

    // ================= LÓGICA DE DEMANDA E ALERTAS =================
    let emPreparoParaColetar = 0;
    let countL2ParaColetar = 0; // Exclusivo L2 (Rotas 1, 2, 3)
    let countL3ParaColetar = 0; // Exclusivo L3 Outback (Rota 4)
    let countKFC = 0; 
    
    pedidos.forEach(p => {
        const textoNorm = p.textoRaw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const r = identificarRotaPainel(textoNorm);

        if (!p.isPronto) {
            emPreparoParaColetar++;
            if (r === "1" || r === "2" || r === "3") countL2ParaColetar++;
            if (r === "4") countL3ParaColetar++;
        }
        if (textoNorm.includes("kfc") && !p.isNoHub) countKFC++;

        // Checa notificação de Restaurante Vigiado (Somente toca o som para pedidos NOVOS na tela)
        if (config.vigiados.length > 0) {
            const ehVigiado = config.vigiados.some(v => textoNorm.includes(v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")));
            if (ehVigiado && !pedidosJaVigiados.has(p.id)) {
                pedidosJaVigiados.add(p.id);
                somAlerta.play().catch(()=>{});
            }
        }
    });

    document.getElementById('contador-total').innerText = `📦 TOTAL NA TELA: ${pedidos.length}`;
    document.getElementById('contador-preparo').innerText = `⏳ PEDIDO PARA SER COLETADO: ${emPreparoParaColetar}`;
    
    let badgeDemanda = document.getElementById('badge-demanda');
    if (emPreparoParaColetar <= 25) {
        badgeDemanda.innerHTML = "🟢 DEMANDA ESTÁVEL";
        badgeDemanda.style.cssText = "color: #16a34a; background: #dcfce7; border-color: #bbf7d0; font-weight: 900;";
    } else if (emPreparoParaColetar > 25 && emPreparoParaColetar <= 35) {
        badgeDemanda.innerHTML = "🟡 DEMANDA MODERADA";
        badgeDemanda.style.cssText = "color: #b45309; background: #fef9c3; border-color: #fde047; font-weight: 900;";
    } else if (emPreparoParaColetar > 35 && emPreparoParaColetar <= 40) {
        badgeDemanda.innerHTML = "🔴 DEMANDA ELEVADA";
        badgeDemanda.style.cssText = "color: #dc2626; background: #fef2f2; border-color: #fca5a5; font-weight: 900;";
    } else {
        badgeDemanda.innerHTML = "🚨 ALERTA DE MUITA DEMANDA";
        badgeDemanda.style.cssText = "color: #fff; background: #dc2626; border-color: #991b1b; font-weight: 900; animation: pulseRed 1s infinite;";
    }

    let badgeL2 = document.getElementById('alerta-l2');
    if (countL2ParaColetar >= 40) {
        badgeL2.innerHTML = "🚨 ALTA DEMANDA L2 (>40)";
        badgeL2.style.cssText = "display: inline-flex; color: #fff; background: #9333ea; border-color: #6b21a8; font-weight: 900; animation: pulseRed 1s infinite;";
    } else { badgeL2.style.display = "none"; }

    let badgeL3 = document.getElementById('alerta-l3');
    if (countL3ParaColetar > 20) {
        badgeL3.innerHTML = "🚨 DIRECIONAR MENSAGEIRO L3 (OUTBACK)";
        badgeL3.style.cssText = "display: inline-flex; color: #fff; background: #ea580c; border-color: #9a3412; font-weight: 900; animation: pulseRed 1s infinite;";
    } else { badgeL3.style.display = "none"; }

    let badgeKFC = document.getElementById('alerta-kfc');
    if (countKFC > 10) {
        badgeKFC.innerHTML = "🍗 ALERTA ACÚMULO KFC";
        badgeKFC.style.cssText = "display: inline-flex; color: #fff; background: #dc2626; border-color: #991b1b; font-weight: 900; animation: pulseRed 1s infinite;";
    } else { badgeKFC.style.display = "none"; }
    // ================================================================

    // Aplicação do Filtro selecionado
    let pedidosFiltrados = pedidos.filter(p => {
        if (filtroAtual === "TODOS") return true;
        if (filtroAtual === "COLETAR") return !p.isPronto;
        if (filtroAtual === "RUA") return p.isPronto && !p.isNoHub;
        if (filtroAtual === "HUB") return p.isNoHub;
        return true;
    });

    const cols = { "1": "", "2": "", "3": "", "4": "", "5": "", "N": "" };
    let countRoutes = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "N": 0 };
    
    let contagens = {};
    pedidos.forEach(p => { contagens[p.id] = (contagens[p.id] || 0) + 1; });

    pedidosFiltrados.forEach(p => {
        const textoNorm = p.textoRaw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const r = identificarRotaPainel(textoNorm);
        countRoutes[r]++;
        
        let cls = `order-card card-r${r}`;
        if(contagens[p.id] > 1) cls += " dup-alert";
        
        // Critico
        let tagCritico = "";
        if(p.motorista) {
            const motN = p.motorista.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            if(config.criticos.some(c => motN.includes(c.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")))) {
                tagCritico = `<div class="critico-alert">🚨 CRÍTICO: ${p.motorista}</div>`;
            }
        }

        let tagRelogio = "";
        if (p.isPronto && !p.isNoHub && r !== "N" && p.startTime) {
            const elapsed = Math.floor((Date.now() - parseInt(p.startTime)) / 1000);
            const min = Math.floor(elapsed / 60).toString().padStart(2, '0');
            const sec = (elapsed % 60).toString().padStart(2, '0');

            if (elapsed >= 900) {
                tagRelogio = `<div class="badge-timer timer-danger">⚠️ ${min}:${sec}</div>`;
            } else {
                tagRelogio = `<div class="badge-timer timer-ok">⏱️ ${min}:${sec}</div>`;
            }
        }

        cols[r] += `
            <div class="${cls}">
                <div class="card-header">
                    <span class="order-id">#${p.id}</span>
                </div>
                <div class="order-rest">${p.restaurante}</div>
                ${p.isNoHub ? '<div class="status-hub">✓ Coletado - Hub</div>' : ''}
                ${tagCritico}
                ${tagRelogio}
            </div>
        `;
    });

    for(let i=1; i<=5; i++) document.getElementById('col-rota-'+i).innerHTML = cols[i];
    document.getElementById('col-rota-N').innerHTML = cols["N"];
    atualizarTitulosRotas(countRoutes);
}