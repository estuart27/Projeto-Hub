// injected.js
console.log("🕵️‍♂️ INJECTED: Capturador de IDs Ativado");

(function () {
    // Intercepta Fetch
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
        const response = await originalFetch(...args);
        try {
            const clone = response.clone();
            clone.json().then(dados => {
                if (Array.isArray(dados) && dados.length > 0 && dados[0].delivery?.code) {
                    window.postMessage({ type: "JARVIS_REDE_INTERCEPTADA", payload: dados }, "*");
                }
            }).catch(() => {});
        } catch (e) {}
        return response;
    };

    // Intercepta XHR
    const originalXhrOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url) {
        this.addEventListener("load", function () {
            try {
                const dados = JSON.parse(this.responseText);
                if (Array.isArray(dados) && dados.length > 0 && dados[0].delivery?.code) {
                    window.postMessage({ type: "JARVIS_REDE_INTERCEPTADA", payload: dados }, "*");
                }
            } catch (e) {}
        });
        return originalXhrOpen.apply(this, arguments);
    };
})();