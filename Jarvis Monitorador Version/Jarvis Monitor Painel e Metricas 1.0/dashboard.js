// dashboard.js
document.getElementById('data-hoje').innerText = new Date().toLocaleDateString('pt-BR');

function formatarTempo(ms) {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    return `${mins}m ${secs}s`;
}

function desenharGraficoDonut(elementId, noPrazo, atrasados, labelPrazo, labelAtrasado) {
    const total = noPrazo + atrasados;
    const container = document.getElementById(elementId);
    
    if (total === 0) {
        container.innerHTML = `<div style="width:160px; height:160px; border-radius:50%; background:#334155; display:flex; align-items:center; justify-content:center; border: 8px solid #1e293b;"><span style="color:#94a3b8; font-size:13px; font-weight:bold;">Aguardando...</span></div>`;
        return;
    }
    const pctPrazo = Math.round((noPrazo / total) * 100);
    container.innerHTML = `
        <div style="display:flex; flex-direction:column; align-items:center;">
            <div style="width:160px; height:160px; border-radius:50%; background: conic-gradient(#22c55e 0% ${pctPrazo}%, #ef4444 ${pctPrazo}% 100%); position:relative; box-shadow: 0 4px 15px rgba(0,0,0,0.4);">
                <div style="position:absolute; top:50%; left:50%; transform:translate(-50%, -50%); width:110px; height:110px; background:#1e293b; border-radius:50%; display:flex; align-items:center; justify-content:center; flex-direction:column;">
                    <span style="font-size:28px; font-weight:900; color:#fff;">${pctPrazo}%</span>
                    <span style="font-size:11px; color:#22c55e; font-weight:bold;">NO PRAZO</span>
                </div>
            </div>
            <div style="margin-top:15px; display:flex; gap:20px; font-size:13px; color:#e2e8f0; font-weight:600;">
                <div style="display:flex; align-items:center; gap:6px;"><span style="display:block;width:12px;height:12px;background:#22c55e;border-radius:3px;"></span> ${labelPrazo}: ${noPrazo}</div>
                <div style="display:flex; align-items:center; gap:6px;"><span style="display:block;width:12px;height:12px;background:#ef4444;border-radius:3px;"></span> ${labelAtrasado}: ${atrasados}</div>
            </div>
        </div>
    `;
}

async function atualizarPainel() {
    const dateStr = new Date().toISOString().split('T')[0];
    
    const keyMc = `jarvis_stats_mc_${dateStr}`;
    const keyTrm5 = `jarvis_stats_trm5_${dateStr}`;
    const keyScrape = `jarvis_stats_scrape_${dateStr}`;
    
    const dados = await chrome.storage.local.get([keyMc, keyTrm5, keyScrape, 'jarvis_mc_ativos']);
    
    const statsMc = dados[keyMc] || { noPrazo: 0, atrasados: 0, historico: [] };
    const statsTrm5 = dados[keyTrm5] || { noPrazo: 0, atrasados: 0, historicoTempos: [], gargalosLojas: {} };
    const statsScrape = dados[keyScrape] || { prontos: 0 };
    
    const historicoMc = statsMc.historico || []; 
    const ativosMc = dados['jarvis_mc_ativos'] || {};
    const gargalosLojasDoDia = statsTrm5.gargalosLojas || {}; // Puxando o histórico cumulativo de 24h

    // 1. ATUALIZA KPIs
    const kpiRaspagem = document.getElementById('kpi-raspagem');
    if (kpiRaspagem) kpiRaspagem.innerText = statsScrape.prontos || 0;
    
    const mediaMc = historicoMc.length > 0 ? Math.round(historicoMc.reduce((acc, curr) => acc + curr.minutosEsperados, 0) / historicoMc.length) : 0;
    const kpiMediaMc = document.getElementById('kpi-media-mc');
    if (kpiMediaMc) kpiMediaMc.innerText = `${mediaMc} min`;

    const temposTrm5Brutos = statsTrm5.historicoTempos || [];
    const temposTrm5Validos = temposTrm5Brutos.filter(t => t >= 0 && t <= 60);
    const mediaTrm5 = temposTrm5Validos.length > 0 ? Math.round(temposTrm5Validos.reduce((acc, curr) => acc + curr, 0) / temposTrm5Validos.length) : 0;
    const kpiMediaTrm5 = document.getElementById('kpi-media-trm5');
    if (kpiMediaTrm5) kpiMediaTrm5.innerText = `${mediaTrm5} min`;

    const totalMcColetado = statsMc.noPrazo + statsMc.atrasados;
    const mcDigital = document.getElementById('mc-total-digital');
    if (mcDigital) mcDigital.innerText = totalMcColetado;

    // 2. DESENHA GRÁFICOS
    desenharGraficoDonut('chartMc', statsMc.noPrazo, statsMc.atrasados, '<15m', '>15m');
    desenharGraficoDonut('chartTrm5', statsTrm5.noPrazo, statsTrm5.atrasados, '<5m', '>5m');

    // 3. TABELA DE ESPERANDO NO BALCÃO (MC)
    const tabAtivos = document.getElementById('table-ativos');
    if (tabAtivos) {
        tabAtivos.innerHTML = '<tr><th>Pedido</th><th>Entregador</th><th>Espera</th></tr>';
        let countAtivos = 0;
        for (const [id, info] of Object.entries(ativosMc)) {
            countAtivos++;
            const agora = Date.now();
            let badgeHtml = '';
            if (agora < info.startTime) {
                badgeHtml = `<span class="timer-badge" style="background: rgba(148,163,184,0.1); color: #94a3b8; border: 1px solid #475569;">🚚 A caminho...</span>`;
            } else {
                const tempoMs = agora - info.startTime;
                const classe = tempoMs > 900000 ? 'alert' : 'wait'; 
                badgeHtml = `<span class="timer-badge ${classe}">${formatarTempo(tempoMs)}</span>`;
            }
            tabAtivos.innerHTML += `<tr><td><strong>#${id}</strong></td><td style="max-width: 140px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${info.entregador}">${info.entregador}</td><td>${badgeHtml}</td></tr>`;
        }
        const badgeAtivos = document.getElementById('count-ativos');
        if (badgeAtivos) badgeAtivos.innerText = countAtivos;
    }

    // 4. EXIBIÇÃO DA MEMÓRIA DO DIA DE GARGALOS POR LOJA (TRM5 > 5 min)
    const divGargalos = document.getElementById('trm5-gargalos-lista');
    if (divGargalos) {
        const chavesGargalo = Object.entries(gargalosLojasDoDia);
        
        if (chavesGargalo.length === 0) {
            divGargalos.innerHTML = `<div style="grid-column: 1 / -1; color: #4ade80; font-weight: 600; font-size: 14px; background: rgba(34,197,94,0.1); padding: 12px; border-radius: 8px; border: 1px solid rgba(34,197,94,0.2); text-align: center;">✅ Nenhum gargalo de descida computado hoje. Operação 100% fluida!</div>`;
        } else {
            divGargalos.innerHTML = '';
            // Organiza do maior número de estouros para o menor
            chavesGargalo.sort((a,b) => b[1] - a[1]).forEach(([loja, qtd]) => {
                divGargalos.innerHTML += `
                    <div style="background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.2); border-radius: 10px; padding: 12px 18px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 6px rgba(0,0,0,0.15);">
                        <span style="font-weight: 600; color: #f8fafc; font-size: 14px; max-width: 65%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${loja}">${loja}</span>
                        <span class="timer-badge alert" style="font-size: 12px; padding: 4px 12px; animation: none;">⚠️ ${qtd} estouro${qtd > 1 ? 's' : ''} no dia</span>
                    </div>
                `;
            });
        }
    }

    // 5. TABELAS DE HISTÓRICO (DENTRO E FORA DO PRAZO MC)
    const tabRapidas = document.getElementById('table-rapidas');
    const tabLentas = document.getElementById('table-lentas');
    if (tabRapidas && tabLentas) {
        tabRapidas.innerHTML = '<tr><th>Pedido</th><th>Entregador</th><th>Tempo</th><th>Hora</th></tr>';
        tabLentas.innerHTML = '<tr><th>Pedido</th><th>Entregador</th><th>Tempo</th><th>Hora</th></tr>';

        historicoMc.slice().reverse().forEach(reg => {
            const isAtrasado = reg.minutosEsperados >= 15;
            const linha = `<tr><td><strong>#${reg.id}</strong></td><td style="max-width: 100px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${reg.entregador}">${reg.entregador}</td><td><span class="timer-badge ${isAtrasado ? 'alert' : 'ok'}">${Math.round(reg.minutosEsperados)}m</span></td><td style="color:#64748b;">${reg.horaColeta}</td></tr>`;
            if (isAtrasado) tabLentas.innerHTML += linha; else tabRapidas.innerHTML += linha;
        });
    }
}

setInterval(atualizarPainel, 1000);
atualizarPainel();