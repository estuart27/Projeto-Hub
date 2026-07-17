console.log("✅ Jarvis Engine: Premium + Controles + Lojas Dinâmicas + Filtros Topo");

// Lista padrão inicial
const defaultRestaurantes = [
    "Montana Churrascaria", "Montana Grill", "Montana Burger",
    "Popeyes", "Spoleto", "Mok The Poke",
    "Matsuri To Go", "Mundo Verde", "Hermanito", "Tropical Essence",
    "It's Grill", "Spedini", "The Best Açaí", "Saladas do Spoleto"
];

async function getConfigs() {
    return new Promise((resolve) => {
        chrome.storage.local.get(['jarvisApiKey', 'jarvisPrompt', 'jarvisDarkMode', 'jarvisTargetRestaurants'], (res) => {
            resolve({
                apiKey: res.jarvisApiKey || "",
                systemPrompt: res.jarvisPrompt || "Você é um assistente operacional.",
                model: "openai/gpt-oss-120b",
                isDark: res.jarvisDarkMode || false,
                restaurantes: res.jarvisTargetRestaurants || defaultRestaurantes
            });
        });
    });
}

// ================= ESTILOS =================
const styleJarvis = document.createElement('style');
styleJarvis.textContent = `
    html.jarvis-dark-theme { filter: invert(0.92) hue-rotate(180deg) !important; background: #fff; }
    html.jarvis-dark-theme img, html.jarvis-dark-theme svg, html.jarvis-dark-theme .jarvis-ui-overlay, html.jarvis-dark-theme .jarvis-launcher, html.jarvis-dark-theme #jarvis-floating-btn { filter: invert(1) hue-rotate(180deg) !important; }
    .jarvis-ui-overlay { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(0, 0, 0, 0.5); backdrop-filter: blur(4px); z-index: 2147483647; display: none; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.2s ease; }
    .jarvis-ui-overlay.open { display: flex !important; opacity: 1; }
    .jarvis-window { width: 600px; height: 750px; max-height: 90vh; background: #fff; border-radius: 20px; box-shadow: 0 20px 50px rgba(0,0,0,0.3); display: flex; flex-direction: column; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; transform: scale(0.95); transition: transform 0.2s ease; }
    .jarvis-ui-overlay.open .jarvis-window { transform: scale(1); }
    .jarvis-header-premium { padding: 18px 24px; background: #fff; border-bottom: 1px solid #f0f0f0; display: flex; justify-content: space-between; align-items: center; }
    .jarvis-profile { display: flex; align-items: center; gap: 12px; }
    .jarvis-avatar { width: 40px; height: 40px; background: linear-gradient(135deg, #FF9966, #FF5E62); color: white; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 18px; }
    .jarvis-info h3 { margin: 0; font-size: 16px; color: #333; font-weight: 700; }
    .jarvis-info span { font-size: 12px; color: #4CAF50; }
    .jarvis-close-x { cursor: pointer; color: #999; font-size: 20px; transition: 0.2s;}
    .jarvis-close-x:hover { color: #EA1D2C; }
    .jarvis-content { flex: 1; padding: 20px; overflow-y: auto; background: #fff; display: flex; flex-direction: column; gap: 15px; }
    .msg { padding: 12px 16px; border-radius: 16px; max-width: 85%; font-size: 14px; line-height: 1.6; white-space: pre-wrap; word-break: break-word; }
    .msg.bot { background: #F3F4F6; color: #1F2937; align-self: flex-start; border-bottom-left-radius: 4px; }
    .msg.user { background: #FFF0E3; color: #5A3A29; align-self: flex-end; border-bottom-right-radius: 4px; }
    .msg a { color: #EA1D2C; font-weight: bold; text-decoration: underline; cursor: pointer; }
    .jarvis-footer-ui { padding: 15px 20px; border-top: 1px solid #f0f0f0; background: #fff; display: flex; gap: 10px; align-items: flex-end; }
    .jarvis-input-style { flex: 1; border: 1px solid #eee; outline: none; padding: 12px; border-radius: 10px; background: #f9f9f9; font-size: 14px; font-family: inherit; }
    .jarvis-chat-textarea { resize: none; height: 20px; overflow: hidden; line-height: 20px; }
    .jarvis-launcher { position: fixed; bottom: 100px; left: 30px; display: none; flex-direction: column; gap: 15px; z-index: 2147483646; }
    .launcher-item { width: 56px; height: 56px; border-radius: 18px; background: #fff; box-shadow: 0 10px 25px rgba(234, 29, 44, 0.25); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
    .launcher-item:hover { transform: scale(1.1) translateY(-5px); box-shadow: 0 15px 35px rgba(234, 29, 44, 0.35); }
    .launcher-item svg { width: 30px; height: 30px; fill: #EA1D2C; }
    #jarvis-floating-btn { position: fixed; bottom: 30px; left: 30px; width: 64px; height: 64px; border-radius: 50%; border: none; cursor: pointer; z-index: 2147483646; display: none; align-items: center; justify-content: center; background: linear-gradient(135deg, #FF4B55 0%, #EA1D2C 100%); box-shadow: 0 12px 30px rgba(234, 29, 44, 0.4); transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
    #jarvis-floating-btn:hover { transform: scale(1.08) translateY(-3px); box-shadow: 0 15px 35px rgba(234, 29, 44, 0.5); }
    .jarvis-toggle-row { display: flex; justify-content: space-between; align-items: center; padding: 15px; border-bottom: 1px solid #eee; background: #fafafa; border-radius: 8px; margin-bottom: 10px; }
    .jarvis-switch { position: relative; display: inline-block; width: 44px; height: 24px; }
    .jarvis-switch input { opacity: 0; width: 0; height: 0; }
    .jarvis-slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #ccc; transition: .4s; border-radius: 24px; }
    .jarvis-slider:before { position: absolute; content: ""; height: 18px; width: 18px; left: 3px; bottom: 3px; background-color: white; transition: .4s; border-radius: 50%; }
    input:checked + .jarvis-slider { background-color: #2e7d32; }
    input:checked + .jarvis-slider:before { transform: translateX(20px); }
    .jarvis-list-item { display: flex; justify-content: space-between; align-items: center; padding: 10px; background: #f9f9f9; border: 1px solid #eee; border-radius: 8px; font-size: 13px; color: #333; }
    .jarvis-btn-remover { background: #ffebee; color: #d32f2f; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer; font-weight: bold; transition: 0.2s; }
    .jarvis-btn-remover:hover { background: #ffcdd2; }
    .jarvis-btn-filtro { padding: 12px; border: 1px solid #ddd; border-radius: 8px; background: #fff; cursor: pointer; font-weight: bold; text-align: left; transition: 0.2s; }
    .jarvis-btn-filtro:hover { background: #f0f0f0; }
`;
document.head.appendChild(styleJarvis);

function formatarResposta(texto) {
    let formatado = texto.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>');
    formatado = formatado.replace(/(\b\w+\.pdf\b)/gi, '<strong>$1</strong>');
    formatado = formatado.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    return formatado;
}

// ================= UI BUILDER E CONTROLES =================
async function criarInterfaceUnificada() {
    const config = await getConfigs();
    let listaRestaurantes = config.restaurantes;
    
    chrome.storage.local.get(['jarvisTargetRestaurants'], (res) => {
        if (!res.jarvisTargetRestaurants) chrome.storage.local.set({ jarvisTargetRestaurants: defaultRestaurantes });
    });

    if (config.isDark) document.documentElement.classList.add('jarvis-dark-theme');

    const btnFloat = document.createElement('button');
    btnFloat.id = 'jarvis-floating-btn';
    btnFloat.innerHTML = `<svg viewBox="0 0 24 24" fill="white" style="width:34px;"><path d="M20 9V7c0-1.1-.9-2-2-2h-3c0-1.66-1.34-3-3-3S9 3.34 9 5H6c-1.1 0-2 .9-2 2v2c-1.66 0-3 1.34-3 3s1.34 3 3 3v4c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-4c1.66 0 3-1.34 3-3s-1.34-3-3-3zm-12.5 2.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5-.67 1.5-1.5 1.5-1.5-.67-1.5-1.5zm9 3.5h-9v-2h9v2zm-1.5-2c-.83 0-1.5-.67-1.5-1.5S14.17 10 15 10s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"></path></svg>`;
    document.body.appendChild(btnFloat);

    const launcher = document.createElement('div');
    launcher.className = 'jarvis-launcher';
    launcher.innerHTML = `
        <div class="launcher-item" id="toggle-power-btn" title="Ligar/Desligar Jarvis">
            <svg id="power-icon" viewBox="0 0 24 24" fill="#2e7d32"><path d="M13 3h-2v10h2V3zm4.83 2.17l-1.42 1.42C17.99 7.86 19 9.81 19 12c0 3.87-3.13 7-7 7s-7-3.13-7-7c0-2.19 1.01-4.14 2.58-5.42L6.17 5.17C4.23 6.82 3 9.26 3 12c0 4.97 4.03 9 9 9s9-4.03 9-9c0-2.74-1.23-5.18-3.17-6.83z"></path></svg>
        </div>
        <div class="launcher-item" id="open-mc-dashboard-btn" title="Painel McDonald's Tracker">
            <svg viewBox="0 0 24 24"><path d="M3 3v18h18V3H3zm16 16H5V5h14v14zm-4-10h-2v6h2V9zm-4 2H9v4h2v-4zm-4-4H5v8h2V7z"></path></svg>
        </div>
        <div class="launcher-item" id="open-toggles-btn" title="Funções do Robô">
            <svg viewBox="0 0 24 24"><path d="M17 7H7a5 5 0 00-5 5 5 5 0 005 5h10a5 5 0 005-5 5 5 0 00-5-5zm0 8a3 3 0 110-6 3 3 0 010 6z"></path></svg>
        </div>
        <div class="launcher-item" id="open-devolucao-btn" title="Código de Devolução Secreto">
            <svg viewBox="0 0 24 24"><path d="M19 8l-4 4h3c0 3.31-2.69 6-6 6-1.01 0-1.97-.25-2.8-.7l-1.46 1.46C8.97 19.54 10.43 20 12 20c4.42 0 8-3.58 8-8h3l-4-4zM6 12c0-3.31 2.69-6 6-6 1.01 0 1.97.25 2.8.7l1.46-1.46C15.03 4.46 13.57 4 12 4c-4.42 0-8 3.58-8 8H1l4 4 4-4H6z"></path></svg>
        </div>
        <div class="launcher-item" id="open-lojas-btn" title="Lojas Monitoradas">
            <svg viewBox="0 0 24 24"><path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"></path></svg>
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

    // MODAL DE FILTROS (Mantido aqui, mas o botão para abri-lo ficará no topo)

    // MODAL DE DEVOLUÇÃO SECRETA
    const devolucaoOverlay = document.createElement('div');
    devolucaoOverlay.id = 'ov-devolucao';
    devolucaoOverlay.className = 'jarvis-ui-overlay';
    devolucaoOverlay.innerHTML = `
        <div class="jarvis-window" style="height: 350px;">
            <div class="jarvis-header-premium">
                <div class="jarvis-profile">
                    <div class="jarvis-avatar" style="background:linear-gradient(135deg, #9C27B0, #673AB7)">🔄</div>
                    <div class="jarvis-info"><h3>Código de Devolução</h3><span>Busca Secreta na Rede</span></div>
                </div>
                <div class="jarvis-close-x" id="close-devolucao">✕</div>
            </div>
            <div class="jarvis-content" style="align-items: center; text-align: center; margin-top: 20px;">
                <input type="text" id="input-busca-devolucao" class="jarvis-input-style" placeholder="Nº do pedido (ex: 4419)" style="width: 80%; text-align: center; font-size: 18px; letter-spacing: 2px;">
                <button id="btn-buscar-devolucao" style="margin-top: 15px; width: 85%; background: #673AB7; color:white; border:none; padding:12px; border-radius:10px; cursor:pointer; font-weight:bold; box-shadow: 0 4px 10px rgba(103, 58, 183, 0.3);">Buscar Código</button>
                <div id="resultado-devolucao" style="margin-top: 20px; font-size: 20px; font-weight: 900; color: #d32f2f;"></div>
            </div>
        </div>
    `;
    document.body.appendChild(devolucaoOverlay);

    // Eventos do Modal de Devolução
    document.getElementById('open-devolucao-btn').onclick = () => { devolucaoOverlay.classList.add('open'); launcher.style.display = 'none'; setTimeout(() => document.getElementById('input-busca-devolucao').focus(), 300); };
    document.getElementById('close-devolucao').onclick = () => { devolucaoOverlay.classList.remove('open'); document.getElementById('resultado-devolucao').innerHTML = ''; document.getElementById('input-busca-devolucao').value = ''; };

    // Função que busca o código salvo no banco de dados
    function buscarCodigoDevolucao() {
        const pedidoNum = document.getElementById('input-busca-devolucao').value.trim();
        const resultDiv = document.getElementById('resultado-devolucao');
        if (!pedidoNum) return;

        chrome.storage.local.get(['jarvis_codigos_devolucao'], (res) => {
            const codigos = res.jarvis_codigos_devolucao || {};
            if (codigos[pedidoNum]) {
                resultDiv.innerHTML = `Código Handshake: <br><span style="font-size: 42px; color: #2e7d32; display:block; margin-top:10px;">${codigos[pedidoNum]}</span>`;
            } else {
                resultDiv.innerHTML = `<span style="font-size: 14px; color: #666;">Código não encontrado para o pedido ${pedidoNum}.<br>Aguarde o pedido aparecer na tela de devoluções para o Jarvis capturar.</span>`;
            }
        });
    }

    document.getElementById('btn-buscar-devolucao').onclick = buscarCodigoDevolucao;
    document.getElementById('input-busca-devolucao').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') buscarCodigoDevolucao();
    });
    
    const filtroModal = document.createElement('div');
    filtroModal.id = 'ov-filtros';
    filtroModal.className = 'jarvis-ui-overlay';
    filtroModal.innerHTML = `
        <div class="jarvis-window" style="height: auto; max-height: 450px;">
            <div class="jarvis-header-premium">
                <div class="jarvis-profile">
                    <div class="jarvis-avatar" style="background:#ff9800;">🔍</div>
                    <div class="jarvis-info"><h3>Filtros de Pedidos</h3><span>Limpar a tela</span></div>
                </div>
                <div class="jarvis-close-x" id="close-filtros">✕</div>
            </div>
            <div class="jarvis-content" style="gap: 10px;">
                <button class="jarvis-btn-filtro" data-filter="todos" style="background:#333; color:white;">Mostrar Todos</button>
                <button class="jarvis-btn-filtro" data-filter="pronto">✅ Pronto para entrega</button>
                <button class="jarvis-btn-filtro" data-filter="hub">🏢 Pedido no Hub</button>
                <button class="jarvis-btn-filtro" data-filter="falta-coletar">⏳ Falta Coletar (Não Prontos)</button>
                <button class="jarvis-btn-filtro" data-filter="proxima">🏍️ Coleta Próxima</button>
                <button class="jarvis-btn-filtro" data-filter="nao-atribuido">❌ Não Atribuído</button>
            </div>
        </div>
    `;
    document.body.appendChild(filtroModal);

    // MODAL DE TOGGLES
    const togglesOverlay = document.createElement('div');
    togglesOverlay.id = 'ov-toggles';
    togglesOverlay.className = 'jarvis-ui-overlay';
    togglesOverlay.innerHTML = `
        <div class="jarvis-window" style="height: auto; max-height: 400px;">
            <div class="jarvis-header-premium">
                <div class="jarvis-profile">
                    <div class="jarvis-avatar" style="background:linear-gradient(135deg, #4CAF50, #2E7D32)">🎛️</div>
                    <div class="jarvis-info"><h3>Funções do Jarvis</h3><span>Ligar ou Desligar</span></div>
                </div>
                <div class="jarvis-close-x" id="close-toggles">✕</div>
            </div>
            <div class="jarvis-content">
                <div class="jarvis-toggle-row">
                    <div>
                        <strong style="font-size:14px; color:#333; display:block;">Raspagem de Dados</strong>
                        <span style="font-size:12px; color:#777;">Busca os pedidos prontos nos restaurantes parceiros.</span>
                    </div>
                    <label class="jarvis-switch"><input type="checkbox" id="toggle-raspagem"><span class="jarvis-slider"></span></label>
                </div>
                <div class="jarvis-toggle-row">
                    <div>
                        <strong style="font-size:14px; color:#333; display:block;">Alertas Especiais</strong>
                        <span style="font-size:12px; color:#777;">Som e botão de copiar mensagem do Whats.</span>
                    </div>
                    <label class="jarvis-switch"><input type="checkbox" id="toggle-especiais"><span class="jarvis-slider"></span></label>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(togglesOverlay);

    // MODAL DE LOJAS
    const lojasOverlay = document.createElement('div');
    lojasOverlay.id = 'ov-lojas';
    lojasOverlay.className = 'jarvis-ui-overlay';
    lojasOverlay.innerHTML = `
        <div class="jarvis-window" style="height: 550px;">
            <div class="jarvis-header-premium">
                <div class="jarvis-profile">
                    <div class="jarvis-avatar" style="background:linear-gradient(135deg, #1565C0, #0D47A1)">🏬</div>
                    <div class="jarvis-info"><h3>Lojas Monitoradas</h3><span>Restaurantes da Raspagem</span></div>
                </div>
                <div class="jarvis-close-x" id="close-lojas">✕</div>
            </div>
            <div class="jarvis-content">
                <div style="display: flex; gap: 10px; margin-bottom: 15px;">
                    <input type="text" id="nova-loja-input" class="jarvis-input-style" placeholder="Nome exato do restaurante...">
                    <button id="add-loja-btn" style="background: #1565C0; color:white; border:none; padding:12px 18px; border-radius:10px; cursor:pointer; font-weight:bold;">Adicionar</button>
                </div>
                <ul id="lista-lojas" style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; overflow-y: auto;"></ul>
            </div>
        </div>
    `;
    document.body.appendChild(lojasOverlay);

    // MODAIS DE CHAT E CFG
    const chatOverlay = document.createElement('div');
    chatOverlay.id = 'ov-chat';
    chatOverlay.className = 'jarvis-ui-overlay';
    chatOverlay.innerHTML = `
        <div class="jarvis-window">
            <div class="jarvis-header-premium">
                <div class="jarvis-profile">
                    <div class="jarvis-avatar">J</div>
                    <div class="jarvis-info"><h3>Jarvis Chat IA</h3><span>Online Agora</span></div>
                </div>
                <div class="jarvis-close-x" id="close-chat">✕</div>
            </div>
            <div class="jarvis-content" id="chat-history"><div class="msg bot">Olá! Como posso ajudar na sua operação hoje?</div></div>
            <div class="jarvis-footer-ui">
                <textarea id="chat-input" class="jarvis-input-style jarvis-chat-textarea" placeholder="Digite sua dúvida..." rows="1" spellcheck="false"></textarea>
                <button id="chat-send" style="background: linear-gradient(135deg, #FF4B55, #EA1D2C); color:white; border:none; padding:12px 18px; border-radius:10px; cursor:pointer; font-weight:bold; height: 46px; box-shadow: 0 4px 10px rgba(234, 29, 44, 0.3);">Enviar</button>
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
                    <div class="jarvis-info"><h3>Configurações</h3><span>Ajuste de Inteligência</span></div>
                </div>
                <div class="jarvis-close-x" id="close-cfg">✕</div>
            </div>
            <div class="jarvis-content">
                <p style="font-size:13px; color:#666; margin-bottom:5px;"><strong>Chave de API (Groq):</strong></p>
                <input type="password" id="cfg-key" class="jarvis-input-style" style="width:94%" autocomplete="new-password" spellcheck="false">
                <p style="font-size:13px; color:#666; margin:15px 0 5px 0;"><strong>Prompt do Sistema:</strong></p>
                <textarea id="cfg-prompt" class="jarvis-input-style" style="width:94%; height:350px; resize:none; font-size:12px;"></textarea>
            </div>
            <div class="jarvis-footer-ui">
                <button id="cfg-salvar" style="width:100%; background:#2e7d32; color:white; border:none; padding:12px; border-radius:10px; cursor:pointer; font-weight:bold; box-shadow: 0 4px 10px rgba(46, 125, 50, 0.3);">Salvar Alterações</button>
            </div>
        </div>
    `;
    document.body.appendChild(cfgOverlay);

    // --- EVENTOS GERAIS ---
    btnFloat.onclick = () => launcher.style.display = (launcher.style.display === 'flex') ? 'none' : 'flex';

    document.getElementById('open-mc-dashboard-btn').onclick = () => {
        window.open(chrome.runtime.getURL("dashboard.html"), "_blank");
    };

    document.getElementById('toggle-theme-btn').onclick = () => {
        const isDarkNow = document.documentElement.classList.toggle('jarvis-dark-theme');
        chrome.storage.local.set({ jarvisDarkMode: isDarkNow });
        document.getElementById('icon-theme').innerHTML = isDarkNow 
            ? '<path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" stroke="#EA1D2C" stroke-width="2" fill="none"></path>' 
            : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
    };

    // === LÓGICA DA CHAVE MESTRA (ON/OFF GLOBAL) ===
    let jarvisAtivo = true;
    chrome.storage.local.get(['jarvisMasterSwitch'], (res) => {
        if (res.jarvisMasterSwitch !== undefined) {
            jarvisAtivo = res.jarvisMasterSwitch;
            atualizarBotaoPower();
        }
    });

    function atualizarBotaoPower() {
        const icon = document.getElementById('power-icon');
        if (jarvisAtivo) {
            icon.setAttribute('fill', '#2e7d32'); // Verde
            document.documentElement.style.borderTop = "none";
        } else {
            icon.setAttribute('fill', '#d32f2f'); // Vermelho
            document.documentElement.style.borderTop = "5px solid #d32f2f"; 
        }
    }

    document.getElementById('toggle-power-btn').onclick = () => {
        jarvisAtivo = !jarvisAtivo;
        chrome.storage.local.set({ jarvisMasterSwitch: jarvisAtivo });
        atualizarBotaoPower();
        alert(jarvisAtivo ? "✅ Sistema Jarvis LIGADO." : "⏸️ Sistema Jarvis DESLIGADO. A tela voltará ao original.");
    };

    // === LÓGICA DOS FILTROS DA TELA ===
    let filtroAtual = "todos";
    
    // O evento para ABRIR o modal de filtro agora está no content.js (no botão novo do topo)
    // Mas o botão de fechar e a ação dos botões fica aqui
    document.getElementById('close-filtros').onclick = () => filtroModal.classList.remove('open');

    document.querySelectorAll('.jarvis-btn-filtro').forEach(btn => {
        btn.onclick = (e) => {
            filtroAtual = e.target.getAttribute('data-filter');
            filtroModal.classList.remove('open');
            aplicarFiltrosNaTela();
        };
    });

    function aplicarFiltrosNaTela() {
        if (!jarvisAtivo) {
            document.querySelectorAll('li[data-testid="orders-list-test-id"]').forEach(card => card.style.display = "");
            return;
        }
        const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
        cards.forEach(card => {
            const texto = card.innerText.toLowerCase();
            let deveMostrar = true;
            if (filtroAtual === "pronto" && !texto.includes("pronto para entrega")) deveMostrar = false;
            if (filtroAtual === "hub" && !texto.includes("pedido no hub")) deveMostrar = false;
            if (filtroAtual === "falta-coletar" && texto.includes("pronto para entrega")) deveMostrar = false;
            if (filtroAtual === "proxima" && !texto.includes("coleta próxima")) deveMostrar = false;
            if (filtroAtual === "nao-atribuido" && !texto.includes("não atribuído")) deveMostrar = false;
            card.style.display = deveMostrar ? "" : "none";
        });
    }
    setInterval(aplicarFiltrosNaTela, 1000);

    // FUNÇÕES DO MODAL DE LOJAS
    function renderizarLojas() {
        const ul = document.getElementById('lista-lojas');
        ul.innerHTML = '';
        listaRestaurantes.forEach((loja, index) => {
            const li = document.createElement('li');
            li.className = 'jarvis-list-item';
            li.innerHTML = `<span>${loja}</span> <button class="jarvis-btn-remover" data-index="${index}">Remover</button>`;
            ul.appendChild(li);
        });

        document.querySelectorAll('.jarvis-btn-remover').forEach(btn => {
            btn.onclick = (e) => {
                const i = e.target.getAttribute('data-index');
                listaRestaurantes.splice(i, 1);
                chrome.storage.local.set({ jarvisTargetRestaurants: listaRestaurantes });
                renderizarLojas();
            };
        });
    }

    document.getElementById('add-loja-btn').onclick = () => {
        const input = document.getElementById('nova-loja-input');
        const novaLoja = input.value.trim();
        if (novaLoja && !listaRestaurantes.includes(novaLoja)) {
            listaRestaurantes.push(novaLoja);
            chrome.storage.local.set({ jarvisTargetRestaurants: listaRestaurantes });
            input.value = '';
            renderizarLojas();
        }
    };

    document.getElementById('open-lojas-btn').onclick = () => {
        chrome.storage.local.get(['jarvisTargetRestaurants'], (res) => {
            if (res.jarvisTargetRestaurants) listaRestaurantes = res.jarvisTargetRestaurants;
            renderizarLojas();
            lojasOverlay.classList.add('open');
            launcher.style.display = 'none';
        });
    };
    document.getElementById('close-lojas').onclick = () => lojasOverlay.classList.remove('open');

    // EVENTOS DOS TOGGLES LIGA/DESLIGA
    document.getElementById('open-toggles-btn').onclick = () => {
        chrome.storage.local.get(['jarvisScrapeStatus', 'jarvisSpecialAlerts'], (res) => {
            document.getElementById('toggle-raspagem').checked = res.jarvisScrapeStatus !== false;
            document.getElementById('toggle-especiais').checked = res.jarvisSpecialAlerts !== false;
            togglesOverlay.classList.add('open');
            launcher.style.display = 'none';
        });
    };
    document.getElementById('close-toggles').onclick = () => togglesOverlay.classList.remove('open');
    document.getElementById('toggle-raspagem').onchange = (e) => chrome.storage.local.set({ jarvisScrapeStatus: e.target.checked });
    document.getElementById('toggle-especiais').onchange = (e) => chrome.storage.local.set({ jarvisSpecialAlerts: e.target.checked });

    // EVENTOS CHAT / CFG
    document.getElementById('open-chat-btn').onclick = () => { chatOverlay.classList.add('open'); launcher.style.display = 'none'; setTimeout(() => document.getElementById('chat-input').focus(), 300); };
    document.getElementById('close-chat').onclick = () => chatOverlay.classList.remove('open');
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
        const k = document.getElementById('cfg-key').value;
        const p = document.getElementById('cfg-prompt').value;
        chrome.storage.local.set({ jarvisApiKey: k, jarvisPrompt: p }, () => {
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