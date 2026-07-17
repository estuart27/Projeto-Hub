console.log("🕵️ Jarvis Spy - Monitorando a aba do iFood silenciosamente...");

const script = document.createElement('script');
script.src = chrome.runtime.getURL('injected.js');
script.onload = function() { this.remove(); };
(document.head || document.documentElement).appendChild(script);

let motoristasMapeados = {};

window.addEventListener("message", (event) => {
    if (event.source !== window || !event.data || event.data.type !== "JARVIS_REDE_INTERCEPTADA") return;
    const lista = event.data.payload;
    if (!Array.isArray(lista)) return;

    lista.forEach(pedido => {
        if (pedido.delivery?.code && pedido.driver?.name) {
            motoristasMapeados[pedido.delivery.code] = pedido.driver.name;
        }
    });
});

function espionarTela() {
    const h2 = document.querySelector('h2');
    if (!h2 || !h2.innerText.includes("Listagem de pedidos de Hubs")) return;

    const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
    let dadosExtraidos = [];

    cards.forEach(card => {
        const texto = card.innerText;
        if (!texto) return;
        
        const match = texto.match(/\b\d{4,6}\b/);
        if (!match) return;
        const id = match[0];

        let nomeRestaurante = "Desconhecido";
        const linhas = texto.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        const indexId = linhas.findIndex(l => l.includes(id));
        if (indexId !== -1 && linhas[indexId + 1]) {
            if (!["Pronto", "Pedido", "Chegou", "Atraso", "TRM5", "ROTA"].some(p => linhas[indexId + 1].includes(p))) {
                nomeRestaurante = linhas[indexId + 1];
            }
        }

        const isPronto = texto.includes("Pronto para entrega");
        const isNoHub = texto.includes("Pedido no Hub") || texto.includes("Concluído");

        // NOVO: Marca a hora exata na memória da aba do iFood que nunca dorme!
        let startTime = null;
        if (isPronto && !isNoHub) {
            startTime = localStorage.getItem('jarvis_trm_' + id);
            if (!startTime) {
                startTime = Date.now();
                localStorage.setItem('jarvis_trm_' + id, startTime);
            }
        } else {
            localStorage.removeItem('jarvis_trm_' + id);
        }

        dadosExtraidos.push({
            id: id,
            restaurante: nomeRestaurante,
            textoRaw: texto,
            isPronto: isPronto,
            isNoHub: isNoHub,
            motorista: motoristasMapeados[id] || null,
            startTime: startTime // Envia a hora cravada para o painel
        });
    });

    chrome.runtime.sendMessage({ type: "JARVIS_DADOS_ATUALIZADOS", payload: dadosExtraidos }).catch(()=>{});
}

setInterval(espionarTela, 1000);


