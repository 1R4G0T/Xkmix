// Chaves de Armazenamento no LocalStorage
const STORAGE_KEY = "xkmix_estoque_anterior";
const STORAGE_CUSTOM_KEY = "xkmix_estoque_custom_v4";
const STORAGE_SORVETES_KEY = "xkmix_estoque_sorvetes_v1";
const STORAGE_FREEZERS_KEY = "xkmix_freezers_sorvetes_v2";
const STORAGE_ABAS_KEY = "xkmix_abas_colapsaveis_v1";

let estadoFreezers = null;
let modoAtual = "geral";

document.addEventListener("DOMContentLoaded", () => {
    const btnWhatsapp = document.getElementById("btnWhatsapp");
    const btnSalvar = document.getElementById("btnSalvar");
    const btnLimpar = document.getElementById("btnLimpar");
    const btnCarregarHistorico = document.getElementById("btnCarregarHistorico");

    const btnModoGeral = document.getElementById("btnModoGeral");
    const btnModoSorvete = document.getElementById("btnModoSorvete");

    const btnCriarFreezer = document.getElementById("btn-criar-freezer");
    const novoFreezerNome = document.getElementById("novo-freezer-nome");
    const filtroSorvete = document.getElementById("filtro-sorvete");
    const btnToggleSecaoSorvetes = document.getElementById("btn-toggle-secao-sorvetes");

    estadoFreezers = carregarEstadoFreezers();

    // Alternância entre Estoque Geral e Estoque de Sorvete
    if (btnModoGeral) {
        btnModoGeral.addEventListener("click", () => trocarModoEstoque("geral"));
    }
    if (btnModoSorvete) {
        btnModoSorvete.addEventListener("click", () => trocarModoEstoque("sorvete"));
    }

    // Botões Esconder / Mostrar em todas as abas e sub-abas do Estoque Geral
    configurarBotoesEsconder();

    // Renderiza os itens customizados e freezers de sorvetes ao iniciar
    renderizarItensCustomizados();
    atualizarBotaoSecaoSorvetes();
    renderizarFreezers();
    renderizarResumoSorvetes();
    trocarModoEstoque(modoAtual);

    // Carrega o histórico anterior registrado no painel superior
    carregarHistoricoAnterior();

    if (btnToggleSecaoSorvetes) {
        btnToggleSecaoSorvetes.addEventListener("click", alternarSecaoSorvetes);
    }

    if (btnCriarFreezer) {
        btnCriarFreezer.addEventListener("click", criarFreezer);
    }

    if (novoFreezerNome) {
        novoFreezerNome.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                criarFreezer();
            }
        });
    }

    if (filtroSorvete) {
        filtroSorvete.addEventListener("input", renderizarResumoSorvetes);
    }

    // Evento para preencher o formulário com a contagem anterior
    if (btnCarregarHistorico) {
        btnCarregarHistorico.addEventListener("click", recarregarHistoricoParaFormulario);
    }

    // Evento de Enviar WhatsApp
    btnWhatsapp.addEventListener("click", () => {
        const dados = capturarDadosFormulario();

        if (dados.length === 0) {
            alert("Preencha ao menos um item do estoque antes de enviar!");
            return;
        }

        salvarNoHistorico(dados);
        const mensagem = gerarMensagemWhatsApp(dados);
        const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(mensagem)}`;

        window.open(url, "_blank");
    });

    // Evento de Apenas Salvar
    btnSalvar.addEventListener("click", () => {
        const dados = capturarDadosFormulario();

        if (dados.length === 0) {
            alert("Preencha ao menos um item do estoque para salvar!");
            return;
        }

        salvarNoHistorico(dados);
        alert("Contagem salva com sucesso no histórico anterior!");
    });

    // Evento de Limpar Formulário
    btnLimpar.addEventListener("click", () => {
        if (confirm("Deseja realmente limpar todos os campos da contagem atual?")) {
            limparFormulario();
        }
    });
});

/* --- DIVISÃO PRINCIPAL: ESTOQUE GERAL vs ESTOQUE DE SORVETE --- */
function trocarModoEstoque(modo) {
    modoAtual = modo === "sorvete" ? "sorvete" : "geral";

    const areaGeral = document.getElementById("areaEstoqueGeral");
    const areaSorvete = document.getElementById("areaEstoqueSorvete");
    const btnGeral = document.getElementById("btnModoGeral");
    const btnSorvete = document.getElementById("btnModoSorvete");

    if (areaGeral) {
        areaGeral.style.display = modoAtual === "geral" ? "block" : "none";
    }
    if (areaSorvete) {
        areaSorvete.style.display = modoAtual === "sorvete" ? "block" : "none";
    }
    if (btnGeral) {
        btnGeral.classList.toggle("tab-btn-active", modoAtual === "geral");
    }
    if (btnSorvete) {
        btnSorvete.classList.toggle("tab-btn-active", modoAtual === "sorvete");
    }
}

/* --- BOTÃO ESCONDER / MOSTRAR EM TODAS AS ABAS --- */
function obterEstadoAbas() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_ABAS_KEY) || "{}");
    } catch (e) {
        return {};
    }
}

function salvarEstadoAbas(mapaAbas) {
    localStorage.setItem(STORAGE_ABAS_KEY, JSON.stringify(mapaAbas));
}

function aplicarEstadoVisualAba(botao, alvo, aberta) {
    if (!botao || !alvo) return;
    alvo.style.display = aberta ? "block" : "none";
    botao.textContent = aberta ? "Esconder" : "Mostrar";
    botao.classList.toggle("tab-btn-active", aberta);
}

function configurarBotoesEsconder() {
    const estadoAbas = obterEstadoAbas();
    const botoes = document.querySelectorAll(".toggle-aba-btn[data-target]");

    botoes.forEach(btn => {
        const targetId = btn.getAttribute("data-target");
        const alvo = document.getElementById(targetId);
        if (!alvo) return;

        const aberta = estadoAbas[targetId] !== false;
        aplicarEstadoVisualAba(btn, alvo, aberta);

        btn.addEventListener("click", () => {
            const novoEstado = alvo.style.display === "none";
            aplicarEstadoVisualAba(btn, alvo, novoEstado);
            const atual = obterEstadoAbas();
            atual[targetId] = novoEstado;
            salvarEstadoAbas(atual);
        });
    });
}

/* --- GERENCIAMENTO DE FREEZERS E SORVETES (ORGANIZAÇÃO + LOCALIZAÇÃO) --- */
function freezersPadrao() {
    let itensIniciais = [];
    try {
        const legados = JSON.parse(localStorage.getItem(STORAGE_SORVETES_KEY) || "[]");
        if (Array.isArray(legados) && legados.length > 0) {
            itensIniciais = legados.map((sabor, idx) => ({
                id: `legado_${idx}_${Date.now()}`,
                sabor: String(sabor).replace(/^sorvete (de )?/i, "").trim(),
                quantidade: 0
            }));
        }
    } catch (e) {
        itensIniciais = [];
    }

    return {
        secaoAberta: true,
        freezers: [
            {
                id: "freezer_1",
                nome: "Freezer 1",
                aberto: true,
                itens: itensIniciais
            }
        ]
    };
}

function carregarEstadoFreezers() {
    try {
        const salvo = localStorage.getItem(STORAGE_FREEZERS_KEY);
        if (!salvo) return freezersPadrao();
        const parsed = JSON.parse(salvo);
        if (!parsed || !Array.isArray(parsed.freezers) || parsed.freezers.length === 0) {
            return freezersPadrao();
        }
        if (typeof parsed.secaoAberta !== "boolean") {
            parsed.secaoAberta = true;
        }
        return parsed;
    } catch (e) {
        return freezersPadrao();
    }
}

function salvarEstadoFreezers(freezerIdFeedback = null) {
    if (!estadoFreezers) return;
    localStorage.setItem(STORAGE_FREEZERS_KEY, JSON.stringify(estadoFreezers));
    renderizarResumoSorvetes();

    if (freezerIdFeedback) {
        const badge = document.getElementById(`status-freezer-${freezerIdFeedback}`);
        if (badge) {
            badge.textContent = "✅ Salvo!";
            setTimeout(() => {
                badge.textContent = "";
            }, 1800);
        }
    }
}

function atualizarBotaoSecaoSorvetes() {
    const btn = document.getElementById("btn-toggle-secao-sorvetes");
    const conteudo = document.getElementById("sorvetes-conteudo-colapsavel");
    if (!btn || !conteudo || !estadoFreezers) return;

    const aberta = estadoFreezers.secaoAberta !== false;
    conteudo.style.display = aberta ? "block" : "none";
    btn.textContent = aberta ? "Esconder" : "Mostrar";
    btn.classList.toggle("tab-btn-active", aberta);
}

function alternarSecaoSorvetes() {
    if (!estadoFreezers) return;
    estadoFreezers.secaoAberta = !(estadoFreezers.secaoAberta !== false);
    salvarEstadoFreezers();
    atualizarBotaoSecaoSorvetes();
}

function criarFreezer() {
    const inputNome = document.getElementById("novo-freezer-nome");
    const nomeDigitado = (inputNome?.value || "").trim();
    const proximoNum = estadoFreezers.freezers.length + 1;
    const nomeFinal = nomeDigitado || `Freezer ${proximoNum}`;

    const novoId = `freezer_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    estadoFreezers.secaoAberta = true;
    estadoFreezers.freezers.push({
        id: novoId,
        nome: nomeFinal,
        aberto: true,
        itens: []
    });

    if (inputNome) inputNome.value = "";
    salvarEstadoFreezers();
    atualizarBotaoSecaoSorvetes();
    renderizarFreezers();
    document.getElementById(`novo-sabor-${novoId}`)?.focus();
}

function alternarFreezer(freezerId) {
    const f = estadoFreezers.freezers.find(item => item.id === freezerId);
    if (!f) return;
    f.aberto = !f.aberto;
    salvarEstadoFreezers();
    renderizarFreezers();
}

function adicionarSorveteNoFreezer(freezerId, saborInput, qtdInput) {
    const f = estadoFreezers.freezers.find(item => item.id === freezerId);
    if (!f) return;

    const saborBruto = (saborInput?.value || "").trim();
    const saborLimpo = saborBruto.replace(/^sorvete (de )?/i, "").trim();
    const qtd = Math.max(0, parseInt(qtdInput?.value, 10) || 0);

    if (!saborLimpo) {
        alert("Digite o sabor do sorvete!");
        saborInput?.focus();
        return;
    }

    const existente = f.itens.find(i => i.sabor.toLowerCase() === saborLimpo.toLowerCase());
    if (existente) {
        existente.quantidade += qtd > 0 ? qtd : 1;
    } else {
        f.itens.push({
            id: `sorv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            sabor: saborLimpo,
            quantidade: qtd > 0 ? qtd : 1
        });
    }

    f.aberto = true;
    if (saborInput) saborInput.value = "";
    if (qtdInput) qtdInput.value = "";
    salvarEstadoFreezers(freezerId);
    renderizarFreezers();
    document.getElementById(`novo-sabor-${freezerId}`)?.focus();
}

function atualizarQtdSorveteFreezer(freezerId, itemId, novaQtd) {
    const f = estadoFreezers.freezers.find(item => item.id === freezerId);
    if (!f) return;
    const item = f.itens.find(i => i.id === itemId);
    if (!item) return;
    item.quantidade = Math.max(0, parseInt(novaQtd, 10) || 0);
    salvarEstadoFreezers();
}

function removerSorveteUnicoFreezer(freezerId, itemId) {
    const f = estadoFreezers.freezers.find(item => item.id === freezerId);
    if (!f) return;
    f.itens = f.itens.filter(i => i.id !== itemId);
    salvarEstadoFreezers(freezerId);
    renderizarFreezers();
}

function apagarSorvetesDoFreezer(freezerId) {
    const f = estadoFreezers.freezers.find(item => item.id === freezerId);
    if (!f) return;
    if (confirm(`Deseja apagar todos os sorvetes apenas do "${f.nome}"?`)) {
        f.itens = [];
        salvarEstadoFreezers(freezerId);
        renderizarFreezers();
    }
}

function renderizarFreezers() {
    const container = document.getElementById("freezers-container");
    if (!container || !estadoFreezers) return;

    container.innerHTML = "";

    estadoFreezers.freezers.forEach(freezer => {
        const totalUnidades = freezer.itens.reduce((acc, it) => acc + (parseInt(it.quantidade, 10) || 0), 0);

        const box = document.createElement("div");
        box.className = "freezer-card";

        // Cabeçalho clicável para abrir/esconder + botão explícito à direita
        const header = document.createElement("div");
        header.className = "freezer-header";

        const infoLeft = document.createElement("div");
        infoLeft.className = "freezer-title-group";
        infoLeft.innerHTML = `
            <span class="freezer-name">${freezer.aberto ? "▼" : "▶"} ${freezer.nome}</span>
            <span class="freezer-meta">(${freezer.itens.length} sabor(es) • ${totalUnidades} un.)</span>
            <span id="status-freezer-${freezer.id}" class="freezer-saved-badge"></span>
        `;

        const btnToggle = document.createElement("button");
        btnToggle.type = "button";
        btnToggle.className = `toggle-aba-btn ${freezer.aberto ? "tab-btn-active" : ""}`;
        btnToggle.textContent = freezer.aberto ? "Esconder" : "Mostrar";
        btnToggle.addEventListener("click", (e) => {
            e.stopPropagation();
            alternarFreezer(freezer.id);
        });

        header.appendChild(infoLeft);
        header.appendChild(btnToggle);
        header.addEventListener("click", () => alternarFreezer(freezer.id));
        box.appendChild(header);

        // Corpo do freezer
        const body = document.createElement("div");
        body.className = "freezer-body";
        body.style.display = freezer.aberto ? "block" : "none";

        // Linha para adicionar sabor + quantidade dentro deste freezer
        const addBar = document.createElement("div");
        addBar.className = "freezer-add-row";

        const inputSabor = document.createElement("input");
        inputSabor.type = "text";
        inputSabor.id = `novo-sabor-${freezer.id}`;
        inputSabor.className = "freezer-sabor-input";
        inputSabor.placeholder = "Sabor (ex: Sorvete de chocolate)...";

        const inputQtd = document.createElement("input");
        inputQtd.type = "number";
        inputQtd.min = "1";
        inputQtd.className = "freezer-qtd-input";
        inputQtd.placeholder = "Qtd";

        const btnAdd = document.createElement("button");
        btnAdd.type = "button";
        btnAdd.className = "btn-add-item";
        btnAdd.textContent = "+ Adicionar Sabor";
        btnAdd.addEventListener("click", () => adicionarSorveteNoFreezer(freezer.id, inputSabor, inputQtd));

        inputSabor.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                adicionarSorveteNoFreezer(freezer.id, inputSabor, inputQtd);
            }
        });

        addBar.appendChild(inputSabor);
        addBar.appendChild(inputQtd);
        addBar.appendChild(btnAdd);
        body.appendChild(addBar);

        // Lista de sorvetes deste freezer
        const lista = document.createElement("div");
        lista.className = "freezer-items-list";

        if (freezer.itens.length === 0) {
            const vazio = document.createElement("div");
            vazio.className = "empty-msg";
            vazio.textContent = "Nenhum sorvete cadastrado neste freezer.";
            lista.appendChild(vazio);
        } else {
            freezer.itens.forEach(item => {
                const row = document.createElement("div");
                row.className = "freezer-item-row";

                const label = document.createElement("span");
                label.className = "freezer-item-name";
                label.textContent = `Sorvete ${item.sabor}`;

                const qtdInp = document.createElement("input");
                qtdInp.type = "number";
                qtdInp.min = "0";
                qtdInp.className = "freezer-item-qtd";
                qtdInp.value = item.quantidade;
                qtdInp.addEventListener("input", (e) => {
                    atualizarQtdSorveteFreezer(freezer.id, item.id, e.target.value);
                });

                const btnDel = document.createElement("button");
                btnDel.type = "button";
                btnDel.className = "freezer-item-remove";
                btnDel.textContent = "X";
                btnDel.title = "Excluir este sabor";
                btnDel.addEventListener("click", () => removerSorveteUnicoFreezer(freezer.id, item.id));

                row.appendChild(label);
                row.appendChild(qtdInp);
                row.appendChild(btnDel);
                lista.appendChild(row);
            });
        }
        body.appendChild(lista);

        // Botões Salvar e Apagar apenas os sorvetes deste freezer
        const actions = document.createElement("div");
        actions.className = "freezer-footer";

        const btnSaveFreezer = document.createElement("button");
        btnSaveFreezer.type = "button";
        btnSaveFreezer.className = "btn btn-salvar freezer-btn-sm";
        btnSaveFreezer.textContent = "💾 Salvar";
        btnSaveFreezer.addEventListener("click", () => salvarEstadoFreezers(freezer.id));

        const btnClearFreezer = document.createElement("button");
        btnClearFreezer.type = "button";
        btnClearFreezer.className = "btn btn-limpar freezer-btn-sm";
        btnClearFreezer.textContent = "🗑️ Apagar Sorvetes";
        btnClearFreezer.addEventListener("click", () => apagarSorvetesDoFreezer(freezer.id));

        actions.appendChild(btnSaveFreezer);
        actions.appendChild(btnClearFreezer);
        body.appendChild(actions);

        box.appendChild(body);
        container.appendChild(box);
    });
}

function renderizarResumoSorvetes() {
    const resumoEl = document.getElementById("sorvetes-resumo-lista");
    if (!resumoEl || !estadoFreezers) return;

    const filtro = (document.getElementById("filtro-sorvete")?.value || "").trim().toLowerCase();
    const mapa = new Map();

    estadoFreezers.freezers.forEach(freezer => {
        freezer.itens.forEach(item => {
            const qtd = parseInt(item.quantidade, 10) || 0;
            if (qtd <= 0) return;
            const saborLimpo = item.sabor.trim();
            const chave = saborLimpo.toLowerCase();
            if (!mapa.has(chave)) {
                mapa.set(chave, {
                    sabor: saborLimpo,
                    total: 0,
                    locais: []
                });
            }
            const entry = mapa.get(chave);
            entry.total += qtd;
            entry.locais.push(`${freezer.nome} (${qtd})`);
        });
    });

    const lista = Array.from(mapa.values())
        .filter(e => !filtro || e.sabor.toLowerCase().includes(filtro))
        .sort((a, b) => a.sabor.localeCompare(b.sabor, "pt-BR"));

    if (lista.length === 0) {
        resumoEl.innerHTML = filtro
            ? `<p class="empty-msg">Nenhum sorvete encontrado para "${document.getElementById("filtro-sorvete").value}".</p>`
            : `<p class="empty-msg">Nenhum sorvete salvo ainda.</p>`;
        return;
    }

    resumoEl.innerHTML = lista
        .map(e => `<div class="freezer-lookup-item">🍦 <strong>Sorvete ${e.sabor}</strong> — Total: <strong>${e.total} un.</strong> | Onde está: <strong>${e.locais.join(", ")}</strong></div>`)
        .join("");
}

/* --- PREENCHE O FORMULÁRIO COM O HISTÓRICO SALVO --- */
function recarregarHistoricoParaFormulario() {
    const salvo = localStorage.getItem(STORAGE_KEY);
    if (!salvo) {
        alert("Nenhum histórico anterior salvo para carregar!");
        return;
    }

    const historico = JSON.parse(salvo);
    if (!historico.itens || historico.itens.length === 0) {
        alert("O histórico registrado está vazio!");
        return;
    }

    renderizarItensCustomizados();
    limparFormulario();

    const mapaHistorico = {};
    historico.itens.forEach(item => {
        mapaHistorico[item.nome] = item.qtd;
    });

    let carregados = 0;
    const inputs = document.querySelectorAll("#estoqueForm input[type='number']");

    inputs.forEach(input => {
        const nomeItem = input.getAttribute("data-name");
        if (nomeItem && mapaHistorico[nomeItem] !== undefined) {
            input.value = mapaHistorico[nomeItem];
            carregados++;
        }
    });

    alert(`✅ Importado! ${carregados} itens da última contagem foram preenchidos no formulário.\nAltere apenas o que for necessário e salve novamente.`);
}

/* --- GERENCIAMENTO DE ITENS CUSTOMIZADOS PERMANENTES (COM EXCLUSÃO) --- */
function obterCustomizados() {
    const salvo = localStorage.getItem(STORAGE_CUSTOM_KEY);
    return salvo ? JSON.parse(salvo) : { hamburgueres: [], gelados: [], bolo_pote: [], tortas: [], bolos: [] };
}

function adicionarItemCustomizado(categoria, inputId) {
    const input = document.getElementById(inputId);
    const valor = input.value.trim();

    if (!valor) {
        alert("Digite o nome do item a ser adicionado!");
        return;
    }

    const custom = obterCustomizados();
    if (!custom[categoria]) custom[categoria] = [];

    let label = valor;
    let name = valor;

    if (categoria === "bolo_pote") {
        label = valor.replace(/^bolo de pote\s*/i, "");
        name = valor.toLowerCase().startsWith("bolo de pote") ? valor : `Bolo de Pote ${valor}`;
    } else if (categoria === "tortas") {
        label = valor.replace(/^torta\s*/i, "");
        name = valor.toLowerCase().startsWith("torta") ? valor : `Torta ${valor}`;
    } else if (categoria === "bolos") {
        label = valor.replace(/^bolo\s*/i, "");
        name = valor.toLowerCase().startsWith("bolo") ? valor : `Bolo ${valor}`;
    } else if (categoria === "hamburgueres" && !valor.toUpperCase().startsWith("X-")) {
        name = valor;
    }

    const itemObj = { label, name };

    const existe = custom[categoria].some(i => i.name.toLowerCase() === itemObj.name.toLowerCase());
    if (!existe) {
        custom[categoria].push(itemObj);
        localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(custom));
    }

    input.value = "";
    renderizarItensCustomizados();
}

function removerItemCustomizado(categoria, index) {
    let custom = obterCustomizados();
    if (custom[categoria] && custom[categoria][index]) {
        const nomeItem = custom[categoria][index].label;
        if (confirm(`Deseja realmente excluir "${nomeItem}" desta categoria?`)) {
            custom[categoria].splice(index, 1);
            localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(custom));
            renderizarItensCustomizados();
        }
    }
}

/* --- RENDERIZA OS ITENS CUSTOMIZADOS NA TELA --- */
function renderizarItensCustomizados() {
    const custom = obterCustomizados();

    const configs = [
        { key: "hamburgueres", containerId: "custom-hamburgueres", prefix: "burguer_cust" },
        { key: "gelados", containerId: "custom-gelados", prefix: "gelado_cust" },
        { key: "bolo_pote", containerId: "custom-bolo-pote", prefix: "pote_cust" },
        { key: "tortas", containerId: "custom-tortas", prefix: "torta_cust" },
        { key: "bolos", containerId: "custom-bolos", prefix: "bolo_cust" }
    ];

    configs.forEach(cfg => {
        const container = document.getElementById(cfg.containerId);
        if (!container) return;

        const listaNovos = custom[cfg.key] || [];

        const valoresAtuais = {};
        container.querySelectorAll("input[type='number']").forEach(inp => {
            if (inp.value) valoresAtuais[inp.getAttribute("data-name")] = inp.value;
        });

        let html = "";
        listaNovos.forEach((itemObj, idx) => {
            const inputId = `${cfg.prefix}_${idx}`;
            const val = valoresAtuais[itemObj.name] || "";

            html += `
                <div class="item-card">
                    <button type="button" class="btn-delete-item" onclick="removerItemCustomizado('${cfg.key}', ${idx})" title="Excluir Item">X</button>
                    <label for="${inputId}">${itemObj.label}</label>
                    <input type="number" id="${inputId}" data-name="${itemObj.name}" min="0" placeholder="0" value="${val}">
                </div>
            `;
        });

        container.innerHTML = html;
    });
}

/* --- CAPTURA DE DADOS E HISTÓRICO --- */
function capturarDadosFormulario() {
    const inputs = document.querySelectorAll("#estoqueForm input[type='number']");
    const resultado = [];

    inputs.forEach(input => {
        if (input.closest("#freezers-container")) return;

        const valor = parseInt(input.value) || 0;
        if (valor > 0) {
            let categoria = input.getAttribute("data-category");

            if (!categoria) {
                const section = input.closest(".section-box");
                if (section) {
                    const titleEl = section.querySelector(".category-title");
                    if (titleEl) {
                        categoria = titleEl.innerText.trim();
                    }
                }
            }

            resultado.push({
                categoria: categoria || "OUTROS",
                nome: input.getAttribute("data-name") || "Item",
                qtd: valor
            });
        }
    });

    // Inclui sorvetes salvos por freezer na contagem/WhatsApp
    if (estadoFreezers && Array.isArray(estadoFreezers.freezers)) {
        estadoFreezers.freezers.forEach(freezer => {
            freezer.itens.forEach(item => {
                const qtd = parseInt(item.quantidade, 10) || 0;
                if (qtd > 0) {
                    resultado.push({
                        categoria: "🍧 GELADOS (SORVETES)",
                        nome: `Sorvete ${item.sabor} [${freezer.nome}]`,
                        qtd
                    });
                }
            });
        });
    }

    return resultado;
}

function salvarNoHistorico(dados) {
    const agora = new Date();
    const dataFormatada = agora.toLocaleDateString("pt-BR") + " às " + agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

    const objetoHistorico = {
        data: dataFormatada,
        itens: dados
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(objetoHistorico));
    carregarHistoricoAnterior();
}

function carregarHistoricoAnterior() {
    const previousHistoryContent = document.getElementById("previousHistoryContent");
    const lastUpdated = document.getElementById("lastUpdated");
    const salvo = localStorage.getItem(STORAGE_KEY);

    if (!salvo) {
        previousHistoryContent.innerHTML = '<p class="empty-msg">Nenhum histórico anterior salvo.</p>';
        lastUpdated.innerText = "Nenhum registro anterior";
        return;
    }

    const historico = JSON.parse(salvo);
    lastUpdated.innerText = `Data: ${historico.data}`;

    const categorias = {};
    historico.itens.forEach(item => {
        const cat = item.categoria || "OUTROS";
        if (!categorias[cat]) categorias[cat] = [];
        categorias[cat].push(item);
    });

    let html = "";
    for (const [catNome, itens] of Object.entries(categorias)) {
        html += `
            <div class="history-category-group">
                <div class="history-cat-title">${catNome.toUpperCase()}</div>
                <div class="history-grid">
        `;

        itens.forEach(item => {
            html += `
                <div class="history-item">
                    <span>${item.nome}</span>
                    <span class="val">${item.qtd} un</span>
                </div>
            `;
        });

        html += `
                </div>
            </div>
        `;
    }

    previousHistoryContent.innerHTML = html;
}

function limparFormulario() {
    const inputs = document.querySelectorAll("#estoqueForm input[type='number']");
    inputs.forEach(input => {
        if (!input.closest("#freezers-container")) {
            input.value = "";
        }
    });
}

function gerarMensagemWhatsApp(dados) {
    const agora = new Date();
    const dataHora = agora.toLocaleDateString("pt-BR") + " - " + agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

    let texto = `📦 *CONTAGEM DE ESTOQUE - XKMIX (CDV)*\n`;
    texto += `📅 *Data:* ${dataHora}\n`;
    texto += `-----------------------------------\n\n`;

    const categorias = {};
    dados.forEach(item => {
        const cat = item.categoria || "OUTROS";
        if (!categorias[cat]) {
            categorias[cat] = [];
        }
        categorias[cat].push(item);
    });

    for (const [catNome, itens] of Object.entries(categorias)) {
        texto += `*${catNome.toUpperCase()}:*\n`;
        itens.forEach(item => {
            texto += `• *${item.nome}:* ${item.qtd}\n`;
        });
        texto += `\n`;
    }

    texto += `-----------------------------------`;
    return texto;
}
