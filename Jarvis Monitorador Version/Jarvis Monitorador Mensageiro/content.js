console.log("Extensão de Cronômetro do Hub Iniciada!");

// Controles de tempo para os bipes
let ultimoBipeUrgente = 0;
let ultimoBipeAviso = 0;

// Função 1: Som de Aviso (Um bipe simples aos 4 min)
function tocarBipeAviso() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine"; 
        osc.frequency.setValueAtTime(600, ctx.currentTime); 
        gain.gain.setValueAtTime(0.1, ctx.currentTime); 
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
    } catch(e) {}
}

// Função 2: Som Bem Chato (Sirene aos 5+ min)
function tocarAlarmeChato() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        
        osc1.type = "sawtooth"; // Som rascante
        osc2.type = "square";   // Som de buzina
        
        // Frequências oscilantes para irritar
        osc1.frequency.setValueAtTime(800, ctx.currentTime);
        osc1.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.5);
        osc2.frequency.setValueAtTime(850, ctx.currentTime);
        
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        
        osc1.start();
        osc2.start();
        osc1.stop(ctx.currentTime + 0.6);
        osc2.stop(ctx.currentTime + 0.6);
    } catch(e) {}
}

// Procura o número do pedido no clique
function buscarIdProximo(elemento) {
    let atual = elemento;
    for(let i = 0; i < 5; i++) {
        if(!atual) break;
        atual = atual.parentElement;
        const spans = atual.querySelectorAll('span');
        for (let span of spans) {
            const texto = span.innerText.trim();
            if (/^\d{4,6}$/.test(texto)) return texto;
        }
    }
    return null;
}

// Monitor de Cliques (Salva/Apaga os tempos no LocalStorage)
document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;

    const textoBotao = btn.innerText.trim().toLowerCase();

    // Quando Coletar
    if (textoBotao === 'coletar') {
        const idPedido = buscarIdProximo(btn);
        if (idPedido) localStorage.setItem(`tempo_coleta_${idPedido}`, Date.now());
    }

    // Quando Entregar
    if (textoBotao === 'entregar') {
        const idPedido = buscarIdProximo(btn);
        if (idPedido) localStorage.removeItem(`tempo_coleta_${idPedido}`);
    }

    // Quando Entregar Tudo
    if (textoBotao.includes('entregar tudo')) {
        Object.keys(localStorage).forEach(key => {
            if (key.startsWith('tempo_coleta_')) localStorage.removeItem(key);
        });
    }
});

// Motor do Cronômetro
function atualizarCronometros() {
    let statusGeral = "normal"; // normal | aviso (4) | critico (5+)

    // 1. Analisa TODOS os pedidos salvos na memória
    Object.keys(localStorage).forEach(key => {
        if (key.startsWith('tempo_coleta_')) {
            const tempoInicio = parseInt(localStorage.getItem(key));
            const msPassados = Date.now() - tempoInicio;
            const minutos = Math.floor(msPassados / 60000);

            if (minutos >= 5) statusGeral = "critico";
            else if (minutos === 4 && statusGeral !== "critico") statusGeral = "aviso";
        }
    });

    // 2. Lógica dos Áudios Globais
    if (statusGeral === "critico") {
        // Passou de 5 min: Dispara o alarme a cada 60.000 ms (1 minuto exato)
        if (Date.now() - ultimoBipeUrgente >= 60000) {
            tocarAlarmeChato();
            ultimoBipeUrgente = Date.now();
        }
    } else if (statusGeral === "aviso") {
        // Exatamente no minuto 4: Dispara o bipe simples a cada 60s 
        // (na prática toca 1 vez, porque logo vira minuto 5)
        if (Date.now() - ultimoBipeAviso >= 60000) {
            tocarBipeAviso();
            ultimoBipeAviso = Date.now();
        }
    }

    // 3. Renderiza o cronômetro visual se estiver na aba "Minhas Coletas"
    const containerAba = document.querySelector('div[label="Minhas Coletas"]');
    if (!containerAba) return;

    const linhasPedidos = containerAba.querySelectorAll('div[class*="gsbGCF"]');
    
    linhasPedidos.forEach(linha => {
        const spans = linha.querySelectorAll('span');
        let pedidoId = null;
        
        for (let span of spans) {
            const texto = span.innerText.trim();
            if (/^\d{4,6}$/.test(texto)) {
                pedidoId = texto;
                break;
            }
        }

        if (!pedidoId) return;

        const chaveStorage = `tempo_coleta_${pedidoId}`;
        let tempoInicio = localStorage.getItem(chaveStorage);

        if (!tempoInicio) {
            tempoInicio = Date.now();
            localStorage.setItem(chaveStorage, tempoInicio);
        }

        const msPassados = Date.now() - parseInt(tempoInicio);
        const segundosPassados = Math.floor(msPassados / 1000);
        const minutos = Math.floor(segundosPassados / 60);
        const segundos = segundosPassados % 60;
        const tempoFormatado = `${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}`;

        let visorCronometro = linha.querySelector('.meu-cronometro-hub');
        
        if (!visorCronometro) {
            visorCronometro = document.createElement('div');
            visorCronometro.className = 'meu-cronometro-hub';
            visorCronometro.style.fontWeight = 'bold';
            visorCronometro.style.fontSize = '15px';
            visorCronometro.style.padding = '4px 8px';
            visorCronometro.style.borderRadius = '5px';
            visorCronometro.style.marginRight = '12px';
            visorCronometro.style.display = 'flex';
            visorCronometro.style.alignItems = 'center';
            
            const botaoEntregar = linha.querySelector('button');
            if (botaoEntregar) {
                linha.insertBefore(visorCronometro, botaoEntregar);
            } else {
                linha.appendChild(visorCronometro);
            }
        }

        visorCronometro.innerText = `⏱ ${tempoFormatado}`;

        if (minutos >= 4 && minutos < 5) {
            visorCronometro.style.backgroundColor = '#ffcc00';
            visorCronometro.style.color = '#000';
        } else if (minutos >= 5) {
            visorCronometro.style.backgroundColor = '#ff4444';
            visorCronometro.style.color = '#fff';
            // Efeito visual piscante no vermelho
            visorCronometro.style.opacity = (segundos % 2 === 0) ? '1' : '0.7'; 
        } else {
            visorCronometro.style.backgroundColor = '#f0f0f0';
            visorCronometro.style.color = '#333';
            visorCronometro.style.opacity = '1';
        }
    });
}

// Inicia o motor
setInterval(atualizarCronometros, 1000);