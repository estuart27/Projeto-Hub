document.getElementById("btn-preencher").addEventListener("click", async () => {
  try {
    // 1. LÊ O SEU CTRL+C (Área de transferência)
    const textoCopiado = await navigator.clipboard.readText();

    // 2. Calcula a data de ontem no formato brasileiro (DD/MM/AAAA)
    const hoje = new Date();
    const ontem = new Date(hoje);
    ontem.setDate(hoje.getDate() - 1);
    
    const dia = String(ontem.getDate()).padStart(2, '0');
    const mes = String(ontem.getMonth() + 1).padStart(2, '0');
    const ano = ontem.getFullYear();
    const dataOntemBR = `${dia}/${mes}/${ano}`; // Ex: 05/06/2026

    // 3. Pega a aba atual do Chrome
    let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // 4. Executa a função passando o texto copiado e a data
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: preencherDados,
      args: [textoCopiado, dataOntemBR]
    });

  } catch (erro) {
    console.error("Erro:", erro);
    alert("Não foi possível ler o Ctrl+C. Você copiou algo?");
  }
});

// Esta função roda DENTRO do sistema, recebendo os dados do popup
function preencherDados(numeroCopiado, dataOntem) {
  
  // Função super poderosa para forçar o preenchimento em sistemas modernos (React/Vue)
  const preencherForcado = (seletor, valor) => {
    const campo = document.querySelector(seletor);
    if (campo) {
      // Esse "hack" força o React a perceber que o valor mudou
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      if (nativeInputValueSetter) {
        nativeInputValueSetter.call(campo, valor);
      } else {
        campo.value = valor;
      }
      
      // Dispara os eventos de digitação
      campo.dispatchEvent(new Event('input', { bubbles: true }));
      campo.dispatchEvent(new Event('change', { bubbles: true }));
      campo.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }));
    } else {
      console.log("Campo não encontrado: " + seletor);
    }
  };

  // --- PREENCHENDO OS DADOS --- //
  
  // Data (tenta preencher forçado na caixa de texto do calendário)
  preencherForcado('input[placeholder="Selecionar uma data"]', dataOntem); 

  // Nome do HUB 
  preencherForcado('input[placeholder="Selecionar uma opção"]', 'Boulevard Londrina Shopping');

  // Supervisor
  preencherForcado('input[placeholder="Escreva algo"]', 'Estuart Silvestree');

  // Número do pedido (Usa a variável que veio do seu Ctrl+C)
  // Se não tiver nada copiado, ele tenta jogar vazio, mas se tiver, joga o número!
  preencherForcado('input[placeholder="Inserir um número"]', numeroCopiado);
}