// background.js
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "ABRIR_ABA_RASPAGEM") {
        const urlCompleta = `https://jarvis.ifoodcorp.com.br/delivery/visibility/orders/${msg.pedido.id}`;
        chrome.tabs.create({ url: urlCompleta, active: false }, (tab) => {
            checarAba(tab.id, sender.tab.id, msg.pedido, 1);
        });
    }
});

function checarAba(tabNovaId, abaPrincipalId, pedido, tentativa) {
    if (tentativa > 30) {
        chrome.tabs.remove(tabNovaId).catch(() => {});
        chrome.tabs.sendMessage(abaPrincipalId, { type: "FALHA_RASPAGEM", pedido: pedido }).catch(() => {});
        return;
    }
    setTimeout(() => {
        chrome.scripting.executeScript({
            target: { tabId: tabNovaId },
            func: () => document.body.innerText
        }).then((res) => {
            const texto = res[0].result || "";
            if (texto.includes("Timeline") && texto.includes("Sobre a entrega")) {
                chrome.tabs.remove(tabNovaId).catch(() => {});
                chrome.tabs.sendMessage(abaPrincipalId, { type: "SUCESSO_RASPAGEM", pedido: pedido, texto: texto }).catch(() => {});
            } else {
                checarAba(tabNovaId, abaPrincipalId, pedido, tentativa + 1);
            }
        }).catch(() => checarAba(tabNovaId, abaPrincipalId, pedido, tentativa + 1));
    }, 1000);
}