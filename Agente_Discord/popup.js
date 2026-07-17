document.getElementById('btn-resumir').addEventListener('click', async () => {
    const divResultado = document.getElementById('resultado');
    divResultado.innerText = "A iniciar analise detalhada...";

    let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    // 1. Corre a extração detalhada (Autor, Data, Conteúdo) dentro do Discord
    chrome.scripting.executeScript({
        target: { tabId: tab.id },
        function: extrairDadosRicosDiscord,
    }, async (results) => {
        
        if (!results || !results[0]) {
            divResultado.innerText = "Erro ao ler a pagina.";
            return;
        }

        const dadosMensagens = results[0].result;
        
        if (dadosMensagens.length === 0) {
            divResultado.innerText = "Nenhuma mensagem na tela. Deslize o chat para cima.";
            return;
        }

        divResultado.innerText = `Lidas ${dadosMensagens.length} mensagens. A analisar no Gemini...`;

        // 2. Configuração do Gemini e Prompt Poderoso
        // COLOQUE A SUA CHAVE DO GOOGLE AI STUDIO AQUI ⚠️
        const GEMINI_API_KEY = "add"; 
        const URL_GEMINI = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
        
        // Convertemos os dados extraídos em texto para o prompt
        const contextoMensagens = dadosMensagens.map(m => `[${m.data}] ${m.autor}: ${m.conteudo}`).join("\n");

        // O Prompt foi escrito sem acentos para evitar quebra de encoding no ficheiro, 
        // mas a IA é instruída a gerar o resultado em português correto.
        const systemPrompt = `Voce e um Analista de Operacoes Senior. Sua tarefa e ler logs de chat de colaboradores relatando problemas e gerar um relatorio tecnico, visual e organizado.
------------Metricas que somos medidos na operacao ------------------

NBA5 = No Balcao +5min. Tempo que o pedido excedeu no balcao depois de dado pronto pelo restaurante.(pedido so pode ficar ate 5min no balcao, se passar disso e um atraso na coleta) 
ETA60 - Tempo que o pedido e entregue em 60 minutos(temos uma meta de entregar os pedidos em ate 60 minutos apos o pedido feito, se passar disso, nao batemos a meta de entrega) 
NRE15  = No Hub +15min. Tempo que o entregador fica esperando o pedido ate coletar, se passar de 15min nao batemos a meta. 

---------------------------------------------------

Sua resposta deve ser EXCLUSIVAMENTE codigo HTML puro. NAO use blocos de markdown (como \`\`\`html). Entregue APENAS as tags prontas para serem inseridas numa div.
ATENCAO: Escreva o relatorio em portugues correto, com pontuacao e acentuacao normais.

Regras de Analise:
1. Agrupe mensagens que relatam o MESMO problema na mesma loja/area.
2. CONTE quantas vezes cada problema especifico foi relatado (ex: "Atraso na alocacao (3 ocorrencias)").
3. Organize a tabela principal pela gravidade do Impacto (Critico primeiro).
4. Identifique o periodo de data/hora (inicio e fim) baseado nos logs fornecidos.

ESTRUTURA HTML EXIGIDA:
Use tags padrao (h2, h3, table, thead, tbody, tr, th, td, ul, li, strong, span).
Para a prioridade na tabela, use:
<span class="prio-alta">Alta</span>
<span class="prio-media">M&eacute;dia</span>
<span class="prio-baixa">Baixa</span>

Estruture usando entidades HTML seguras para os titulos, assim:
<h2>Relat&oacute;rio Anal&iacute;tico de Opera&ccedil;&otilde;es</h2>
<p><strong>Per&iacute;odo Analisado:</strong> [Data In&iacute;cio] at&eacute; [Data Fim]</p>
<h3>Tabela de Ocorr&ecirc;ncias Cr&iacute;ticas</h3>
<table>...</table>
<h3>Pontos de Aten&ccedil;&atilde;o Imediata</h3>
<ul>...</ul>
<h3>Conclus&atilde;o do Analista</h3>
<p>...</p>`;

        try {
            const resposta = await fetch(URL_GEMINI, {
                method: "POST",
                headers: { 
                    "Content-Type": "application/json; charset=utf-8" 
                },
                body: JSON.stringify({
                    system_instruction: {
                        parts: [{ text: systemPrompt }]
                    },
                    contents: [{
                        role: "user",
                        parts: [{ text: `Analise estes logs e gere o HTML puro:\n\n${contextoMensagens}` }]
                    }],
                    generationConfig: { 
                        temperature: 0.1 // Baixa temperatura para relatórios mais factuais e garantir o formato HTML
                    }
                })
            });

            if (!resposta.ok) throw new Error(`Erro API: ${resposta.status}`);

            const dados = await resposta.json();
            
            // Pega o texto da resposta do Gemini
            let htmlEntreguePelaIA = dados.candidates[0].content.parts[0].text;
            
            // ---------------------------------------------------------
            // O SEGREDO PRA NÃO BUGAR O MODAL: LIMPEZA DO MARKDOWN
            // Remove ```html no começo, ``` no final e espaços extras
            // ---------------------------------------------------------
            htmlEntreguePelaIA = htmlEntreguePelaIA
                .replace(/```html/gi, "") // Remove abertura de bloco de código
                .replace(/```/g, "")      // Remove fechamento de bloco de código
                .trim();                  // Remove quebras de linha a sobrar
            
            divResultado.innerText = "Analise concluida. A injetar o Modal...";

            // 3. Injeta a função que cria o Modal HTML/CSS dentro da página do Discord
            chrome.scripting.executeScript({
                target: { tabId: tab.id },
                function: injetarModalNaPagina,
                args: [htmlEntreguePelaIA] // Passa o HTML limpo gerado pela IA como argumento
            });

            divResultado.innerText = "Relatorio exibido no Discord!";
            
        } catch (erro) {
            divResultado.innerText = "Erro na analise.";
            console.error(erro);
        }
    });
});

// --- FUNÇÕES QUE CORREM DENTRO DA PÁGINA DO DISCORD (CONTENT CONTEXT) ---

// 1. Função de Extração Detalhada
function extrairDadosRicosDiscord() {
    let dados = [];
    
    // O Discord organiza mensagens em grupos. Vamos pegar nos contentores de mensagem.
    // Nota: Estas classes mudam com frequência. Se parar de funcionar, precisamos de atualizar os seletores.
    let containers = document.querySelectorAll('li[class^="messageListItem"]'); 
    
    containers.forEach((container) => {
        // Busca o elemento de tempo/data
        let timestampEl = container.querySelector('time');
        // Busca o autor
        let autorEl = container.querySelector('span[class^="username"]');
        // Busca o conteúdo do texto
        let conteudoEl = container.querySelector('div[id^="message-content"]'); 

        if (conteudoEl && conteudoEl.innerText.trim() !== "") {
            dados.push({
                data: timestampEl ? timestampEl.getAttribute('datetime') : "Data desconhecida",
                autor: autorEl ? autorEl.innerText : "Sistema/Bot",
                conteudo: conteudoEl.innerText.trim()
            });
        }
    });
    
    return dados;
}

// 2. Função que constrói o Modal Profissional
function injetarModalNaPagina(conteudoHtml) {
    // Remove modal anterior se existir
    const modalExistente = document.getElementById('analista-operacional-modal');
    if (modalExistente) modalExistente.remove();

    // Cria o contentor do Modal (o fundo escuro)
    const overlay = document.createElement('div');
    overlay.id = 'analista-operacional-modal';
    
    // Cria a janela do Modal - Usando Entidades HTML para ignorar problemas de encoding
    const janelaHtml = `
        <div class="op-modal-window">
            <div class="op-modal-header">
                <span>An&aacute;lise Operacional Pro</span>
                <button id="op-modal-close">&times;</button>
            </div>
            <div class="op-modal-body">
                ${conteudoHtml}
            </div>
        </div>
    `;

    // Define os estilos CSS diretamente (para não depender de um ficheiro externo)
    // Usando cores escuras inspiradas no próprio Discord para ficar profissional.
    const estilos = `
        <style>
            #analista-operacional-modal {
                position: fixed; top: 0; left: 0; width: 100%; height: 100%;
                background: rgba(0,0,0,0.8); z-index: 99999;
                display: flex; justify-content: center; align-items: center;
                font-family: 'gg sans', 'Helvetica Neue', Helvetica, Arial, sans-serif;
                color: #dcddde;
            }
            .op-modal-window {
                background: #36393f; width: 80%; max-width: 900px; height: 80vh;
                border-radius: 8px; display: flex; flex-direction: column;
                box-shadow: 0 5px 15px rgba(0,0,0,0.5); overflow: hidden;
                border: 1px solid #202225;
            }
            .op-modal-header {
                background: #202225; padding: 15px; display: flex;
                justify-content: space-between; align-items: center;
                font-weight: bold; font-size: 16px; border-bottom: 1px solid #2f3136;
            }
            #op-modal-close {
                background: none; border: none; color: #b9bbbe;
                font-size: 24px; cursor: pointer; line-height: 1;
            }
            #op-modal-close:hover { color: #fff; }
            .op-modal-body {
                padding: 25px; overflow-y: auto; flex: 1;
                line-height: 1.6;
            }
            /* Estilização do HTML gerado pela IA */
            .op-modal-body h2 { color: #fff; margin-top: 0; border-bottom: 2px solid #5865f2; padding-bottom: 10px; }
            .op-modal-body h3 { color: #fff; margin-top: 25px; margin-bottom: 10px;}
            .op-modal-body table {
                width: 100%; border-collapse: collapse; margin-top: 15px;
                background: #2f3136; border-radius: 4px; overflow: hidden;
            }
            .op-modal-body th, .op-modal-body td {
                text-align: left; padding: 12px 15px;
                border-bottom: 1px solid #202225;
            }
            .op-modal-body thead th { background: #202225; color: #8e9297; text-transform: uppercase; font-size: 12px;}
            .op-modal-body tbody tr:hover { background: rgba(79,84,92,0.16); }
            .op-modal-body ul { padding-left: 20px; }
            .op-modal-body li { margin-bottom: 8px; }
            
            /* Badges de Prioridade */
            .prio-alta { background: #ed4245; color: white; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 11px;}
            .prio-media { background: #faa61a; color: black; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 11px;}
            .prio-baixa { background: #3ba55d; color: white; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 11px;}
        </style>
    `;

    // Monta o Modal
    overlay.innerHTML = estilos + janelaHtml;
    document.body.appendChild(overlay);

    // Adiciona evento para fechar o modal
    document.getElementById('op-modal-close').addEventListener('click', () => {
        overlay.remove();
    });
    // Fecha se clicar fora da janela
    overlay.addEventListener('click', (e) => {
        if (e.target.id === 'analista-operacional-modal') overlay.remove();
    });
}