// injected.js
(function() {
    const origOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function() {
        this.addEventListener('load', function() {
            if (this.responseURL.includes('/orders')) {
                try {
                    const data = JSON.parse(this.responseText);
                    window.postMessage({ type: 'JARVIS_REDE_INTERCEPTADA', payload: data }, '*');
                } catch(e) {}
            }
        });
        origOpen.apply(this, arguments);
    };
})();