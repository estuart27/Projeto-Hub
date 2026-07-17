// modalPedido.js
console.log("✅ JARVIS MONITOR: Robô v16.2 (Lista de Marcas e Raspagem Corrigida)");

(function () {
    let isScrapingActive = true; 
    
    // 🛡️ LISTA PADRÃO DE SEGURANÇA: Garante o funcionamento imediato do Robô
    let RESTAURANTES_ALVO = [
        "The Best Açai", "O Boticário", "Biscoitê", "Pé de Bolacha", "Kopenhagen", 
        "Gelato Borelli", "GOCOFFEE", "Drogamais", "Fini", "Mundo Verde", "Havanna", 
        "Milky Moo", "Festa Feliz", "Mania de Churrasco", "mcdonald", "burger king", "matsuri"
    ];

    chrome.storage.local.get(['jarvisScrapeStatus', 'jarvisTargetRestaurants'], (res) => {
        if(res.jarvisScrapeStatus !== undefined) isScrapingActive = res.jarvisScrapeStatus;
        if(res.jarvisTargetRestaurants && res.jarvisTargetRestaurants.length > 0) {
            RESTAURANTES_ALVO = res.jarvisTargetRestaurants;
        }
    });

    chrome.storage.onChanged.addListener((changes, area) => {
        if(area === 'local') {
            if(changes.jarvisScrapeStatus) isScrapingActive = changes.jarvisScrapeStatus.newValue;
            if(changes.jarvisTargetRestaurants && changes.jarvisTargetRestaurants.newValue.length > 0) {
                RESTAURANTES_ALVO = changes.jarvisTargetRestaurants.newValue;
            }
        }
    });

    const pedidosJaProntosPeloRobo = new Set(); 
    let filaDeRaspagem = [];
    let processandoFila = false;

    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('injected.js');
    script.onload = function() { this.remove(); };
    (document.head || document.documentElement).appendChild(script);

    // Interceptador de Rede Mestre
    window.addEventListener("message", (event) => {
        if (event.source !== window || !event.data || event.data.type !== "JARVIS_REDE_INTERCEPTADA") return;

        const lista = event.data.payload;
        if (!Array.isArray(lista)) return;

        // MAPA EM TEMPO REAL: CÓDIGO DO PEDIDO -> NOME REAL DA LOJA
        chrome.storage.local.get(['jarvis_order_restaurant_map', 'jarvis_codigos_devolucao'], (res) => {
            let restMap = res.jarvis_order_restaurant_map || {};
            let devCodigos = res.jarvis_codigos_devolucao || {};
            let mudouRest = false;
            let mudouDev = false;

            lista.forEach(pedido => {
                const codPedido = pedido.delivery?.code;
                const nomeLoja = pedido.origin?.name;
                const codDevolucao = pedido.returning?.handshake?.code;

                if (codPedido && nomeLoja) {
                    restMap[codPedido] = nomeLoja;
                    mudouRest = true;
                }
                if (codPedido && codDevolucao) {
                    devCodigos[codPedido] = codDevolucao;
                    mudouDev = true;
                }
            });

            if (mudouRest) {
                if (Object.keys(restMap).length > 300) {
                    const chaves = Object.keys(restMap).slice(-300);
                    let novoMap = {}; chaves.forEach(k => novoMap[k] = restMap[k]);
                    restMap = novoMap;
                }
                chrome.storage.local.set({ jarvis_order_restaurant_map: restMap });
            }

            if (mudouDev) {
                if (Object.keys(devCodigos).length > 100) {
                    const chaves = Object.keys(devCodigos).slice(-100);
                    let novoDev = {}; chaves.forEach(k => novoDev[k] = devCodigos[k]);
                    devCodigos = novoDev;
                }
                chrome.storage.local.set({ jarvis_codigos_devolucao: devCodigos });
            }
        });

        // Varredura de raspagem
        const cardsNaTela = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
        lista.forEach(pedido => {
            const nomeLoja = pedido.origin?.name || "";
            const codPedido = pedido.delivery?.code;
            const statusGeral = pedido.status;

            if (statusGeral === "RETURNED" || statusGeral === "READY_FOR_DELIVERY" || statusGeral === "COLLECTED") {
                window.postMessage({ type: "JARVIS_REMOVER_TAG_PRONTO", codPedido: codPedido }, "*");
                return;
            }

            if (!isScrapingActive) return;

            const normalizar = (texto) =>
                texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, ""); 

            const ehRestauranteAlvo = RESTAURANTES_ALVO.some(r => normalizar(nomeLoja).includes(normalizar(r)));
            
            let jaEstaProntoNaTela = false;
            cardsNaTela.forEach(card => {
                const textoCard = card.innerText || "";
                if (textoCard.includes(codPedido) && textoCard.includes("Pronto para entrega")) {
                    jaEstaProntoNaTela = true;
                }
            });

            if (ehRestauranteAlvo && !jaEstaProntoNaTela && !pedidosJaProntosPeloRobo.has(codPedido)) {
                if (!filaDeRaspagem.some(p => p.id === pedido.id)) filaDeRaspagem.push(pedido);
            }
        });

        iniciarProcessamentoFila();
    });

    function iniciarProcessamentoFila() {
        if (!isScrapingActive) { filaDeRaspagem = []; return; }
        if (processandoFila || filaDeRaspagem.length === 0) return;
        processandoFila = true;
        const pedido = filaDeRaspagem.shift();
        chrome.runtime.sendMessage({ type: "ABRIR_ABA_RASPAGEM", pedido: pedido });
    }

    chrome.runtime.onMessage.addListener((msg) => {
        if (msg.type === "SUCESSO_RASPAGEM") {
            const texto = msg.texto; const cod = msg.pedido.delivery.code;
            if (texto.includes("Pronto para entrega") || texto.includes("Pronto pelo Restaurante")) {
                pedidosJaProntosPeloRobo.add(cod);
                window.postMessage({ type: "JARVIS_INJETAR_TAG_PRONTO", codPedido: cod }, "*");
            }
            processandoFila = false; setTimeout(iniciarProcessamentoFila, 2000);
        }
        if (msg.type === "FALHA_RASPAGEM") { processandoFila = false; setTimeout(iniciarProcessamentoFila, 2000); }
    });
})();