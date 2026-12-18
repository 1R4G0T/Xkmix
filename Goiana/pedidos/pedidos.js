// Lista de Itens Pré-Estabelecidos
const itensPadrao = {
    cremes: [
        "Cookies", "Avelã", "Avelã Essencial", "Paçoca", "Chocotrufa",
        "Chocotine", "Oreo", "Coco", "Chiclete", "Leitinho",
        "Leitinho Crocante", "Laka", "Pistache"
    ],
    fini: [
        "Minhoca", "Dentadura", "Amora", "Beijinho", "Banana"
    ],
    frutas: [
        "Banana", "Abacaxi", "Manga", "Uva", "Morango", "Kiwi"
    ],
    complementos: [
        "Granola", "Chocoball", "Powerball", "Paçoca", "Bis", "Canudo",
        "Amendoim", "Leite em Pó", "Leite Condensado", "Jujuba",
        "Barra de Chocolate Ovomaltine", "Barra de Chocolate Laka",
        "Barra de Chocolate Oreo", "Biscoito Oreo", "Kitkat"
    ],
    descartaveis: [
        "Colheres de Self Service", "Colheres para Delivery",
        "Bolsas/Sacolas (PPP)", "Bolsas/Sacolas (PP)", "Bolsas/Sacolas (P)",
        "Bolsas/Sacolas (M)", "Bolsas/Sacolas (G)", "Bolsas/Sacolas (GG)",
        "Kraft (PPP)", "Kraft (PP)", "Kraft (P)", "Kraft (M)", "Kraft (G)", "Kraft (GG)",
        "Canudo para Milk Shake", "Canudo para Bebidas",
        "Sachê Ketchup", "Sachê Maionese", "Sachê Mostarda",
        "Guardanapos (Mesa)", "Guardanapos (Salgados)", "Papel Toalha", "Saco de geladinho/Bolsa para embalar colher"
    ],
    limpeza: [
        "Água Sanitária", "Detergente", "Desinfetante", "Papel Higiênico",
        "Veja", "Multiuso", "Luva", "Touca"
    ],
    bebidas: [
        "Coca-Cola (Lata)", "Coca-Cola (250ml)", "Coca-Cola (500/600ml)", "Coca-Cola (1L)",
        "Coca Zero (Lata)", "Coca Zero (250ml)", "Coca Zero (500/600ml)", "Coca Zero (1L)",
        "Soda (Lata)", "Soda (250ml)", "Soda (1L)",
        "Refri Laranja (Lata)", "Refri Laranja (250ml)", "Refri Laranja (1L)",
        "Refri Guaraná (Lata)", "Refri Guaraná (250ml)", "Refri Guaraná (1L)",
        "Monster", "H2OH!", "Água", "Água com Gás",
        "Del Valle (Laranja)", "Del Valle (Uva)", "Pepsi (Lata)"
    ]
};

const STORAGE_KEY = "xkmix_pedidos_custom_v1";
const STORAGE_ABAS_PEDIDOS_KEY = "xkmix_pedidos_abas_v1";

document.addEventListener("DOMContentLoaded", () => {
    configurarBotoesEsconder();
    configurarBotaoTodasAbas();
    renderizarTodosOsItens();

    // Atalho com Enter nos campos de adicionar item
    document.querySelectorAll(".add-custom-wrapper input").forEach(input => {
        input.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                const btn = input.parentElement.querySelector(".btn-add-item");
                if (btn) btn.click();
            }
        });
    });

    // Evento do Botão WhatsApp
    document.getElementById("btnWhatsapp").addEventListener("click", enviarPedidoWhatsApp);

    // Evento de Limpar/Desmarcar Todos
    document.getElementById("btnLimpar").addEventListener("click", () => {
        if (confirm("Deseja desmarcar todos os itens selecionados?")) {
            document.querySelectorAll("#pedidosForm input[type='checkbox']").forEach(cb => cb.checked = false);
            document.querySelectorAll("#pedidosForm input[type='text'].qtd-input").forEach(inp => inp.value = "");
        }
    });
});

/* --- ESCONDER / MOSTRAR ABAS --- */
function obterEstadoAbas() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_ABAS_PEDIDOS_KEY) || "{}");
    } catch (e) {
        return {};
    }
}

function salvarEstadoAbas(mapa) {
    localStorage.setItem(STORAGE_ABAS_PEDIDOS_KEY, JSON.stringify(mapa));
}

function aplicarEstadoAba(botao, alvo, aberta) {
    if (!botao || !alvo) return;
    alvo.style.display = aberta ? "block" : "none";
    botao.textContent = aberta ? "Esconder" : "Mostrar";
    botao.classList.toggle("tab-btn-active", aberta);
}

function atualizarBotaoTodasAbas() {
    const btnTodas = document.getElementById("btnToggleTodasAbas");
    if (!btnTodas) return;

    const alvos = Array.from(document.querySelectorAll(".toggle-aba-btn[data-target]"))
        .map(btn => document.getElementById(btn.getAttribute("data-target")))
        .filter(Boolean);

    const algumaAberta = alvos.some(el => el.style.display !== "none");
    btnTodas.textContent = algumaAberta ? "🙈 Esconder Todas as Abas" : "👁️ Mostrar Todas as Abas";
    btnTodas.classList.toggle("tab-btn-active", algumaAberta);
}

function configurarBotoesEsconder() {
    const estado = obterEstadoAbas();
    const botoes = document.querySelectorAll(".toggle-aba-btn[data-target]");

    botoes.forEach(btn => {
        const targetId = btn.getAttribute("data-target");
        const alvo = document.getElementById(targetId);
        if (!alvo) return;

        const aberta = estado[targetId] !== false;
        aplicarEstadoAba(btn, alvo, aberta);

        btn.addEventListener("click", () => {
            const novoEstado = alvo.style.display === "none";
            aplicarEstadoAba(btn, alvo, novoEstado);

            const atual = obterEstadoAbas();
            atual[targetId] = novoEstado;
            salvarEstadoAbas(atual);
            atualizarBotaoTodasAbas();
        });
    });

    atualizarBotaoTodasAbas();
}

function configurarBotaoTodasAbas() {
    const btnTodas = document.getElementById("btnToggleTodasAbas");
    if (!btnTodas) return;

    btnTodas.addEventListener("click", () => {
        const botoes = document.querySelectorAll(".toggle-aba-btn[data-target]");
        const alvos = Array.from(botoes)
            .map(btn => document.getElementById(btn.getAttribute("data-target")))
            .filter(Boolean);

        const algumaAberta = alvos.some(el => el.style.display !== "none");
        const novoEstado = !algumaAberta;
        const atual = obterEstadoAbas();

        botoes.forEach(btn => {
            const targetId = btn.getAttribute("data-target");
            const alvo = document.getElementById(targetId);
            if (!alvo) return;

            aplicarEstadoAba(btn, alvo, novoEstado);
            atual[targetId] = novoEstado;
        });

        salvarEstadoAbas(atual);
        atualizarBotaoTodasAbas();
    });
}

/* --- ITENS CUSTOMIZADOS (ADICIONAR E APAGAR) --- */
function obterItensCustomizados() {
    const salvo = localStorage.getItem(STORAGE_KEY);
    return salvo ? JSON.parse(salvo) : { cremes: [], fini: [], frutas: [], complementos: [], descartaveis: [], limpeza: [], bebidas: [] };
}

function salvarItemCustomizado(categoria, novoNome) {
    const custom = obterItensCustomizados();
    if (!custom[categoria]) custom[categoria] = [];

    const jaExiste = custom[categoria].some(i => i.toLowerCase() === novoNome.toLowerCase()) ||
        (itensPadrao[categoria] || []).some(i => i.toLowerCase() === novoNome.toLowerCase());

    if (!jaExiste) {
        custom[categoria].push(novoNome);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
    }
}

function adicionarItemCustomizado(categoria, inputId) {
    const input = document.getElementById(inputId);
    const valor = input.value.trim();

    if (!valor) {
        alert("Digite o nome do item a ser adicionado!");
        input.focus();
        return;
    }

    salvarItemCustomizado(categoria, valor);
    input.value = "";
    renderizarTodosOsItens();
}

function removerItemCustomizado(categoria, customIndex) {
    const custom = obterItensCustomizados();
    if (!custom[categoria] || custom[categoria][customIndex] === undefined) return;

    const nomeItem = custom[categoria][customIndex];
    if (confirm(`Deseja realmente apagar "${nomeItem}"?`)) {
        custom[categoria].splice(customIndex, 1);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
        renderizarTodosOsItens();
    }
}

/* --- RENDERIZAÇÃO --- */
function renderizarTodosOsItens() {
    const custom = obterItensCustomizados();
    const categorias = ["cremes", "fini", "frutas", "complementos", "descartaveis", "limpeza", "bebidas"];

    categorias.forEach(cat => {
        const container = document.getElementById(`container-${cat}`);
        if (!container) return;

        const padrao = itensPadrao[cat] || [];
        const adicionados = custom[cat] || [];

        // Preserva seleções e quantidades antes de re-renderizar
        const estadosSalvos = {};
        container.querySelectorAll(".item-card").forEach(card => {
            const cb = card.querySelector("input[type='checkbox']");
            const qtd = card.querySelector(".qtd-input");
            if (cb) {
                estadosSalvos[cb.value] = {
                    checked: cb.checked,
                    qtd: qtd ? qtd.value : ""
                };
            }
        });

        let html = "";

        padrao.forEach((item, index) => {
            const idCheckbox = `item_${cat}_std_${index}`;
            const prev = estadosSalvos[item] || { checked: false, qtd: "" };
            const isChecked = prev.checked ? "checked" : "";

            html += `
                <div class="item-card">
                    <input type="checkbox" id="${idCheckbox}" value="${item}" ${isChecked}>
                    <label for="${idCheckbox}">${item}</label>
                    <input type="text" class="qtd-input" placeholder="Qtd" value="${prev.qtd}">
                </div>
            `;
        });

        adicionados.forEach((item, customIdx) => {
            const idCheckbox = `item_${cat}_cust_${customIdx}`;
            const prev = estadosSalvos[item] || { checked: false, qtd: "" };
            const isChecked = prev.checked ? "checked" : "";

            html += `
                <div class="item-card item-card-custom">
                    <button type="button" class="btn-delete-item" onclick="removerItemCustomizado('${cat}', ${customIdx})" title="Apagar item adicionado">X</button>
                    <input type="checkbox" id="${idCheckbox}" value="${item}" ${isChecked}>
                    <label for="${idCheckbox}">${item}</label>
                    <input type="text" class="qtd-input" placeholder="Qtd" value="${prev.qtd}">
                </div>
            `;
        });

        container.innerHTML = html;
    });
}

/* --- ENVIO VIA WHATSAPP --- */
function enviarPedidoWhatsApp() {
    const categorias = [
        { key: "cremes", titulo: "🍦 CREMES" },
        { key: "fini", titulo: "🍬 BALAS FINI" },
        { key: "frutas", titulo: "🍓 FRUTAS" },
        { key: "complementos", titulo: "🍿 COMPLEMENTOS" },
        { key: "descartaveis", titulo: "🥤 DESCARTÁVEIS" },
        { key: "limpeza", titulo: "🧹 LIMPEZA" },
        { key: "bebidas", titulo: "🥤 BEBIDAS" }
    ];

    const agora = new Date();
    const dataHora = agora.toLocaleDateString("pt-BR") + " - " + agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

    let texto = `📋 *PEDIDO DE INSUMOS - XKMIX (Goiania)*\n`;
    texto += `📅 *Data:* ${dataHora}\n`;
    texto += `-----------------------------------\n\n`;

    let algumItemSelecionado = false;

    categorias.forEach(cat => {
        const container = document.getElementById(`container-${cat.key}`);
        if (!container) return;

        const cards = container.querySelectorAll(".item-card");
        let itensCategoriaText = "";

        cards.forEach(card => {
            const cb = card.querySelector("input[type='checkbox']");
            const qtdInput = card.querySelector(".qtd-input");

            if (cb && cb.checked) {
                algumItemSelecionado = true;
                const qtdVal = qtdInput && qtdInput.value.trim() ? ` (${qtdInput.value.trim()})` : "";
                itensCategoriaText += `• ${cb.value}${qtdVal}\n`;
            }
        });

        if (itensCategoriaText) {
            texto += `*${cat.titulo}:*\n${itensCategoriaText}\n`;
        }
    });

    texto += `-----------------------------------`;

    if (!algumItemSelecionado) {
        alert("Selecione ao menos um item para enviar o pedido!");
        return;
    }

    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`;
    window.open(url, "_blank");
}
