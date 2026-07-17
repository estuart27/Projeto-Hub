console.log("📡 Jarvis Telegram Link ativado! (Relatório Completo com Promo, Raspagem e Médias)");

const TELEGRAM_TOKEN = "8516454810:AAF_5MBNMSab7SplWmnJeHTL8mvPSkBIQyE"; 
let lastUpdateId = 0, isFetching = false; 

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
        let restaurante = "Restaurante Desconhecido";
        if (matchId) {
            const linhas = texto.split('\n').map(l => l.trim()).filter(l => l.length > 0);
            const indexId = linhas.findIndex(l => l.includes(matchId[0]));
            if (indexId !== -1 && linhas[indexId + 1]) {
                if (!["Pronto", "Pedido", "Chegou", "Atraso", "TRM5"].some(p => linhas[indexId + 1].includes(p))) restaurante = linhas[indexId + 1];
            }
        }
        contagem[restaurante] = (contagem[restaurante] || 0) + 1;
    });
    return contagem;
}

async function enviarMensagemTelegram(chatId, texto) {
    try { await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text: texto, parse_mode: "Markdown" }) }); } catch (error) {}
}

async function checarComandosTelegram() {
    if (isFetching) return; 
    const h2 = document.querySelector('h2');
    if (!h2 || !h2.innerText.includes("Listagem de pedidos de Hubs")) return;

    isFetching = true; 
    try {
        const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/getUpdates?offset=${lastUpdateId + 1}`);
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
                        enviarMensagemTelegram(chatId, `🚀 *Bem-vindo ao Jarvis Hub Monitor!*\n\nOlá, Supervisor. Acesso restrito reconhecido e sistema de monitoramento remoto ativado com sucesso ✅\n\n*Comandos disponíveis:*\n📦 /status - Visão geral de pedidos\n📊 /dados - Relatório Completo (Méqui, TRM5 e Raspagem)\n🏢 /aurora - Resumo detalhado Hub Aurora\n🏢 /boulevard - Resumo detalhado Hub Boulevard\n📢 /aviso [mensagem] - Envia alerta para a tela do PC\nℹ️ /info - Objetivo do sistema\n💡 /gestao - Dica de operação`);
                    }
                    else if (textoMsg === "/status") {
                        const cards = document.querySelectorAll('li[data-testid="orders-list-test-id"]');
                        let qtdTotal = cards.length, qtdColetar = 0;
                        cards.forEach(card => { if (!card.innerText.includes("Pronto para entrega")) qtdColetar++; });
                        enviarMensagemTelegram(chatId, `${qtdTotal > 10 ? "🔥" : "📦"} *Status Hub ${hub}*\nPedidos na tela: *${qtdTotal}*\nA serem coletados: *${qtdColetar}*`); 
                    }
                    else if (textoMsg === "/aurora" && hub === "Aurora" || (textoMsg === "/boulevard" || textoMsg === "/blvd") && hub === "Boulevard") {
                        const contagem = obterListaRestaurantes();
                        const lista = Object.entries(contagem).sort((a, b) => b[1] - a[1]).map(([nome, qtd]) => `▪️ ${nome} - ${qtd} pedido(s)`).join('\n');
                        enviarMensagemTelegram(chatId, `🏢 *Painel Hub ${hub}*\n\n${lista || "Nenhum pedido na tela."}`);
                    }
                    else if (textoMsg === "/dados") {
                        const dateStr = new Date().toISOString().split('T')[0];
                        
                        const keyMc = `jarvis_stats_mc_${dateStr}`;
                        const keyTrm5 = `jarvis_stats_trm5_${dateStr}`;
                        const keyScrape = `jarvis_stats_scrape_${dateStr}`;

                        const res = await chrome.storage.local.get([keyMc, keyTrm5, keyScrape, 'jarvis_promo_ativa']);
                        
                        const statsMc = res[keyMc] || { noPrazo: 0, atrasados: 0, historico: [] };
                        const statsTrm5 = res[keyTrm5] || { noPrazo: 0, atrasados: 0, historicoTempos: [] };
                        const statsScrape = res[keyScrape] || { prontos: 0 };
                        const promoAtiva = res['jarvis_promo_ativa'];

                        if (!statsMc && !statsTrm5) {
                            enviarMensagemTelegram(chatId, `⚠️ *Dados indisponíveis.* Nenhum pedido foi processado ainda hoje no Hub ${hub}.`);
                        } else {
                            // Méqui
                            const mcNoPrazo = statsMc.noPrazo || 0;
                            const mcAtraso = statsMc.atrasados || 0;
                            const mcTotal = mcNoPrazo + mcAtraso;
                            const mcPct = mcTotal > 0 ? Math.round((mcNoPrazo / mcTotal) * 100) : 0;
                            const historicoMc = statsMc.historico || [];
                            const mediaMc = historicoMc.length > 0 ? Math.round(historicoMc.reduce((acc, curr) => acc + curr.minutosEsperados, 0) / historicoMc.length) : 0;

                            // TRM5
                            const trmNoPrazo = statsTrm5.noPrazo || 0; 
                            const trmAtraso = statsTrm5.atrasados || 0; 
                            const trmTotal = trmNoPrazo + trmAtraso;
                            const trmPct = trmTotal > 0 ? Math.round((trmNoPrazo / trmTotal) * 100) : 0;
                            const temposTrm5Brutos = statsTrm5.historicoTempos || [];
                            const temposTrm5Validos = temposTrm5Brutos.filter(t => t >= 0 && t <= 60);
                            const mediaTrm5 = temposTrm5Validos.length > 0 ? Math.round(temposTrm5Validos.reduce((acc, curr) => acc + curr, 0) / temposTrm5Validos.length) : 0;
                            // Outros
                            const prontosRaspagem = statsScrape.prontos || 0;
                            const promoText = promoAtiva ? `🔥 *${promoAtiva} pedidos*` : "Nenhuma detectada";

                            const relatorio = `📊 *Relatório Operacional - Hub ${hub}*\n\n` +
                                              `🤖 *Dados NBA5*\n` +
                                              `Pedidos Prontos Pelo Robô: *${prontosRaspagem}*\n\n` +
                                              `🍟 *McDonald's (Até 15m)*\n` +
                                              `Tempo Médio Espera: *${mediaMc} min*\n` +
                                              `Total Despachado: *${mcTotal}*\n` +
                                              `✅ No Prazo: ${mcNoPrazo} (*${mcPct}%*)\n` +
                                              `⚠️ Fora da Meta: ${mcAtraso}\n\n` +
                                              `⏱️ *TRM5 Geral (Até 5m)*\n` +
                                              `Tempo Médio Descida: *${mediaTrm5} min*\n` +
                                              `Total Despachado: *${trmTotal}*\n` +
                                              `✅ No Prazo: ${trmNoPrazo} (*${trmPct}%*)\n` +
                                              `🚨 TRM maior que 5m: ${trmAtraso}\n\n` +
                                              `📈 *Promoção Ativa Agora?*\n${promoText}`;

                        enviarMensagemTelegram(chatId, relatorio);
                        }
                    }
                    else if (textoMsg.startsWith("/aviso ")) {
                        const message = textoOriginal.substring(7).trim(); 
                        window.postMessage({ type: "JARVIS_EXIBIR_AVISO", texto: message }, "*");
                        enviarMensagemTelegram(chatId, `✅ Aviso enviado para a tela (${hub})!\n_"${message}"_`);
                    }
                }
            }
        }
    } catch (error) { } finally { isFetching = false; }
}
setInterval(checarComandosTelegram, 3000);