importScripts('telegram.js');

chrome.action.onClicked.addListener(() => {
    chrome.tabs.create({ url: chrome.runtime.getURL("painel.html") });
});

let ultimosPedidos = [];

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "JARVIS_DADOS_ATUALIZADOS") {
        ultimosPedidos = message.payload;
        chrome.runtime.sendMessage({ type: "JARVIS_SYNC_PAINEL", payload: ultimosPedidos }).catch(() => {});
    }
    if (message.type === "JARVIS_SOLICITAR_DADOS") {
        sendResponse(ultimosPedidos);
    }
});