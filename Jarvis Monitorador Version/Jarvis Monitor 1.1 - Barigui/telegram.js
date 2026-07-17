console.log("📡 Jarvis Telegram Link ativado! (Versão Final c/ Status Coleta e Avisos)");

const TELEGRAM_TOKEN = "8516454810:AAF_5MBNMSab7SplWmnJeHTL8mvPSkBIQyE"; 

let lastUpdateId = 0;
let isFetching = false; 

function identificarHubAtual() {
    const textoPagina = document.body.innerText.toLowerCase();
    if (textoPagina.includes("aurora")) return "Aurora";
    if (textoPagina.includes("boulevard") || textoPagina.includes("blvd")) return "Boulevard";
    return "Desconhecido";
}

function obterListaRestaurantes() {
    const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
    let contagem = {};

    cards.forEach(el => {
        const texto = el.innerText;
        if (!texto) return;

        const matchId = texto.match(/\b\d{4,6}\b/);
        const id = matchId ? matchId[0] : null;
        
        let restaurante = "Restaurante Desconhecido";

        if (id) {
            const linhas = texto.split('\n').map(l => l.trim()).filter(l => l.length > 0);
            const indexId = linhas.findIndex(l => l.includes(id));
            if (indexId !== -1 && linhas[indexId + 1]) {
                if (!["Pronto", "Pedido", "Chegou", "Atraso"].some(p => linhas[indexId + 1].includes(p))) {
                    restaurante = linhas[indexId + 1];
                }
            }
        }
        contagem[restaurante] = (contagem[restaurante] || 0) + 1;
    });

    let listaFormatada = Object.entries(contagem)
        .sort((a, b) => b[1] - a[1]) 
        .map(([nome, qtd]) => `▪️ ${nome} - ${qtd} pedido(s)`)
        .join('\n');

    return listaFormatada || "Nenhum pedido na tela no momento.";
}

async function enviarMensagemTelegram(chatId, texto) {
    const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;
    try {
        await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text: texto, parse_mode: "Markdown" }) });
    } catch (error) { console.error("Erro Telegram:", error); }
}

async function checarComandosTelegram() {
    if (isFetching) return; 

    const h2 = document.querySelector('h2');
    if (!h2 || !h2.innerText.includes("Listagem de pedidos de Hubs")) return;

    const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/getUpdates?offset=${lastUpdateId + 1}`;
    isFetching = true; 
    
    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.ok && data.result.length > 0) {
            for (const update of data.result) {
                lastUpdateId = update.update_id; 
                
                if (update.message && update.message.text) {
                    const textoOriginal = update.message.text;
                    const textoMsg = textoOriginal.toLowerCase();
                    const chatId = update.message.chat.id;
                    const hub = identificarHubAtual();

                    if (textoMsg === "/start") {
                        const msgStart = `🚀 *Bem-vindo ao Jarvis Hub Monitor!*\n\nOlá, Supervisor. Acesso restrito reconhecido e sistema de monitoramento remoto ativado com sucesso ✅\n\n*Comandos disponíveis:*\n📦 /status - Visão geral de pedidos\n🏢 /aurora - Resumo detalhado Hub Aurora\n🏢 /boulevard - Resumo detalhado Hub Boulevard\n📢 /aviso [mensagem] - Envia alerta para a tela do PC\nℹ️ /info - Objetivo do sistema\n📊 /gestao - Dica de operação`;
                        enviarMensagemTelegram(chatId, msgStart);
                    }
                    else if (textoMsg === "/info") {
                        const msgInfo = `ℹ️ *Sobre o Jarvis Monitor*\n\nEste bot foi criado exclusivamente para dar à Liderança e aos Supervisores uma visão clara e em tempo real do painel de pedidos do iFood Hub.`;
                        enviarMensagemTelegram(chatId, msgInfo);
                    }
                    else if (textoMsg === "/gestao") {
                        const msgGestao = `📊 *A Importância da Gestão de Perto*\n\n_"O que não pode ser medido, não pode ser gerenciado."_\n\nAcompanhar o fluxo de pedidos em tempo real permite que você antecipe gargalos. *Gestão ágil salva a operação!* 🦅`;
                        enviarMensagemTelegram(chatId, msgGestao);
                    }
                    else if (textoMsg === "/status") {
                        const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
                        let qtdTotal = cards.length;
                        let qtdColetar = 0;

                        cards.forEach(card => {
                            if (!card.innerText.includes("Pronto para entrega")) {
                                qtdColetar++;
                            }
                        });

                        let icone = qtdTotal > 10 ? "🔥" : "📦";
                        if (qtdTotal === 0) icone = "✅";

                        const resposta = `${icone} *Status Hub ${hub}*\nPedidos na tela: *${qtdTotal}*\nA serem coletados: *${qtdColetar}*`;
                        enviarMensagemTelegram(chatId, resposta); 
                    }
                    else if (textoMsg === "/aurora" && hub === "Aurora") {
                        const lista = obterListaRestaurantes();
                        enviarMensagemTelegram(chatId, `🏢 *Painel Hub Aurora*\n\n${lista}`);
                    }
                    else if ((textoMsg === "/boulevard" || textoMsg === "/blvd") && hub === "Boulevard") {
                        const lista = obterListaRestaurantes();
                        enviarMensagemTelegram(chatId, `🏢 *Painel Hub Boulevard*\n\n${lista}`);
                    }
                    // 🔴 NOVA FUNÇÃO: ENVIAR AVISO PARA A TELA 🔴
                    else if (textoMsg.startsWith("/aviso ")) {
                        // Extrai a mensagem mantendo as letras maiúsculas originais
                        const mensagem = textoOriginal.substring(7).trim(); 
                        
                        // Envia o comando para o content.js
                        window.postMessage({ type: "JARVIS_EXIBIR_AVISO", texto: mensagem }, "*");
                        
                        // Confirma pro supervisor no Telegram
                        enviarMensagemTelegram(chatId, `✅ Aviso enviado com sucesso para a tela da operação (${hub})!\n\n_Mensagem exibida:_\n"${mensagem}"`);
                    }
                }
            }
        }
    } catch (error) {
        if (!String(error).includes("409")) console.log("Aguardando Telegram...");
    } finally {
        isFetching = false; 
    }
}

setInterval(checarComandosTelegram, 3000);