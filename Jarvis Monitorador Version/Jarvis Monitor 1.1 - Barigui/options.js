document.getElementById('save').onclick = () => {
    const key = document.getElementById('apiKey').value;
    const prompt = document.getElementById('systemPrompt').value;

    chrome.storage.local.set({
        jarvisApiKey: key,
        jarvisPrompt: prompt
    }, () => {
        alert('Configurações salvas com sucesso!');
    });
};

// Carregar valores atuais ao abrir
chrome.storage.local.get(['jarvisApiKey', 'jarvisPrompt'], (res) => {
    if (res.jarvisApiKey) document.getElementById('apiKey').value = res.jarvisApiKey;
    if (res.jarvisPrompt) document.getElementById('systemPrompt').value = res.jarvisPrompt;
});