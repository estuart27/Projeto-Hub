console.log("✅ Jarvis UI 7.0: Lojas em Tags + Correção de Escopo + Ícone Caminhada + Intervalos");

const defaultEntregadores = [];
const defaultIntervalos = [];
const defaultResponsaveis = { "1": "", "2": "", "3": "", "4": "", "5": "" };

const DEFAULT_ROTAS_CHAT = {
    "1": ["Chef Verge", "Clicky Slime", "It's Grill", "Zapata Nachos", "Abacazo", "Oven Pizza", "Montana Grill", "KFC", "Sucão Wraps", "Sfiha Grill", "Spoleto", "Triamicci", "Giraffas", "Zhu Marmitas", "Di Frango", "Brasa Braba", "Sucão", "Tropical Banana"],
    "2": ["Bello Strogonoff", "Bendita Cozinha", "Buona Massa", "Capitão Camarão", "Divina Cozinha", "Doffee Donuts", "Funfit", "Gelato Borelli", "Massa & Pasta", "Spedini Trattoria", "Spettacolo", "Strogomania", "Vivenda do Camarão", "Salsa Grill", "Família Madalosso", "Fastalle"],
    "3": ["Naturalli Tapioca & Marmitas Fit", "Starbucks", "Dengo Chocolates", "Kopenhagen", "Nespresso", "Nespresso Shopping", "Zapata La Taqueria", "Fini", "Lindt", "Maria Açaí", "Yaca Mix de Açaí", "Coco Bambu Conceito", "Bio Mundo", "Casa Bauducco", "Dark Sugar Confeitaria", "Go Coffee", "Freddo Gelateria", "The Coffee", "Bacio di Latte", "Bubble Mix", "Multicoisas", "PBKids", "Granado", "Cacau Show"],
    "4": ["Barolo", "Badida", "Damarate", "Jun Sakamoto", "Baraquias", "Ninetto", "Roister", "Outback", "La Pasta"],
    "5": ["All Natural", "Frutaria São Paulo", "Legno", "Madero", "Milky Moo", "Vó Maria", "Ernesto Pizza"]
};

async function getConfigs() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['jarvisApiKey', 'jarvisPrompt', 'jarvisDarkMode', 'jarvisTargetDrivers', 'jarvisResponsaveis', 'jarvisRotasConfig', 'jarvisIntervalos'], (res) => {
            resolve({
                apiKey: res.jarvisApiKey || "",
                systemPrompt: res.jarvisPrompt || "Você é um assistente operacional.",
                model: "openai/gpt-oss-120b",
                isDark: res.jarvisDarkMode || false,
                entregadores: res.jarvisTargetDrivers || defaultEntregadores,
                responsaveis: res.jarvisResponsaveis || defaultResponsaveis,
                rotasConfig: res.jarvisRotasConfig || JSON.parse(JSON.stringify(DEFAULT_ROTAS_CHAT)),
                intervalos: res.jarvisIntervalos || defaultIntervalos
            });
        });
    });
}

// ================= ESTILOS =================
const styleJarvis = document.createElement('style');
styleJarvis.textContent = `
    html.jarvis-dark-theme { filter: invert(0.92) hue-rotate(180deg) !important; background: #fff; }
    html.jarvis-dark-theme img, html.jarvis-dark-theme svg, html.jarvis-dark-theme .jarvis-ui-overlay, html.jarvis-dark-theme .jarvis-launcher, html.jarvis-dark-theme #jarvis-floating-btn { filter: invert(1) hue-rotate(180deg) !important; }

    .jarvis-ui-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); backdrop-filter: blur(4px); z-index: 2147483647; display: none; align-items: center; justify-content: center; opacity: 0; transition: 0.2s ease; }
    .jarvis-ui-overlay.open { display: flex !important; opacity: 1; }

    .jarvis-window { width: 600px; height: 750px; max-height: 90vh; background: #fff; border-radius: 20px; box-shadow: 0 20px 50px rgba(0,0,0,0.3); display: flex; flex-direction: column; overflow: hidden; font-family: -apple-system, sans-serif; transform: scale(0.95); transition: 0.2s ease; }
    .jarvis-ui-overlay.open .jarvis-window { transform: scale(1); }

    .jarvis-header-premium { padding: 18px 24px; border-bottom: 1px solid #f0f0f0; display: flex; justify-content: space-between; align-items: center; }
    .jarvis-profile { display: flex; align-items: center; gap: 12px; }
    .jarvis-avatar { width: 40px; height: 40px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 18px; color: white;}
    .jarvis-info h3 { margin: 0; font-size: 16px; color: #333; font-weight: 700; }
    .jarvis-info span { font-size: 12px; color: #4CAF50; }
    .jarvis-close-x { cursor: pointer; color: #999; font-size: 20px; }
    .jarvis-close-x:hover { color: #EA1D2C; }

    .jarvis-content { flex: 1; padding: 20px; overflow-y: auto; background: #fff; display: flex; flex-direction: column; gap: 15px; }
    
    .jarvis-input-group { margin-bottom: 10px; }
    .jarvis-input-group label { display: block; font-size: 13px; font-weight: bold; color: #555; margin-bottom: 4px;}
    .jarvis-spec { font-size: 11px; color: #777; margin-bottom: 5px; display: block; }
    .jarvis-input-style { width: 100%; border: 1px solid #ddd; padding: 10px 12px; border-radius: 10px; background: #f9f9f9; font-size: 14px; outline: none; box-sizing: border-box; }
    
    .jarvis-tag-container { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px; border: 1px solid #eee; border-radius: 8px; background: #fafafa; min-height: 45px; max-height: 120px; overflow-y: auto; margin-bottom: 5px; }
    .jarvis-tag { background: #fff; color: #333; padding: 4px 10px; border-radius: 16px; font-size: 12px; display: flex; align-items: center; gap: 6px; border: 1px solid #ddd; font-weight: 500; box-shadow: 0 1px 2px rgba(0,0,0,0.05); transition: 0.2s; }
    .jarvis-tag:hover { border-color: #EA1D2C; }
    .jarvis-tag-close { cursor: pointer; color: #999; font-weight: bold; border-radius: 50%; width: 16px; height: 16px; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
    .jarvis-tag-close:hover { background: #ffebee; color: #d32f2f; }
    .jarvis-tag-input { width: 100%; border: 1px dashed #ccc; padding: 8px 12px; border-radius: 8px; font-size: 13px; outline: none; background: #fff; transition: 0.2s; }
    .jarvis-tag-input:focus { border-color: #1565C0; background: #f4f9ff; }
    
    .jarvis-list-item { display: flex; justify-content: space-between; align-items: center; padding: 10px; background: #f9f9f9; border: 1px solid #eee; border-radius: 8px; font-size: 13px; color: #333; }
    .jarvis-btn-remover { background: #ffebee; color: #d32f2f; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer; font-weight: bold; transition: 0.2s; }
    
    .msg { padding: 12px 16px; border-radius: 16px; max-width: 85%; font-size: 14px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; }
    .msg.bot { background: #F3F4F6; color: #1F2937; align-self: flex-start; border-bottom-left-radius: 4px; }
    .msg.user { background: #FFF0E3; color: #5A3A29; align-self: flex-end; border-bottom-right-radius: 4px; }

    .jarvis-footer-ui { padding: 15px 20px; border-top: 1px solid #f0f0f0; background: #fff; display: flex; gap: 10px; align-items: flex-end; }
    .jarvis-chat-textarea { resize: none; height: 20px; overflow: hidden; }

    .jarvis-launcher { position: fixed; bottom: 100px; left: 30px; display: none; flex-direction: column; gap: 15px; z-index: 2147483646; }
    .launcher-item { width: 56px; height: 56px; border-radius: 18px; background: #fff; box-shadow: 0 10px 25px rgba(234, 29, 44, 0.25); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.3s; }
    .launcher-item:hover { transform: scale(1.1) translateY(-5px); }
    .launcher-item svg { width: 30px; height: 30px; fill: #EA1D2C; }

    #jarvis-floating-btn { position: fixed; bottom: 30px; left: 30px; width: 64px; height: 64px; border-radius: 50%; border: none; cursor: pointer; z-index: 2147483646; display: none; align-items: center; justify-content: center; background: linear-gradient(135deg, #FF4B55, #EA1D2C); box-shadow: 0 12px 30px rgba(234, 29, 44, 0.4); transition: 0.3s; }
    #jarvis-floating-btn:hover { transform: scale(1.08) translateY(-3px); }
`;
document.head.appendChild(styleJarvis);

function formatarResposta(texto) {
    let formatado = texto.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>');
    formatado = formatado.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    return formatado;
}

// ================= UI BUILDER =================
async function criarInterfaceUnificada() {
    const config = await getConfigs();
    let listaEntregadores = config.entregadores;
    let responsaveis = config.responsaveis;
    let rotasConfig = config.rotasConfig;
    let listaIntervalos = config.intervalos;
    
    if (config.isDark) document.documentElement.classList.add('jarvis-dark-theme');

    const btnFloat = document.createElement('button');
    btnFloat.id = 'jarvis-floating-btn';
    btnFloat.innerHTML = `<svg viewBox="0 0 24 24" fill="white" style="width:34px;"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm0 16a1.5 1.5 0 1 1 1.5-1.5A1.5 1.5 0 0 1 12 18Zm1.5-5.4A2.5 2.5 0 0 0 12 8a2.5 2.5 0 0 0-2.5 2.5 1 1 0 0 1-2 0 4.5 4.5 0 0 1 9 0 4.5 4.5 0 0 1-2.4 4l-.6.4v1.1a1 1 0 0 1-2 0v-2a1 1 0 0 1 .5-.9Z"></path></svg>`;
    document.body.appendChild(btnFloat);

    const launcher = document.createElement('div');
    launcher.className = 'jarvis-launcher';
    launcher.innerHTML = `
        <div class="launcher-item" id="open-intervalos-btn" title="Agendar Intervalos">
            <svg viewBox="0 0 24 24"><path d="M20 3H4v10c0 2.21 1.79 4 4 4h6c2.21 0 4-1.79 4-4v-3h2c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 5h-2V5h2v3zM4 19h16v2H4z"/></svg>
        </div>
        <div class="launcher-item" id="open-rotas-btn" title="Configurar Responsáveis das Rotas">
            <svg viewBox="0 0 24 24"><path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7"></path></svg>
        </div>
        <div class="launcher-item" id="open-lojas-btn" title="Mapeamento de Lojas nas Rotas">
            <svg viewBox="0 0 24 24"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"></path></svg>
        </div>
        <div class="launcher-item" id="open-entregadores-btn" title="Entregadores Críticos">
            <svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"></path></svg>
        </div>
        <div class="launcher-item" id="toggle-theme-btn" title="Alternar Modo Noturno">
            <svg id="icon-theme" viewBox="0 0 24 24">
                ${config.isDark 
                    ? '<path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" stroke="#EA1D2C" stroke-width="2" fill="none"></path>' 
                    : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>'}
            </svg>
        </div>
        <div class="launcher-item" id="open-cfg-btn" title="Configurações IA">
            <svg viewBox="0 0 24 24"><path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.06-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.73,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.06,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.43-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.49-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z"></path></svg>
        </div>
        <div class="launcher-item" id="open-chat-btn" title="Chat Jarvis">
            <svg viewBox="0 0 24 24"><path d="M12 2C6.477 2 2 6.03 2 11c0 2.84 1.503 5.372 3.84 7.027A8.956 8.956 0 014 21.5a.5.5 0 00.612.578c1.691-.432 3.167-1.284 4.316-2.404A11.082 11.082 0 0012 20c5.523 0 10-4.03 10-9s-4.477-9-10-9z"></path></svg>
        </div>
    `;
    document.body.appendChild(launcher);

    // ================= OVERLAY INTERVALOS =================
    const intervalosOverlay = document.createElement('div');
    intervalosOverlay.id = 'ov-intervalos';
    intervalosOverlay.className = 'jarvis-ui-overlay';
    intervalosOverlay.innerHTML = `
        <div class="jarvis-window" style="height: 550px;">
            <div class="jarvis-header-premium">
                <div class="jarvis-profile">
                    <div class="jarvis-avatar" style="background:#795548">☕</div>
                    <div class="jarvis-info"><h3>Controle de Intervalos</h3><span>Agende os horários de pausa</span></div>
                </div>
                <div class="jarvis-close-x" id="close-intervalos">✕</div>
            </div>
            <div class="jarvis-content">
                <div style="display: flex; gap: 10px; margin-bottom: 15px;">
                    <input type="text" id="novo-intervalo-nome" class="jarvis-input-style" style="flex:2;" placeholder="Nome do colaborador...">
                    <input type="time" id="novo-intervalo-hora" class="jarvis-input-style" style="flex:1;">
                    <button id="add-intervalo-btn" style="background: #795548; color:white; border:none; padding:12px 18px; border-radius:10px; cursor:pointer; font-weight:bold;">Agendar</button>
                </div>
                <ul id="lista-intervalos" style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; overflow-y: auto;">
                </ul>
            </div>
        </div>
    `;
    document.body.appendChild(intervalosOverlay);

    function renderizarIntervalos() {
        const ul = document.getElementById('lista-intervalos');
        ul.innerHTML = '';
        listaIntervalos.forEach((int, index) => {
            const li = document.createElement('li');
            li.className = 'jarvis-list-item';
            li.innerHTML = `<span><strong>${int.nome}</strong> - ⏰ ${int.hora}</span> <button class="jarvis-btn-remover intervalo-rm" data-index="${index}">Remover</button>`;
            ul.appendChild(li);
        });

        document.querySelectorAll('.intervalo-rm').forEach(btn => {
            btn.onclick = (e) => {
                const i = e.target.getAttribute('data-index');
                listaIntervalos.splice(i, 1);
                chrome.storage.local.set({ jarvisIntervalos: listaIntervalos });
                renderizarIntervalos();
            };
        });
    }

    document.getElementById('open-intervalos-btn').onclick = () => {
        renderizarIntervalos();
        intervalosOverlay.classList.add('open');
        launcher.style.display = 'none';
    };
    document.getElementById('close-intervalos').onclick = () => intervalosOverlay.classList.remove('open');
    document.getElementById('add-intervalo-btn').onclick = () => {
        const nome = document.getElementById('novo-intervalo-nome').value.trim();
        const hora = document.getElementById('novo-intervalo-hora').value;
        if (nome && hora) {
            listaIntervalos.push({ nome, hora });
            chrome.storage.local.set({ jarvisIntervalos: listaIntervalos });
            document.getElementById('novo-intervalo-nome').value = '';
            document.getElementById('novo-intervalo-hora').value = '';
            renderizarIntervalos();
        } else {
            alert("Preencha o nome e o horário do intervalo!");
        }
    };


    // ================= LOOP CHECKER DE INTERVALOS =================
    // Verifica a cada 15 segundos se chegou a hora de algum intervalo agendado
    setInterval(() => {
        if (!listaIntervalos || listaIntervalos.length === 0) return;

        const agora = new Date();
        const hh = String(agora.getHours()).padStart(2, '0');
        const mm = String(agora.getMinutes()).padStart(2, '0');
        const horaAtual = `${hh}:${mm}`;
        const dataHoje = agora.toISOString().split('T')[0];

        listaIntervalos.forEach(int => {
            if (int.hora === horaAtual) {
                // Cria uma chave no storage local para alertar apenas 1x no dia
                const chaveNotificacao = `jarvis_int_notificado_${dataHoje}_${int.nome}_${int.hora}`;
                if (!localStorage.getItem(chaveNotificacao)) {
                    localStorage.setItem(chaveNotificacao, "ok");
                    // Dispara o comando para o content.js mostrar o modal na tela principal
                    window.postMessage({ type: "JARVIS_ALERTA_INTERVALO", nome: int.nome, hora: int.hora }, "*");
                }
            }
        });
    }, 15000);


    // ================= OVERLAY DE ROTAS (RESPONSÁVEIS) =================
    const rotasOverlay = document.createElement('div');
    rotasOverlay.id = 'ov-rotas';
    rotasOverlay.className = 'jarvis-ui-overlay';
    rotasOverlay.innerHTML = `
        <div class="jarvis-window" style="height: 600px;">
            <div class="jarvis-header-premium">
                <div class="jarvis-profile">
                    <div class="jarvis-avatar" style="background:#1565C0">🚶</div>
                    <div class="jarvis-info"><h3>Controle de Rotas</h3><span>Defina os responsáveis</span></div>
                </div>
                <div class="jarvis-close-x" id="close-rotas">✕</div>
            </div>
            <div class="jarvis-content">
                <div class="jarvis-input-group">
                    <label style="color:#1565C0;">🔵 ROTA 1</label>
                    <span class="jarvis-spec">Especificação: L2</span>
                    <input type="text" id="input-rota-1" class="jarvis-input-style" placeholder="Nome do colaborador..." value="${responsaveis['1']}">
                </div>
                <div class="jarvis-input-group">
                    <label style="color:#2E7D32;">🟢 ROTA 2</label>
                    <span class="jarvis-spec">Especificação: L2</span>
                    <input type="text" id="input-rota-2" class="jarvis-input-style" placeholder="Nome do colaborador..." value="${responsaveis['2']}">
                </div>
                <div class="jarvis-input-group">
                    <label style="color:#6A1B9A;">🟣 ROTA 3</label>
                    <span class="jarvis-spec">Especificação: Apoio (L2 + L1)</span>
                    <input type="text" id="input-rota-3" class="jarvis-input-style" placeholder="Nome do colaborador..." value="${responsaveis['3']}">
                </div>
                <div class="jarvis-input-group">
                    <label style="color:#E65100;">🟠 ROTA 4</label>
                    <span class="jarvis-spec">Especificação: L3 (Reta do Outback)</span>
                    <input type="text" id="input-rota-4" class="jarvis-input-style" placeholder="Nome do colaborador..." value="${responsaveis['4']}">
                </div>
                <div class="jarvis-input-group">
                    <label style="color:#C62828;">🔴 ROTA 5</label>
                    <span class="jarvis-spec">Especificação: L3 (Reta do Madero)</span>
                    <input type="text" id="input-rota-5" class="jarvis-input-style" placeholder="Nome do colaborador..." value="${responsaveis['5']}">
                </div>
            </div>
            <div class="jarvis-footer-ui">
                <button id="salvar-rotas" style="width:100%; background:#1565C0; color:white; border:none; padding:12px; border-radius:10px; cursor:pointer; font-weight:bold;">Salvar Responsáveis</button>
            </div>
        </div>
    `;
    document.body.appendChild(rotasOverlay);

    // ================= OVERLAY MAPEAMENTO DE LOJAS =================
    const lojasOverlay = document.createElement('div');
    lojasOverlay.id = 'ov-lojas';
    lojasOverlay.className = 'jarvis-ui-overlay';
    
    function renderizarTagsLojas() {
        for (let r = 1; r <= 5; r++) {
            const container = document.getElementById(`tags-rota-${r}`);
            if (!container) continue;
            container.innerHTML = '';
            if (rotasConfig[r]) {
                rotasConfig[r].forEach((loja, index) => {
                    const tag = document.createElement('div');
                    tag.className = 'jarvis-tag';
                    tag.innerHTML = `<span>${loja}</span> <span class="jarvis-tag-close" data-rota="${r}" data-index="${index}">×</span>`;
                    container.appendChild(tag);
                });
            }
        }
        document.querySelectorAll('.jarvis-tag-close').forEach(btn => {
            btn.onclick = (e) => {
                const r = e.target.getAttribute('data-rota');
                const i = e.target.getAttribute('data-index');
                rotasConfig[r].splice(i, 1);
                renderizarTagsLojas();
            };
        });
    }

    lojasOverlay.innerHTML = `
        <div class="jarvis-window" style="height: 700px;">
            <div class="jarvis-header-premium">
                <div class="jarvis-profile">
                    <div class="jarvis-avatar" style="background:#f57c00">🏬</div>
                    <div class="jarvis-info"><h3>Mapeamento de Lojas</h3><span>Gerencie os restaurantes de cada rota</span></div>
                </div>
                <div class="jarvis-close-x" id="close-lojas">✕</div>
            </div>
            <div class="jarvis-content" style="padding-bottom: 5px;">
                <div class="jarvis-input-group">
                    <label style="color:#1565C0;">🔵 ROTA 1</label>
                    <div class="jarvis-tag-container" id="tags-rota-1"></div>
                    <input type="text" class="jarvis-tag-input" data-rota="1" placeholder="+ Digite a loja e aperte Enter">
                </div>
                <div class="jarvis-input-group">
                    <label style="color:#2E7D32;">🟢 ROTA 2</label>
                    <div class="jarvis-tag-container" id="tags-rota-2"></div>
                    <input type="text" class="jarvis-tag-input" data-rota="2" placeholder="+ Digite a loja e aperte Enter">
                </div>
                <div class="jarvis-input-group">
                    <label style="color:#6A1B9A;">🟣 ROTA 3</label>
                    <div class="jarvis-tag-container" id="tags-rota-3"></div>
                    <input type="text" class="jarvis-tag-input" data-rota="3" placeholder="+ Digite a loja e aperte Enter">
                </div>
                <div class="jarvis-input-group">
                    <label style="color:#E65100;">🟠 ROTA 4</label>
                    <div class="jarvis-tag-container" id="tags-rota-4"></div>
                    <input type="text" class="jarvis-tag-input" data-rota="4" placeholder="+ Digite a loja e aperte Enter">
                </div>
                <div class="jarvis-input-group">
                    <label style="color:#C62828;">🔴 ROTA 5</label>
                    <div class="jarvis-tag-container" id="tags-rota-5"></div>
                    <input type="text" class="jarvis-tag-input" data-rota="5" placeholder="+ Digite a loja e aperte Enter">
                </div>
            </div>
            <div class="jarvis-footer-ui" style="display: flex; gap: 10px;">
                <button id="reset-lojas" style="flex: 1; background:#f44336; color:white; border:none; padding:12px; border-radius:10px; cursor:pointer; font-weight:bold;">Restaurar Padrão</button>
                <button id="salvar-lojas" style="flex: 2; background:#f57c00; color:white; border:none; padding:12px; border-radius:10px; cursor:pointer; font-weight:bold;">Salvar Mapeamento</button>
            </div>
        </div>
    `;
    document.body.appendChild(lojasOverlay);

    document.querySelectorAll('.jarvis-tag-input').forEach(input => {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const novaLoja = e.target.value.trim();
                const rotaId = e.target.getAttribute('data-rota');
                if (novaLoja && !rotasConfig[rotaId].includes(novaLoja)) {
                    rotasConfig[rotaId].push(novaLoja);
                    e.target.value = '';
                    renderizarTagsLojas();
                    const container = document.getElementById(`tags-rota-${rotaId}`);
                    container.scrollTop = container.scrollHeight;
                }
            }
        });
    });

    // ================= OVERLAY DE ENTREGADORES CRITICOS =================
    const entregadoresOverlay = document.createElement('div');
    entregadoresOverlay.id = 'ov-entregadores';
    entregadoresOverlay.className = 'jarvis-ui-overlay';
    entregadoresOverlay.innerHTML = `
        <div class="jarvis-window" style="height: 550px;">
            <div class="jarvis-header-premium">
                <div class="jarvis-profile">
                    <div class="jarvis-avatar" style="background:linear-gradient(135deg, #FF4B55, #EA1D2C)">🚨</div>
                    <div class="jarvis-info"><h3>Entregadores Críticos</h3><span>Atenção Redobrada no Card</span></div>
                </div>
                <div class="jarvis-close-x" id="close-entregadores">✕</div>
            </div>
            <div class="jarvis-content">
                <div style="display: flex; gap: 10px; margin-bottom: 15px;">
                    <input type="text" id="novo-entregador-input" class="jarvis-input-style" placeholder="Nome exato do entregador...">
                    <button id="add-entregador-btn" style="background: #EA1D2C; color:white; border:none; padding:12px 18px; border-radius:10px; cursor:pointer; font-weight:bold;">Adicionar</button>
                </div>
                <ul id="lista-entregadores" style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; overflow-y: auto;">
                </ul>
            </div>
        </div>
    `;
    document.body.appendChild(entregadoresOverlay);

    // ================= MODAIS EXISTENTES (CHAT & CFG) =================
    const chatOverlay = document.createElement('div');
    chatOverlay.id = 'ov-chat';
    chatOverlay.className = 'jarvis-ui-overlay';
    chatOverlay.innerHTML = `
        <div class="jarvis-window">
            <div class="jarvis-header-premium">
                <div class="jarvis-profile">
                    <div class="jarvis-avatar" style="background:#000">J</div>
                    <div class="jarvis-info"><h3>Jarvis IA</h3><span>Online</span></div>
                </div>
                <div class="jarvis-close-x" id="close-chat">✕</div>
            </div>
            <div class="jarvis-content" id="chat-history"><div class="msg bot">Olá! Como posso ajudar na operação?</div></div>
            <div class="jarvis-footer-ui">
                <textarea id="chat-input" class="jarvis-input-style jarvis-chat-textarea" placeholder="Digite..." rows="1"></textarea>
                <button id="chat-send" style="background: linear-gradient(135deg, #FF4B55, #EA1D2C); color:white; border:none; padding:12px 18px; border-radius:10px; cursor:pointer; font-weight:bold;">Enviar</button>
            </div>
        </div>
    `;
    document.body.appendChild(chatOverlay);

    const cfgOverlay = document.createElement('div');
    cfgOverlay.id = 'ov-cfg';
    cfgOverlay.className = 'jarvis-ui-overlay';
    cfgOverlay.innerHTML = `
        <div class="jarvis-window">
            <div class="jarvis-header-premium">
                <div class="jarvis-profile">
                    <div class="jarvis-avatar" style="background:linear-gradient(135deg, #666, #333)">⚙️</div>
                    <div class="jarvis-info"><h3>Configurações</h3><span>Chaves de Acesso IA</span></div>
                </div>
                <div class="jarvis-close-x" id="close-cfg">✕</div>
            </div>
            <div class="jarvis-content">
                <p style="font-size:13px; color:#666; margin-bottom:5px;"><strong>Chave de API (Groq):</strong></p>
                <input type="password" id="cfg-key" class="jarvis-input-style" autocomplete="new-password">
                <p style="font-size:13px; color:#666; margin:15px 0 5px 0;"><strong>Prompt do Sistema:</strong></p>
                <textarea id="cfg-prompt" class="jarvis-input-style" style="height:350px; resize:none; font-size:12px;"></textarea>
            </div>
            <div class="jarvis-footer-ui">
                <button id="cfg-salvar" style="width:100%; background:#2e7d32; color:white; border:none; padding:12px; border-radius:10px; cursor:pointer; font-weight:bold;">Salvar Alterações</button>
            </div>
        </div>
    `;
    document.body.appendChild(cfgOverlay);

    // ================= LÓGICAS E EVENTOS =================

    // Tema
    btnFloat.onclick = () => launcher.style.display = (launcher.style.display === 'flex') ? 'none' : 'flex';
    document.getElementById('toggle-theme-btn').onclick = () => {
        const isDarkNow = document.documentElement.classList.toggle('jarvis-dark-theme');
        chrome.storage.local.set({ jarvisDarkMode: isDarkNow });
        document.getElementById('icon-theme').innerHTML = isDarkNow 
            ? '<path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" stroke="#EA1D2C" stroke-width="2" fill="none"></path>' 
            : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
    };

    // Rotas
    document.getElementById('open-rotas-btn').onclick = () => { rotasOverlay.classList.add('open'); launcher.style.display = 'none'; };
    document.getElementById('close-rotas').onclick = () => rotasOverlay.classList.remove('open');
    document.getElementById('salvar-rotas').onclick = () => {
        responsaveis = {
            "1": document.getElementById('input-rota-1').value.trim() || "Não definido",
            "2": document.getElementById('input-rota-2').value.trim() || "Não definido",
            "3": document.getElementById('input-rota-3').value.trim() || "Não definido",
            "4": document.getElementById('input-rota-4').value.trim() || "Não definido",
            "5": document.getElementById('input-rota-5').value.trim() || "Não definido"
        };
        chrome.storage.local.set({ jarvisResponsaveis: responsaveis }, () => {
            alert("✅ Responsáveis por rota atualizados!");
            rotasOverlay.classList.remove('open');
        });
    };

    // Lojas
    document.getElementById('open-lojas-btn').onclick = () => { 
        renderizarTagsLojas(); 
        lojasOverlay.classList.add('open'); 
        launcher.style.display = 'none'; 
    };
    document.getElementById('close-lojas').onclick = () => lojasOverlay.classList.remove('open');
    document.getElementById('salvar-lojas').onclick = () => {
        chrome.storage.local.set({ jarvisRotasConfig: rotasConfig }, () => {
            alert("✅ Mapeamento de restaurantes salvo com sucesso!");
            lojasOverlay.classList.remove('open');
        });
    };
    document.getElementById('reset-lojas').onclick = () => {
        if(confirm("Tem certeza que deseja restaurar a lista para o padrão oficial? Tudo que você editou aqui será perdido.")) {
            rotasConfig = JSON.parse(JSON.stringify(DEFAULT_ROTAS_CHAT));
            chrome.storage.local.set({ jarvisRotasConfig: rotasConfig }, () => {
                renderizarTagsLojas();
                alert("Restaurado para o padrão inicial!");
            });
        }
    };

    // Entregadores Críticos
    function renderizarEntregadores() {
        const ul = document.getElementById('lista-entregadores');
        ul.innerHTML = '';
        listaEntregadores.forEach((entregador, index) => {
            const li = document.createElement('li');
            li.className = 'jarvis-list-item';
            li.innerHTML = `<span>${entregador}</span> <button class="jarvis-btn-remover entregador-rm" data-index="${index}">Remover</button>`;
            ul.appendChild(li);
        });

        document.querySelectorAll('.entregador-rm').forEach(btn => {
            btn.onclick = (e) => {
                const i = e.target.getAttribute('data-index');
                listaEntregadores.splice(i, 1);
                chrome.storage.local.set({ jarvisTargetDrivers: listaEntregadores });
                renderizarEntregadores();
            };
        });
    }
    document.getElementById('open-entregadores-btn').onclick = () => {
        chrome.storage.local.get(['jarvisTargetDrivers'], (res) => {
            if (res.jarvisTargetDrivers) listaEntregadores = res.jarvisTargetDrivers;
            renderizarEntregadores();
            entregadoresOverlay.classList.add('open');
            launcher.style.display = 'none';
        });
    };
    document.getElementById('close-entregadores').onclick = () => entregadoresOverlay.classList.remove('open');
    document.getElementById('add-entregador-btn').onclick = () => {
        const input = document.getElementById('novo-entregador-input');
        const novoEntregador = input.value.trim();
        if (novoEntregador && !listaEntregadores.includes(novoEntregador)) {
            listaEntregadores.push(novoEntregador);
            chrome.storage.local.set({ jarvisTargetDrivers: listaEntregadores });
            input.value = '';
            renderizarEntregadores();
        }
    };

    // Chat
    document.getElementById('open-chat-btn').onclick = () => { chatOverlay.classList.add('open'); launcher.style.display = 'none'; setTimeout(() => document.getElementById('chat-input').focus(), 300); };
    document.getElementById('close-chat').onclick = () => chatOverlay.classList.remove('open');

    // Cfg
    document.getElementById('open-cfg-btn').onclick = () => {
        chrome.storage.local.get(['jarvisApiKey', 'jarvisPrompt'], (res) => {
            document.getElementById('cfg-key').value = res.jarvisApiKey || "";
            document.getElementById('cfg-prompt').value = res.jarvisPrompt || "";
            cfgOverlay.classList.add('open');
            launcher.style.display = 'none';
        });
    };
    document.getElementById('close-cfg').onclick = () => cfgOverlay.classList.remove('open');
    document.getElementById('cfg-salvar').onclick = () => {
        chrome.storage.local.set({ jarvisApiKey: document.getElementById('cfg-key').value, jarvisPrompt: document.getElementById('cfg-prompt').value }, () => {
            alert("✅ Configurações salvas!");
            cfgOverlay.classList.remove('open');
        });
    };
    document.getElementById('chat-send').onclick = enviarPergunta;
    document.getElementById('chat-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviarPergunta(); }
    });
}

// ================= LÓGICA DA IA =================
async function enviarPergunta() {
    const config = await getConfigs();
    if (!config.apiKey) { alert("Configure a API Key."); return; }

    const input = document.getElementById('chat-input');
    const history = document.getElementById('chat-history');
    const texto = input.value.trim();
    if (!texto) return;

    const uDiv = document.createElement('div'); uDiv.className = 'msg user'; uDiv.innerText = texto; history.appendChild(uDiv); input.value = '';
    const bDiv = document.createElement('div'); bDiv.className = 'msg bot'; bDiv.innerText = '...'; history.appendChild(bDiv); history.scrollTop = history.scrollHeight;

    try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST", headers: { "Authorization": `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({ messages: [{ role: "system", content: config.systemPrompt }, { role: "user", content: texto }], model: config.model, temperature: 0.4 })
        });
        const data = await response.json();
        bDiv.innerHTML = formatarResposta(data.choices[0].message.content);
    } catch (e) { bDiv.innerText = "Erro ao processar."; }
    history.scrollTop = history.scrollHeight;
}

// ================= MONITOR =================
function monitorar() {
    const h2 = document.querySelector('h2');
    const ok = h2 && h2.innerText.includes("Listagem de pedidos de Hubs");
    const b = document.getElementById('jarvis-floating-btn');
    if (b) {
        b.style.display = ok ? 'flex' : 'none';
        if (!ok) {
            document.querySelector('.jarvis-launcher').style.display = 'none';
            document.querySelectorAll('.jarvis-ui-overlay').forEach(el => el.classList.remove('open'));
        }
    }
}

setTimeout(() => { criarInterfaceUnificada(); setInterval(monitorar, 2000); }, 1000);