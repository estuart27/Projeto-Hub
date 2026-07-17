// modalPedido.js
console.log("✅ JARVIS MONITOR: Robô v15.0 (Base Original + Entregadores Críticos)");

(function () {
    // ================= ESTADO GLOBAL LIGADO/DESLIGADO =================
    let isScrapingActive = true; 
    let RESTAURANTES_ALVO = [];
    let ENTREGADORES_CRITICOS = [];

    // Memória para não floodar a tela avisando do mesmo entregador várias vezes
    const motoristasAvisados = new Set(); 

    // Carrega a lista de lojas, entregadores e o status da raspagem ao iniciar
    chrome.storage.local.get(['jarvisScrapeStatus', 'jarvisTargetRestaurants', 'jarvisTargetDrivers'], (res) => {
        if(res.jarvisScrapeStatus !== undefined) isScrapingActive = res.jarvisScrapeStatus;
        if(res.jarvisTargetRestaurants) RESTAURANTES_ALVO = res.jarvisTargetRestaurants;
        if(res.jarvisTargetDrivers) ENTREGADORES_CRITICOS = res.jarvisTargetDrivers;
    });

    // Escuta alterações em tempo real
    chrome.storage.onChanged.addListener((changes, area) => {
        if(area === 'local') {
            if(changes.jarvisScrapeStatus) {
                isScrapingActive = changes.jarvisScrapeStatus.newValue;
            }
            if(changes.jarvisTargetRestaurants) {
                RESTAURANTES_ALVO = changes.jarvisTargetRestaurants.newValue;
                console.log("🔄 Lojas atualizadas:", RESTAURANTES_ALVO);
            }
            if(changes.jarvisTargetDrivers) {
                ENTREGADORES_CRITICOS = changes.jarvisTargetDrivers.newValue;
                console.log("🔄 Entregadores atualizados:", ENTREGADORES_CRITICOS);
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

    // Ciclo de Conferência
    setInterval(() => {
        if (!isScrapingActive) return;

        const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
        let pedidosParaColetar = 0;

        cards.forEach(card => {
            if (!card.innerText.includes("Pronto para entrega")) {
                pedidosParaColetar++;
            }
        });

        if (pedidosParaColetar <= 2) {
            console.log(`☕ Standby: Apenas ${pedidosParaColetar} pedidos pendentes de coleta. (Mínimo: 3)`);
            return;
        }

        console.log(`\n🔄 [Ciclo 2 min] ${pedidosParaColetar} pedidos para coletar. Conferindo fila...`);
    }, 150000);

    window.addEventListener("message", (event) => {
        if (event.source !== window || !event.data || event.data.type !== "JARVIS_REDE_INTERCEPTADA") return;

        const lista = event.data.payload;
        if (!Array.isArray(lista)) return;

        const cardsNaTela = document.querySelectorAll('li[data-testid="orders-list-test-id"]');

        lista.forEach(pedido => {
            const nomeLoja = pedido.origin?.name || "";
            const codPedido = pedido.delivery?.code;
            const statusGeral = pedido.status;

            // LIMPEZA DA TAG
            if (statusGeral === "RETURNED" || statusGeral === "READY_FOR_DELIVERY" || statusGeral === "COLLECTED") {
                window.postMessage({ type: "JARVIS_REMOVER_TAG_PRONTO", codPedido: codPedido }, "*");
                return;
            }

            if (!isScrapingActive) return;

            const normalizar = (texto) =>
                texto
                    .toLowerCase()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                    .replace(/[^a-z0-9\s]/g, ""); 

            // NOVA MELHORIA: CHECAGEM DE ENTREGADOR CRÍTICO (SOMENTE 1 VEZ)
            if (pedido.driver && pedido.driver.name) {
                const ehCritico = ENTREGADORES_CRITICOS.some(e => normalizar(pedido.driver.name).includes(normalizar(e)));
                if (ehCritico && !motoristasAvisados.has(codPedido)) {
                    motoristasAvisados.add(codPedido); // Salva na memória para não repetir
                    window.postMessage({ type: "JARVIS_EXIBIR_AVISO_DRIVER", codPedido: codPedido, driverName: pedido.driver.name }, "*");
                }
            }

            // Usa a lista dinâmica RESTAURANTES_ALVO
            const ehRestauranteAlvo = RESTAURANTES_ALVO.some(r =>
                normalizar(nomeLoja).includes(normalizar(r))
            );
            
            let jaEstaProntoNoPainelPrincipal = false;
            cardsNaTela.forEach(card => {
                const textoCard = card.innerText || "";
                
                if (textoCard.includes(codPedido)) {
                    if (textoCard.includes("Pronto para entrega") || textoCard.includes("Coleta próxima")) {
                        jaEstaProntoNoPainelPrincipal = true;
                    }
                }
            });

            if (ehRestauranteAlvo && !jaEstaProntoNoPainelPrincipal && !pedidosJaProntosPeloRobo.has(codPedido)) {
                if (!filaDeRaspagem.some(p => p.id === pedido.id)) {
                    filaDeRaspagem.push(pedido);
                }
            }
        });

        iniciarProcessamentoFila();
    });

    function iniciarProcessamentoFila() {
        if (!isScrapingActive) {
            filaDeRaspagem = []; 
            return;
        }
        if (processandoFila || filaDeRaspagem.length === 0) return;
        
        processandoFila = true;
        
        const pedido = filaDeRaspagem.shift();
        chrome.runtime.sendMessage({ type: "ABRIR_ABA_RASPAGEM", pedido: pedido });
    }

    chrome.runtime.onMessage.addListener((msg) => {
        if (msg.type === "SUCESSO_RASPAGEM") {
            const texto = msg.texto;
            const cod = msg.pedido.delivery.code;

            const regexValor = /R\$\s?(\d+[,.]\d+)/;
            const matchValor = texto.match(regexValor);
            if (matchValor) {
                const valorNumerico = parseFloat(matchValor[1].replace(',', '.'));
                if (valorNumerico > 200) {
                    console.log(`💰 Pedido Grande Detectado: #${cod} - R$ ${valorNumerico}`);
                    window.postMessage({ type: "JARVIS_INJETAR_TAG_VALOR", codPedido: cod, valor: valorNumerico }, "*");
                }
            }

            if (texto.includes("Pronto para entrega") || texto.includes("Pronto pelo Restaurante")) {
                console.log(`🚨🔥 [POSITIVO] #${cod} pronto no restaurante!`);
                pedidosJaProntosPeloRobo.add(cod);
                window.postMessage({ type: "JARVIS_INJETAR_TAG_PRONTO", codPedido: cod }, "*");
                new Audio(chrome.runtime.getURL("som-alerta.mp3")).play().catch(()=>{});
                if (pedidosJaProntosPeloRobo.size > 500) pedidosJaProntosPeloRobo.clear();
            }

            processandoFila = false;
            setTimeout(iniciarProcessamentoFila, 2000);
        }

        if (msg.type === "FALHA_RASPAGEM") {
            processandoFila = false;
            setTimeout(iniciarProcessamentoFila, 2000);
        }
    });

    // ================= F5 AUTOMÁTICO =================
    setInterval(() => {
        const agora = new Date();
        const hora = agora.getHours();
        const minuto = agora.getMinutes();
        const dataHoje = agora.toISOString().split('T')[0];

        const horariosRefresh = [16, 10]; 

        if (horariosRefresh.includes(hora) && minuto === 0) {
            const chave = `jarvis_f5_${dataHoje}_${hora}`;
            
            if (!localStorage.getItem(chave)) {
                localStorage.setItem(chave, "ok");
                console.log("🧹 JARVIS: Limpando a memória do navegador... (F5 Automático)");
                window.location.reload(); 
            }
        }
    }, 30000); 
})();