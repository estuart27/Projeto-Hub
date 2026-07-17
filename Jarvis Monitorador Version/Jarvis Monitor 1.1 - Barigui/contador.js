// contador.js
console.log("📈 Jarvis: Contador de Pedidos do Dia Ativado");

(function() {
    // 1. Limpa dias anteriores para não lotar a memória do navegador
    function limparMemoriaAntiga() {
        const dataHoje = new Date().toISOString().split('T')[0];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('jarvis_pedidos_') && key !== 'jarvis_pedidos_' + dataHoje) {
                localStorage.removeItem(key);
            }
        }
    }
    limparMemoriaAntiga();

    // 2. Extrai o ID do pedido do texto do card
    function extrairId(texto) {
        const match = texto.match(/\b\d{4,6}\b/);
        return match ? match[0] : null;
    }

    // 3. Cria/Atualiza a tag visual na tela
    function atualizarVisual(totalDia) {
        const h2 = document.querySelector('h2');
        if (!h2 || !h2.innerText.includes("Listagem de pedidos de Hubs")) return;

        let contadorDia = document.getElementById('jarvis-dia-badge');
        if (!contadorDia) {
            contadorDia = document.createElement('span');
            contadorDia.id = 'jarvis-dia-badge';
            contadorDia.style.cssText = `display: inline-block; margin-left: 10px; font-size: 14px; font-weight: bold; color: #1565c0; border: 1px solid #1565c0; border-radius: 12px; padding: 2px 10px; vertical-align: middle; background-color: #e3f2fd; font-family: 'Segoe UI', sans-serif; transition: all 0.3s;`;
            h2.appendChild(contadorDia);
        }
        contadorDia.innerText = `📈 ${totalDia} MEDIA DE PEDIDOS HOJE`;
    }

    // 4. Lógica de Varredura e Salvamento
    function contarPedidos() {
        const h2 = document.querySelector('h2');
        if (!h2 || !h2.innerText.includes("Listagem de pedidos de Hubs")) return;

        const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
        const dataHoje = new Date().toISOString().split('T')[0];
        const chavePedidosHoje = 'jarvis_pedidos_' + dataHoje;
        
        let pedidosHoje = [];
        try {
            pedidosHoje = JSON.parse(localStorage.getItem(chavePedidosHoje) || '[]');
        } catch(e) {
            pedidosHoje = [];
        }

        let atualizou = false;

        cards.forEach(el => {
            const texto = el.innerText;
            if (!texto) return;
            const id = extrairId(texto);
            if (!id) return;
            
            // Se o ID não tá na lista de hoje, adiciona
            if (!pedidosHoje.includes(id)) {
                pedidosHoje.push(id);
                atualizou = true;
            }
        });

        // Só salva no localStorage se achou pedido novo
        if (atualizou) {
            localStorage.setItem(chavePedidosHoje, JSON.stringify(pedidosHoje));
        }

        // Manda atualizar a tela com a quantidade total salva
        atualizarVisual(pedidosHoje.length);
    }

    // Roda a cada 3 segundos
    setInterval(contarPedidos, 3000);
})();