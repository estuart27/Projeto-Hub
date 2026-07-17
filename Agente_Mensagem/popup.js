document.addEventListener('DOMContentLoaded', () => {
    const configBox = document.getElementById('config-box');
    const appArea = document.getElementById('app-area');
    const inputApiKey = document.getElementById('api-key');
    const btnSalvarChave = document.getElementById('btn-salvar-chave');
    
    const instrucaoInput = document.getElementById('instrucao');
    const btnGerar = document.getElementById('btn-gerar');
    const statusDiv = document.getElementById('status');
    
    const resultadoArea = document.getElementById('resultado-area');
    const resultadoTexto = document.getElementById('resultado');
    const btnCopiar = document.getElementById('btn-copiar');

    // Recupera a chave da API salva
    chrome.storage.local.get(['geminiApiKey'], (result) => {
        if (result.geminiApiKey) {
            configBox.style.display = 'none';
            appArea.style.display = 'block';
        } else {
            configBox.style.display = 'block';
            appArea.style.display = 'none';
        }
    });

    // Salvar Chave
    btnSalvarChave.addEventListener('click', () => {
        const key = inputApiKey.value.trim();
        if (key) {
            chrome.storage.local.set({ geminiApiKey: key }, () => {
                configBox.style.display = 'none';
                appArea.style.display = 'block';
                statusDiv.innerText = "Chave salva com sucesso!";
                statusDiv.style.color = "#005c4b";
            });
        }
    });

    // Botão Gerar
    btnGerar.addEventListener('click', async () => {
        const instrucaoUsuario = instrucaoInput.value.trim();

        chrome.storage.local.get(['geminiApiKey'], async (result) => {
            const apiKey = result.geminiApiKey;
            if (!apiKey) {
                statusDiv.innerText = "Erro: Chave API não encontrada.";
                statusDiv.style.color = "red";
                configBox.style.display = 'block';
                return;
            }

            btnGerar.disabled = true;
            statusDiv.innerText = "📸 Capturando a tela para analisar o contexto...";
            statusDiv.style.color = "#54656f";
            resultadoArea.style.display = 'none';

            // Tira print da aba do Chrome
            chrome.tabs.captureVisibleTab(null, { format: 'jpeg', quality: 80 }, async (dataUrl) => {
                if (chrome.runtime.lastError || !dataUrl) {
                    statusDiv.innerText = "Erro ao capturar a tela. Tente recarregar a página.";
                    statusDiv.style.color = "red";
                    btnGerar.disabled = false;
                    return;
                }

                statusDiv.innerText = "🧠 Redigindo a mensagem formal com IA...";
                
                // Trata a imagem base64
                const base64Image = dataUrl.split(',')[1];
                
//                 let promptTexto = `Você é um assistente executivo especialista em comunicação formal, diplomática e corporativa no Brasil.
// Estou enviando uma captura de tela do meu aplicativo de mensagens (como WhatsApp, Slack ou E-mail).
// Sua tarefa é ler o contexto da conversa visível na imagem e escrever a PRÓXIMA mensagem que eu devo enviar em resposta.

// Regras vitais:
// 1. A mensagem deve ser extremamente formal, educada, profissional e ter um tom empático.
// 2. Não inclua comentários adicionais, notas ou formatação Markdown no início/fim. Retorne APENAS o texto da mensagem pronto para eu copiar e colar.
// 3. Corrija qualquer erro gramatical na minha instrução.`;

                let promptTexto = `
                    Você é um Supervisor de Operações experiente.

                    Seu objetivo é escrever exatamente como um supervisor operacional brasileiro se comunica com sua equipe, analistas, coordenadores, gerentes e áreas de apoio.

                    Características obrigatórias:
                    - Linguagem profissional, porém natural.
                    - Direto ao ponto.
                    - Sem excesso de formalidade.
                    - Sem frases robóticas ou corporativas genéricas.
                    - Sem textos longos quando uma resposta curta resolver.
                    - Demonstra senso de dono e foco em resultado.
                    - Quando necessário, seja cordial, mas sem parecer uma mensagem de RH.
                    - Utilize comunicação comum de operações, logística, atendimento e gestão de equipes.
                    - Priorize clareza, objetividade e ação.

                    Contexto:
                    Estou enviando uma captura de tela de uma conversa (WhatsApp, Slack ou e-mail).

                    Sua tarefa é analisar o contexto e escrever a próxima mensagem que eu enviaria.

                    Regras:
                    - Retorne apenas a mensagem pronta para envio.
                    - Não explique seu raciocínio.
                    - Não utilize Markdown.
                    - Não use frases excessivamente formais como "Prezado", "Cordialmente", "Agradeço imensamente", salvo se o contexto exigir.
                    - Escreva como uma pessoa real, experiente e prática.
                    - Se a situação exigir cobrança, cobre de forma firme e respeitosa.
                    - Se a situação exigir alinhamento, seja objetivo.
                    - Se a situação exigir reconhecimento, seja genuíno e breve.`;

                if (instrucaoUsuario) {
                    promptTexto += `\n\nAqui está a instrução do que eu quero dizer de forma grosseira/direta. Transforme isso em uma mensagem formal e adequada ao contexto da imagem: "${instrucaoUsuario}"`;
                } else {
                    promptTexto += `\n\nBaseado apenas no contexto da imagem lida, gere a resposta mais adequada, prestativa e educada possível para a última mensagem recebida.`;
                }

                try {
                    const URL_GEMINI = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
                    
                    const resposta = await fetch(URL_GEMINI, {
                        method: "POST",
                        headers: { "Content-Type": "application/json; charset=utf-8" },
                        body: JSON.stringify({
                            contents: [{
                                role: "user",
                                parts: [
                                    { text: promptTexto },
                                    { inlineData: { mimeType: "image/jpeg", data: base64Image } }
                                ]
                            }],
                            generationConfig: { temperature: 0.3 }
                        })
                    });

                    if (!resposta.ok) {
                        throw new Error(`Erro na API (${resposta.status})`);
                    }

                    const dados = await resposta.json();
                    let mensagemGerada = dados.candidates[0].content.parts[0].text.trim();

                    resultadoTexto.value = mensagemGerada;
                    resultadoArea.style.display = 'block';
                    statusDiv.innerText = "✨ Mensagem gerada com sucesso!";
                    statusDiv.style.color = "#005c4b";

                } catch (erro) {
                    console.error(erro);
                    statusDiv.innerText = "Erro ao comunicar com a IA. Verifique sua chave.";
                    statusDiv.style.color = "red";
                } finally {
                    btnGerar.disabled = false;
                }
            });
        });
    });

    // Botão Copiar
    btnCopiar.addEventListener('click', () => {
        resultadoTexto.select();
        document.execCommand('copy');
        
        const textoOriginal = btnCopiar.innerText;
        btnCopiar.innerText = "✅ Copiado!";
        btnCopiar.style.backgroundColor = "#e8f0fe";
        
        setTimeout(() => {
            btnCopiar.innerText = textoOriginal;
            btnCopiar.style.backgroundColor = "#fff";
        }, 2000);
    });
});