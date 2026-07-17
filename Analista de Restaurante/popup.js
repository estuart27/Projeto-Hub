document.getElementById('btnIniciar').addEventListener('click', () => {
  const texto = document.getElementById('listaIds').value;
  // Separa os IDs por linha e remove espaços em branco
  const ids = texto.split('\n').map(id => id.trim()).filter(id => id !== '');

  if (ids.length === 0) {
    alert('Por favor, insira pelo menos um ID.');
    return;
  }

  // Envia os IDs para o script que vai rodar dentro da página do Jarvis
  chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
    chrome.scripting.executeScript({
      target: {tabId: tabs[0].id},
      files: ['content.js']
    }, () => {
      chrome.tabs.sendMessage(tabs[0].id, { action: "iniciar", ids: ids });
    });
  });
});