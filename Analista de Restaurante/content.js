// Função para esperar alguns segundos
const esperar = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Função para injetar o texto no React simulando digitação real
function setReactInputValue(input, value) {
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    if (nativeInputValueSetter) {
        nativeInputValueSetter.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    }
}

async function processarLista(ids) {
    console.log(`=== INICIANDO CONFERÊNCIA (BUSCA POSITIVA) DE ${ids.length} IDs ===`);
    
    let restaurantesVazios = [];
    let idsNaoEncontrados = [];

    for (let i = 0; i < ids.length; i++) {
        const idAtual = ids[i];
        console.log(`[${i + 1}/${ids.length}] Verificando ID: ${idAtual}`);

        // 1. Pesquisa o ID
        const inputPesquisa = document.querySelector('#listSearch');
        if (!inputPesquisa) {
            alert('Campo de pesquisa não encontrado!');
            return;
        }
        setReactInputValue(inputPesquisa, ""); 
        setReactInputValue(inputPesquisa, idAtual);
        await esperar(1000); 

        const btnPesquisar = document.querySelector('button[aria-label="search"]');
        if (btnPesquisar) btnPesquisar.click();
        await esperar(2500); 

        // 2. Clicar na setinha (>) para abrir detalhes
        const iconeExpandir = document.querySelector('svg[aria-label="edit origin"]') || 
                              document.querySelector('td:nth-child(6) > div > svg');

        if (!iconeExpandir) {
            console.log(`⚠️ ID ${idAtual} não retornou resultados na tabela.`);
            idsNaoEncontrados.push(idAtual);
            continue; 
        }
        
        const paiClicavel = iconeExpandir.parentElement;
        if (paiClicavel) paiClicavel.click();
        iconeExpandir.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        
        await esperar(2000); 

        // 3. Capturar o nome do restaurante
        let nomeRestaurante = "Nome não identificado";
        const elementoNome = document.querySelector('span.sc-fvwjDU.jeljvr') || document.querySelector('span[class*="SelectButtonText"]'); 
        if (elementoNome) {
            nomeRestaurante = elementoNome.textContent.trim();
        } else {
            const tituloModal = document.querySelector('h2, h3, div[role="dialog"] span');
            if (tituloModal) nomeRestaurante = tituloModal.textContent.trim();
        }

        // 4. NOVA ESTRATÉGIA: Busca Positiva (Tem que achar o nome do HUB)
        let areaPreenchida = false;
        
        // Pega todos os spans que usam a classe de valor
        const spansDeValor = Array.from(document.querySelectorAll('.sc-cEEJxU, .gxFfGA'));
        
        // Passa por todos eles verificando o texto
        for (const span of spansDeValor) {
            const textoLido = span.textContent.trim().toUpperCase();
            
            // Se encontrar a palavra HUB ou PARKSHOPPING em qualquer um desses campos, está preenchido!
            if (textoLido.includes('HUB') || textoLido.includes('PARKSHOPPING')) {
                areaPreenchida = true;
                console.log(`✅ Área de Coleta identificada: "${textoLido}"`);
                break; // Achou, pode parar de procurar nos outros spans
            }
        }

        // 5. Guarda no relatório se estiver vazio
        if (!areaPreenchida) {
            console.log(`❌ VAZIO: ID ${idAtual} - ${nomeRestaurante} está SEM área de coleta (Palavra HUB não encontrada).`);
            restaurantesVazios.push(`ID: ${idAtual} | ${nomeRestaurante}`);
        } else {
            console.log(`OK: ID ${idAtual} já possui HUB.`);
        }

        // 6. Fechar a aba de detalhes
        const btnFecharX = document.querySelector('svg[aria-label="close"]') || 
                           document.querySelector('button[aria-label="fechar"]') ||
                           document.querySelector('div[role="dialog"] button:first-of-type');
                           
        if (btnFecharX) {
            btnFecharX.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        } else {
            document.body.click(); // Clica fora se não achar o X
        }
        
        await esperar(1500); 
    }
    
    // 7. Relatório Final
    console.log("=== FIM DA CONFERÊNCIA ===");
    if (restaurantesVazios.length > 0) {
        const resultadoFinal = `⚠️ ATENÇÃO! ENCONTRADOS CAMPOS VAZIOS!\n\nOs seguintes restaurantes NÃO possuem HUB de Coleta configurado:\n\n${restaurantesVazios.join('\n')}\n\nCopie esta lista antes de fechar este aviso.`;
        alert(resultadoFinal);
        console.log("=== RELATÓRIO DE RESTAURANTES VAZIOS ===");
        console.log(restaurantesVazios.join('\n'));
    } else {
        alert('🎉 Sucesso absoluto!\nTodos os IDs testados possuem o HUB preenchido corretamente.');
    }

    if (idsNaoEncontrados.length > 0) {
        console.log(`\nIDs não encontrados na pesquisa: ${idsNaoEncontrados.join(', ')}`);
    }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "iniciar") {
        processarLista(request.ids);
    }
});

#Som lendo o restaurante que deu pronto ou pré ponto 
#Cliente Criticos /aviso 
#Facilitar a visualização do Detalhes do Pedido X ( Avisa se estouro NRE15, se é pagamento no dinheiro e endereço ) - fazer isso somente depois de X tempo por conta da raspagem
#AJuste na raspagem do MC donalds (contando errado perdendo dados, precisa criar as logicas )