document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------
    // 1. LÓGICA DO MODO COMPLETO (INTACTO)
    // ----------------------------------------------------
    const sysDinheiro = document.getElementById('sysDinheiro');
    const sysPix = document.getElementById('sysPix');
    const sysCartao = document.getElementById('sysCartao');

    const caixaDinheiroDia = document.getElementById('caixaDinheiroDia');
    const caixaPix = document.getElementById('caixaPix');
    const caixaEnvelope = document.getElementById('caixaEnvelope');
    const caixaProximoDia = document.getElementById('caixaProximoDia');

    const sangriasList = document.getElementById('sangriasList');
    const addSangriaBtn = document.getElementById('addSangriaBtn');

    const suprimentosList = document.getElementById('suprimentosList');
    const addSuprimentoBtn = document.getElementById('addSuprimentoBtn');

    const maqCredito = document.getElementById('maqCredito');
    const maqDebito = document.getElementById('maqDebito');
    const maqPix = document.getElementById('maqPix');

    const manDinheiro = document.getElementById('manDinheiro');
    const manPix = document.getElementById('manPix');
    const manCartao = document.getElementById('manCartao');

    const diffAlertBox = document.getElementById('diffAlertBox');
    const obsText = document.getElementById('obsText');
    const psText = document.getElementById('psText');
    const sendWhatsappBtn = document.getElementById('sendWhatsapp');

    let userEditedProximoDia = false;

    function autoPreencherProximoDia() {
        if (userEditedProximoDia) return;
        const totalDia = parseFloat(caixaDinheiroDia?.value) || 0;
        const envelope = parseFloat(caixaEnvelope?.value) || 0;
        const restante = totalDia - envelope;
        if (caixaProximoDia) {
            caixaProximoDia.value = restante >= 0 ? restante.toFixed(2) : '0.00';
        }
    }

    function atualizarConferencia() {
        autoPreencherProximoDia();
        if (!diffAlertBox) return;

        const sDinheiro = parseFloat(sysDinheiro?.value) || 0;
        const sPix = parseFloat(sysPix?.value) || 0;
        const sCartao = parseFloat(sysCartao?.value) || 0;

        const cDinheiroDia = parseFloat(caixaDinheiroDia?.value) || 0;
        const cPix = parseFloat(caixaPix?.value) || 0;

        const mCredito = parseFloat(maqCredito?.value) || 0;
        const mDebito = parseFloat(maqDebito?.value) || 0;
        const mPix = parseFloat(maqPix?.value) || 0;

        const totalPixInformado = cPix + mPix;

        let diffDinheiro = manDinheiro && manDinheiro.value !== '' ? parseFloat(manDinheiro.value) : (cDinheiroDia - sDinheiro);
        let diffPix = manPix && manPix.value !== '' ? parseFloat(manPix.value) : (totalPixInformado - sPix);
        let diffCartao = manCartao && manCartao.value !== '' ? parseFloat(manCartao.value) : ((mCredito + mDebito) - sCartao);

        const temDados = sDinheiro > 0 || sPix > 0 || sCartao > 0 || cDinheiroDia > 0 || cPix > 0 || (mCredito + mDebito + mPix) > 0;

        if (!temDados) {
            diffAlertBox.className = 'diff-box neutral';
            diffAlertBox.innerHTML = 'Preencha os valores acima para calcular as diferenças de caixa.';
            return;
        }

        let statusHTML = '';
        let temDivergencia = false;

        function formatarLinha(rotulo, valor) {
            if (Math.abs(valor) < 0.01) {
                return `• ${rotulo}: Exato (R$ 0.00)<br>`;
            } else if (valor > 0) {
                temDivergencia = true;
                return `• ${rotulo}: <strong>Sobrou R$ ${valor.toFixed(2)}</strong><br>`; } else { temDivergencia = true; return `• ${rotulo}: <strong>Faltou R$ ${Math.abs(valor).toFixed(2)}</strong><br>`;
            }
        }

        statusHTML += formatarLinha('Dinheiro', diffDinheiro);
        statusHTML += formatarLinha('PIX', diffPix);
        statusHTML += formatarLinha('Cartão', diffCartao);

        if (!temDivergencia) {
            diffAlertBox.className = 'diff-box success';
            diffAlertBox.innerHTML = '✅ <strong>CAIXA OK:</strong> Nenhuma divergência detetada!<br>' + statusHTML;
        } else {
            diffAlertBox.className = 'diff-box danger';
            diffAlertBox.innerHTML = '⚠️ <strong>DIVERGÊNCIA DETETADA:</strong><br>' + statusHTML;
        }
    }

    const inputs = [sysDinheiro, sysPix, sysCartao, caixaDinheiroDia, caixaPix, caixaEnvelope, maqCredito, maqDebito, maqPix, manDinheiro, manPix, manCartao];
    inputs.forEach(input => {
        if (input) input.addEventListener('input', atualizarConferencia);
    });

    if (caixaProximoDia) {
        caixaProximoDia.addEventListener('input', () => { userEditedProximoDia = true; });
    }

    if (addSangriaBtn && sangriasList) {
        addSangriaBtn.addEventListener('click', () => {
            const div = document.createElement('div');
            div.className = 'sangria-item';
            div.innerHTML = `
                <input type="text" placeholder="Descrição / Motivo" class="sangria-desc">
                <input type="number" step="0.01" placeholder="Valor (R$)" class="sangria-val">
                <button type="button" class="remove-sangria">X</button>
            `;
            sangriasList.appendChild(div);
            div.querySelector('.remove-sangria').addEventListener('click', () => { div.remove(); atualizarConferencia(); });
            div.querySelector('.sangria-val').addEventListener('input', atualizarConferencia);
        });
    }

    if (addSuprimentoBtn && suprimentosList) {
        addSuprimentoBtn.addEventListener('click', () => {
            const div = document.createElement('div');
            div.className = 'suprimento-item';
            div.innerHTML = `
                <input type="text" placeholder="Descrição / Motivo" class="suprimento-desc">
                <input type="number" step="0.01" placeholder="Valor (R$)" class="suprimento-val">
                <button type="button" class="remove-suprimento">X</button>
            `;
            suprimentosList.appendChild(div);
            div.querySelector('.remove-suprimento').addEventListener('click', () => { div.remove(); atualizarConferencia(); });
            div.querySelector('.suprimento-val').addEventListener('input', atualizarConferencia);
        });
    }

    if (sendWhatsappBtn) {
        sendWhatsappBtn.addEventListener('click', () => {
            const sDinheiro = parseFloat(sysDinheiro?.value) || 0;
            const sPix = parseFloat(sysPix?.value) || 0;
            const sCartao = parseFloat(sysCartao?.value) || 0;

            const cDinheiroDia = parseFloat(caixaDinheiroDia?.value) || 0;
            const cPix = parseFloat(caixaPix?.value) || 0;
            const cEnvelope = parseFloat(caixaEnvelope?.value) || 0;
            const cProximoDia = parseFloat(caixaProximoDia?.value) || 0;

            let totalSangrias = 0;
            let sangriasDesc = [];
            document.querySelectorAll('.sangria-item').forEach((item, index) => {
                const desc = item.querySelector('.sangria-desc')?.value.trim() || `Sangria ${index + 1}`; const val = parseFloat(item.querySelector('.sangria-val')?.value) \vert{}\vert{} 0; if (val > 0 \vert{}\vert{} desc) { totalSangrias += val; sangriasDesc.push(`   - ${desc}: R$ ${val.toFixed(2)}`);
                }
            });

            let totalSuprimentos = 0;
            let suprimentosDesc = [];
            document.querySelectorAll('.suprimento-item').forEach((item, index) => {
                const desc = item.querySelector('.suprimento-desc')?.value.trim() || `Suprimento ${index + 1}`; const val = parseFloat(item.querySelector('.suprimento-val')?.value) \vert{}\vert{} 0; if (val > 0 \vert{}\vert{} desc) { totalSuprimentos += val; suprimentosDesc.push(`   - ${desc}: R$ ${val.toFixed(2)}`);
                }
            });

            const mCredito = parseFloat(maqCredito?.value) || 0;
            const mDebito = parseFloat(maqDebito?.value) || 0;
            const mPix = parseFloat(maqPix?.value) || 0;
            const totalPixInf = cPix + mPix;

            const diffDinheiro = manDinheiro && manDinheiro.value !== '' ? parseFloat(manDinheiro.value) : (cDinheiroDia - sDinheiro);
            const diffPix = manPix && manPix.value !== '' ? parseFloat(manPix.value) : (totalPixInf - sPix);
            const diffCartao = manCartao && manCartao.value !== '' ? parseFloat(manCartao.value) : ((mCredito + mDebito) - sCartao);

            let mensagem = `*XKMIX - FECHAMENTO DE CAIXA (PDP)*\n`;
            mensagem += `📅 *Data
