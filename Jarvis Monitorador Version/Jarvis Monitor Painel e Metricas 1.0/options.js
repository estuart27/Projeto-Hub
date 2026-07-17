console.log("✅ Jarvis Monitor 1.0 - Produção (Master Switch + Filtro Jarvis Nativo)");

// ================= ESTADO GLOBAL LIGADO/DESLIGADO =================
let isSpecialAlertsActive = true; 
let isJarvisMasterActive = true; 
let alertaTrm5Ativo = false; 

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
            if (!isJarvisMasterActive) {
                limparInterface(); 
            }
        }
    }
});

// === FUNÇÃO DE LIMPEZA ABSOLUTA ===
function limparInterface() {
    document.querySelectorAll('.jarvis-trm5-badge, .tag-pronto-jarvis, .tag-valor-jarvis').forEach(el => el.remove());
    
    document.querySelectorAll('.jarvis-card-dup, .jarvis-card-sim').forEach(el => {
        el.classList.remove('jarvis-card-dup', 'jarvis-card-sim');
    });

    document.querySelectorAll('li[data-testid="orders-list-test-id"]').forEach(card => {
        card.style.display = '';
        card.style.borderLeft = '';
    });

    const c1 = document.getElementById('jarvis-counter-badge'); if (c1) c1.style.display = 'none';
    const c2 = document.getElementById('jarvis-coletar-badge'); if (c2) c2.style.display = 'none';
    const btnFiltro = document.getElementById('jarvis-filtro-top-btn'); if (btnFiltro) btnFiltro.style.display = 'none';
}

// ================= CONFIGURAÇÕES =================
const CONFIG = {
  telefones: { pastelMel: "5543996341638", padrao: "557798503042" },
  restaurantesEspeciais: [
    "The Best Açai Aurora Shopping", "O Boticário", "Biscoitê", 
    "Pé de Bolacha", "Kopenhagen", "Gelato Borelli", "GOCOFFEE", 
    "Drogamais", "Fini", "Mundo Verde", "Havanna", "Milky Moo", 
    "Festa Feliz", "Mania de Churrasco",
  ],
  linkAvaliacao: "https://gestao.amnos.shop/"
};

// ================= ESTILOS VISUAIS (CSS) =================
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

// ================= MEMÓRIA & SONS =================
let idsNotificados = new Set();
const somEspecial = new Audio(chrome.runtime.getURL("som-naturela.mp3"));
const somAlerta = new Audio(chrome.runtime.getURL("som-alerta.mp3"));

// ================= UTILITÁRIOS =================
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

// ================= SISTEMA DE MODAIS =================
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

// ================= LEMBRETES =================
function verificarLembretes() {
    const agora = new Date();
    const diaSemana = agora.getDay(); 
    const diaMes = agora.getDate();
    const hora = agora.getHours();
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

// ================= CONTADORES VISUAIS & BOTÃO FILTRO =================
function atualizarContadorVisual(quantidade, qtdColetar) {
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
    contadorTotal.style.borderColor = quantidade > 10 ? '#d32f2f' : '#007f3f';
    contadorTotal.style.color = quantidade > 10 ? '#d32f2f' : '#007f3f';

    let contadorColetar = document.getElementById('jarvis-coletar-badge');
    if (!contadorColetar) {
        contadorColetar = document.createElement('span');
        contadorColetar.id = 'jarvis-coletar-badge';
        contadorColetar.style.cssText = `margin-left: 10px; font-size: 14px; font-weight: bold; color: #E65100; border: 1px solid #E65100; border-radius: 12px; padding: 2px 10px; vertical-align: middle; background-color: #FFF3E0; font-family: 'Segoe UI', sans-serif; transition: all 0.3s;`;
        h2.appendChild(contadorColetar);
    }
    
    if (quantidade > 0) {
        contadorColetar.style.display = 'inline-block';
        contadorColetar.innerText = `${qtdColetar} PARA SEREM COLETADOS`;
    } else {
        contadorColetar.style.display = 'none';
    }
}

function injetarBotaoFiltroNativo() {
    let btnFiltro = document.getElementById('jarvis-filtro-top-btn');
    
    if (!isJarvisMasterActive) {
        if (btnFiltro) btnFiltro.style.display = 'none';
        return;
    }

    if (!btnFiltro) {
        // Busca o botão "Filtros" nativo do iFood para plugar o nosso ao lado
        const botoes = Array.from(document.querySelectorAll('button, div[role="button"]'));
        const btnNativo = botoes.find(b => b.innerText.includes('Filtros') && b.id !== 'jarvis-filtro-top-btn');
        
        if (btnNativo && btnNativo.parentElement) {
            btnFiltro = document.createElement('button');
            btnFiltro.id = 'jarvis-filtro-top-btn';
            
            // Design visual clonando o do iFood (Borda, cor, hover e SVG)
            btnFiltro.innerHTML = `Filtros Status Pedidos <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-left: 8px;"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>`;

            // Medidas EXATAS do DevTools da sua imagem
            btnFiltro.style.cssText = `
                display: inline-flex; 
                align-items: center; 
                justify-content: center;
                margin-left: 12px; 
                font-size: 16px; 
                font-weight: 600; 
                color: #EA1D2C; 
                background-color: #FFFFFF; 
                border: 1px solid #EA1D2C; 
                border-radius: 4px; 
                padding: 11px 24px; /* Medida exata da imagem */
                height: 49px; /* Medida exata da imagem (48.98px arredondado) */
                white-space: nowrap; /* Impede que o nome fique em duas linhas */
                cursor: pointer; 
                font-family: inherit; 
                transition: background-color 0.2s ease;
            `;
            
            btnFiltro.onmouseover = () => btnFiltro.style.backgroundColor = 'rgba(234, 29, 44, 0.05)';
            btnFiltro.onmouseout = () => btnFiltro.style.backgroundColor = 'transparent';
            
            btnFiltro.onclick = () => {
                const modalFiltros = document.getElementById('ov-filtros');
                if (modalFiltros) modalFiltros.classList.add('open');
            };
            
            // Injeta o botão exatamante na mesma "caixa" (div flexível) do botão nativo
            btnNativo.parentElement.style.display = 'flex';
            btnNativo.parentElement.style.alignItems = 'center';
            btnNativo.parentElement.appendChild(btnFiltro);
        }
    } else {
        btnFiltro.style.display = 'inline-flex';
    }
}

// ================= INTEGRAÇÃO COM MENSAGENS E TAGS =================
window.addEventListener("message", (event) => {
    if (!isJarvisMasterActive) return; 

    if (event.data.type === "JARVIS_INJETAR_TAG_PRONTO") {
        marcarPedidoProntoNoPainel(event.data.codPedido);
    }
    if (event.data.type === "JARVIS_INJETAR_TAG_VALOR") {
        marcarPedidoGrandeNoPainel(event.data.codPedido, event.data.valor);
    }
    if (event.data.type === "JARVIS_REMOVER_TAG_PRONTO") {
        removerPedidoProntoNoPainel(event.data.codPedido);
    }
    if (event.data.type === "JARVIS_EXIBIR_AVISO") {
        criarModalSimples("modal-telegram-" + Date.now(), `
            <div style="text-align: center;">
                <img src="https://upload.wikimedia.org/wikipedia/commons/8/82/Telegram_logo.svg" style="width: 50px; margin-bottom: 15px;">
                <p style="font-size: 18px; color: #333; font-weight: bold;">${event.data.texto}</p>
            </div>
        `, 'telegram');
        somAlerta.play().catch(()=>{});
    }
});

function acharElementoNome(card) {
    const spans = card.querySelectorAll('span, div');
    for (let el of spans) {
        if (el.innerText.length > 10 && !el.innerText.includes("Pronto") && !el.innerText.includes("Hub") && !el.innerText.includes("atraso") && !el.innerText.includes("TRM5")) {
            return el;
        }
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
                    const s = document.createElement('style');
                    s.id = 'jarvis-anim';
                    s.textContent = "@keyframes blinker { 50% { opacity: 0; } }";
                    document.head.appendChild(s);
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
                const tag = document.createElement('span');
                tag.className = 'tag-valor-jarvis';
                tag.innerText = ` [💰 PEDIDO GRANDE R$ ${valor.toFixed(2)}]`;
                tag.style.cssText = "color: #E65100 !important; font-weight: bold !important; font-size: 12px !important; background: #FFF3E0; padding: 2px 5px; border-radius: 4px; margin-left: 5px;";
                elNome.appendChild(tag);
            }
        }
    });
}

function removerPedidoProntoNoPainel(codPedido) {
    const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
    cards.forEach(card => {
        if (card.innerText.includes(codPedido)) {
            const tag = card.querySelector('.tag-pronto-jarvis');
            if (tag) {
                tag.remove();
                card.style.borderLeft = ""; 
            }
        }
    });
}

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
                badge = document.createElement('div');
                badge.className = 'jarvis-trm5-badge';
                const elNome = acharElementoNome(card);
                if (elNome) {
                    elNome.appendChild(badge);
                } else {
                    card.appendChild(badge);
                }
            }
            
            if (remainingSeconds > 0) {
                const min = Math.floor(remainingSeconds / 60);
                const sec = remainingSeconds % 60;
                badge.innerHTML = `⏱️ TRM5: ${min}:${sec.toString().padStart(2, '0')}`;
                badge.style.cssText = "display: inline-block; background: #FFF3E0; color: #E65100; font-weight: bold; font-size: 13px; padding: 2px 6px; border-radius: 6px; margin-left: 8px; border: 1px solid #E65100;";
            } else {
                qtdPedidosEstourados++; 
                const overSeconds = elapsedSeconds - 300;
                const oMin = Math.floor(overSeconds / 60);
                const oSec = overSeconds % 60;
                
                badge.innerHTML = `⚠️ TRM5 ESTOURADO (+${oMin}:${oSec.toString().padStart(2, '0')})`;
                badge.style.cssText = "display: inline-block; background: #d32f2f; color: white; font-weight: bold; font-size: 13px; padding: 2px 6px; border-radius: 6px; margin-left: 8px; animation: blinker 1s linear infinite;";
            }
        } else {
            localStorage.removeItem('jarvis_trm5_' + id);
            const badge = card.querySelector('.jarvis-trm5-badge');
            if (badge) badge.remove();
        }
    });

    if (qtdPedidosEstourados > 5) {
        if (!alertaTrm5Ativo) {
            alertaTrm5Ativo = true; 
            somAlerta.play().catch(()=>{});
            criarModalSimples("modal-gargalo-descida", `
                <div style="text-align: center;">
                    <h3 style="color:#d32f2f; margin-top:0;">GARGALO DE DESCIDA!</h3>
                    <p style="font-size:15px; font-weight:bold;">Temos <strong>${qtdPedidosEstourados} pedidos</strong> com o TRM5 estourado no momento.</p>
                    <p style="margin-top:10px;">Por favor, acione os mensageiros via rádio ou WhatsApp para agilizarem a descida desses pedidos para o Hub imediatamente!</p>
                </div>
            `, 'erro');
        }
    } else {
        alertaTrm5Ativo = false;
    }
}

setInterval(atualizarCronometros, 1000);

// ================= SCANNER PRINCIPAL (A CADA 3 SEGUNDOS) =================
function escanearTela() {
    if (!paginaCorreta() || !isJarvisMasterActive) return;

    verificarLembretes(); 
    injetarBotaoFiltroNativo(); // Chama a função que insere nosso botão de Filtros no painel

    document.querySelectorAll('.jarvis-card-dup, .jarvis-card-sim').forEach(el => {
        el.classList.remove('jarvis-card-dup', 'jarvis-card-sim');
    });

    const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
    let pedidos = [];
    let pedidosFaltandoColeta = 0; 

    cards.forEach(el => {
        const texto = el.innerText;
        if (!texto) return;
        const id = extrairNumeroPedido(texto);
        if (!id) return;
        
        if (!texto.includes("Pronto para entrega")) {
            pedidosFaltandoColeta++;
        }
        
        pedidos.push({
            id: id, texto: texto, element: el, restaurante: extrairRestaurante(texto, id)
        });
    });

    atualizarContadorVisual(pedidos.length, pedidosFaltandoColeta);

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

    for (let i = 0; i < pedidos.length; i++) {
        for (let j = i + 1; j < pedidos.length; j++) {
            const p1 = pedidos[i];
            const p2 = pedidos[j];
            if (p1.id === p2.id) {
                p1.element.classList.add('jarvis-card-dup');
                p2.element.classList.add('jarvis-card-dup');
                if (!idsNotificados.has("duplicado_" + p1.id)) {
                    somAlerta.play().catch(() => {});
                    criarModalSimples("modal-dup-" + p1.id, `<strong>PEDIDO DUPLICADO #${p1.id}</strong><br>Este número aparece 2x na tela.<br><div class="jarvis-card-info">${p1.restaurante}</div><div class="jarvis-card-info">${p2.restaurante}</div>`, 'erro');
                    idsNotificados.add("duplicado_" + p1.id);
                }
            } else if (numerosParecidos(p1.id, p2.id)) {
                p1.element.classList.add('jarvis-card-sim');
                p2.element.classList.add('jarvis-card-sim');
                const chave = [p1.id, p2.id].sort().join("-");
                if (!idsNotificados.has("parecido_" + chave)) {
                    somAlerta.play().catch(() => {});
                    criarModalSimples("modal-sim-" + chave, `<strong>RISCO DE TROCA</strong><br>Números muito parecidos:<br><div class="jarvis-card-info">#${p1.id} - ${p1.restaurante}</div><div class="jarvis-card-info">#${p2.id} - ${p2.restaurante}</div>`, 'erro');
                    idsNotificados.add("parecido_" + chave);
                }
            }
        }
    }
    if (idsNotificados.size > 500) idsNotificados.clear();
}

setInterval(escanearTela, 3000);