import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Configuração do Supabase
const SUPABASE_URL = 'https://amcmuqdcjkyrzdjeoifl.supabase.co';

const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_9d9mwTzubX6O_709D0QAbQ_VsYZ9NKM';

const supabaseClient = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

// Verificar se existe usuário autenticado
async function protegerPainel() {
  

    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
        // Guarda o motivo para a tela de login mostrar por que o painel fechou
        console.error("Painel sem sessão válida:", error || "nenhuma sessão salva neste navegador");
        sessionStorage.setItem(
            "motivoSaidaPainel",
            error
                ? "Sua sessão não pôde ser confirmada (" + error.message + "). Entre novamente."
                : "O painel não encontrou sua sessão neste navegador. Entre novamente."
        );
        window.location.replace("index.html");
        return;
    }

    console.log("Painel autorizado:", data.session.user.email);
}
// ==========================================
// SUPORTE VIA WHATSAPP (Versátil Sistemas)
// numero: com código do país (55) e DDD, só números. Ex.: "5511912345678".
// Enquanto estiver vazio, o botão fica oculto no menu.
// ==========================================
const WHATSAPP_SUPORTE = {
    numero: "5562998057965",
    mensagem: "Olá! Preciso de suporte no sistema VIIH-STORE."
};

function configurarWhatsappSuporte() {
    const botao = document.getElementById("whatsapp-suporte");
    if (!botao) return;

    const numero = String(WHATSAPP_SUPORTE.numero).replace(/\D/g, "");

    // 55 + DDD (2) + número (8 ou 9 dígitos) = 12 ou 13 dígitos
    if (numero.length < 12 || numero.length > 13) {
        botao.hidden = true;
        if (numero) console.warn("Número do WhatsApp de suporte inválido:", WHATSAPP_SUPORTE.numero);
        return;
    }

    botao.href = "https://wa.me/" + numero + "?text=" + encodeURIComponent(WHATSAPP_SUPORTE.mensagem);
    botao.hidden = false;
}

configurarWhatsappSuporte();

// ==========================================
// TEMA NATALINO (css/tema-natal.css)
// modo: "auto"      → liga sozinho entre as datas abaixo e volta ao tema normal depois
//       "ligado"    → sempre ligado
//       "desligado" → sempre no tema normal
// ==========================================
const TEMA_NATALINO = {
    modo: "auto",
    inicio: { mes: 12, dia: 1 },  // 1º de dezembro
    fim: { mes: 1, dia: 6 }       // 6 de janeiro (Dia de Reis)
};

function temaNatalinoAtivo(data = new Date()) {
    if (TEMA_NATALINO.modo === "ligado") return true;
    if (TEMA_NATALINO.modo !== "auto") return false;

    // Compara mês e dia como um número (ex.: 1º/12 → 1201); o período atravessa a virada do ano
    const hoje = (data.getMonth() + 1) * 100 + data.getDate();
    const inicio = TEMA_NATALINO.inicio.mes * 100 + TEMA_NATALINO.inicio.dia;
    const fim = TEMA_NATALINO.fim.mes * 100 + TEMA_NATALINO.fim.dia;

    return inicio <= fim
        ? hoje >= inicio && hoje <= fim
        : hoje >= inicio || hoje <= fim;
}

document.body.classList.toggle("tema-natal", temaNatalinoAtivo());

let produtoEmEdicao = null;

// Escapa texto antes de inseri-lo em HTML (nomes, observações etc. aparecem como texto, nunca como código)
function escaparHtml(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// ==========================================
// CATEGORIAS E TAMANHOS DO CADASTRO DE PRODUTOS
// Para incluir outras numerações, altere só estas listas.
// ==========================================
const CATEGORIAS_PRODUTO = ["Roupa", "Sandália", "Bolsa", "Maquiagem", "Kit de maquiagem"];

const TAMANHOS_ROUPA_LETRA = ["PP", "P", "M", "G", "GG", "G1", "G2", "G3"];
const TAMANHOS_ROUPA_NUMERO = ["34", "36", "38", "40", "42", "44", "46", "48", "50", "52"];
const TAMANHO_UNICO = { valor: "U", texto: "Tamanho Único" }; // valor "U" mantido por compatibilidade
// Tamanhos que saíram da lista (ex.: XG) continuam preservados na edição de produtos antigos
const NUMERACOES_SANDALIA = ["33", "34", "35", "36", "37", "38", "39", "40", "41", "42"];

// Categorias em que o tamanho não se aplica (campo fica oculto)
const CATEGORIAS_SEM_TAMANHO = ["bolsa", "maquiagem", "kit de maquiagem"];

function normalizarTexto(texto) {
    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .trim()
        .toLowerCase();
}

// "roupa", "sandalia", "sem-tamanho" ou "outra" (categorias antigas ou ainda não escolhida)
function tipoDeTamanho(categoria) {
    const chave = normalizarTexto(categoria);
    if (chave === "roupa") return "roupa";
    if (chave === "sandalia") return "sandalia";
    if (CATEGORIAS_SEM_TAMANHO.includes(chave)) return "sem-tamanho";
    return "outra";
}

// Seleciona a categoria no formulário. Uma categoria antiga, fora da lista,
// é mantida como opção extra para não ser perdida na edição.
function selecionarCategoria(seletor, categoria) {
    seletor.querySelectorAll("option[data-legado]").forEach(opcao => opcao.remove());

    const texto = String(categoria ?? "").trim();
    if (!texto) {
        seletor.value = "";
        return;
    }

    const existente = [...seletor.options].find(
        opcao => opcao.value && normalizarTexto(opcao.value) === normalizarTexto(texto)
    );

    if (existente) {
        seletor.value = existente.value;
        return;
    }

    const opcaoLegado = document.createElement("option");
    opcaoLegado.value = texto;
    opcaoLegado.textContent = texto + " (categoria atual)";
    opcaoLegado.dataset.legado = "1";
    seletor.appendChild(opcaoLegado);
    seletor.value = texto;
}

// Texto do tamanho para listas (ex.: "38", "M", "Tamanho Único").
// Produtos sem tamanho (bolsa, maquiagem) retornam texto vazio.
function descricaoTamanho(valor) {
    const tamanho = String(valor ?? "").trim();
    return tamanho === TAMANHO_UNICO.valor ? TAMANHO_UNICO.texto : tamanho;
}

// Nome, cor e tamanho do cadastro, só com o que estiver preenchido
// (ex.: "Short de alfaiataria | Preto | 38")
function descricaoProduto(produto) {
    return [
        produto.nome,
        String(produto.cor ?? "").trim(),
        descricaoTamanho(produto.tamanho)
    ].filter(Boolean).join(" | ");
}

// Cores de um cadastro que junta várias: "Vermelho,preto" => ["Vermelho", "preto"]
function listaDeCores(cor) {
    return String(cor ?? "").split(/[,;]/).map(c => c.trim()).filter(Boolean);
}

// Cadastros como "Várias cores" ou "Todas as cores" não dizem quais cores existem
function corGenerica(cor) {
    return /^(todas|v[aá]rias|diversas|sortid[ao]s?|colorid[ao]s?)(\s|$)/i.test(String(cor ?? "").trim());
}

// Cor e tamanho gravados no item no momento da venda.
// null = venda antiga, de antes desse registro: nunca usar a cor atual do cadastro.
function corItemVendido(item) {
    if (item.cor_produto === null || item.cor_produto === undefined) return "Cor não registrada";
    return item.cor_produto.trim() || "Cor não informada";
}

function tamanhoItemVendido(item) {
    if (item.tamanho_produto === null || item.tamanho_produto === undefined) return "Tamanho não registrado";
    return descricaoTamanho(item.tamanho_produto);
}

// Monta as opções do campo de tamanho conforme a categoria.
// valorAtual: tamanho que deve continuar selecionado, se for compatível.
// preservarLegado: na edição, mantém um tamanho antigo mesmo que não esteja nas listas.
function atualizarCampoTamanho(seletor, categoria, valorAtual, preservarLegado) {
    const tipo = tipoDeTamanho(categoria);
    const valor = String(valorAtual ?? "").trim();

    seletor.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = tipo === "sandalia" ? "Selecione a numeração" : "Selecione o tamanho";
    seletor.appendChild(placeholder);

    const adicionarGrupo = (rotulo, itens) => {
        const grupo = document.createElement("optgroup");
        grupo.label = rotulo;
        itens.forEach(item => {
            const opcao = document.createElement("option");
            opcao.value = typeof item === "string" ? item : item.valor;
            opcao.textContent = typeof item === "string" ? item : item.texto;
            grupo.appendChild(opcao);
        });
        seletor.appendChild(grupo);
    };

    if (tipo === "sandalia") {
        adicionarGrupo("Numeração", NUMERACOES_SANDALIA);
    } else if (tipo !== "sem-tamanho") {
        adicionarGrupo("Por letra", TAMANHOS_ROUPA_LETRA);
        adicionarGrupo("Por número", TAMANHOS_ROUPA_NUMERO);
        adicionarGrupo("Outro", [TAMANHO_UNICO]);
    }

    const existe = [...seletor.options].some(opcao => opcao.value === valor);

    if (valor && !existe && preservarLegado) {
        const nome = valor === TAMANHO_UNICO.valor ? TAMANHO_UNICO.texto : valor;
        adicionarGrupo("Tamanho cadastrado", [{ valor, texto: nome + " (tamanho atual)" }]);
    }

    seletor.value = [...seletor.options].some(opcao => opcao.value === valor) ? valor : "";

    // Bolsa, Maquiagem e Kit de maquiagem: campo oculto e não obrigatório
    const semTamanho = tipo === "sem-tamanho";
    seletor.hidden = semTamanho;
    seletor.required = !semTamanho;
}
// FUNÇÃO PARA LISTAR PRODUTOS
async function listarProdutos() {
    const lista = document.getElementById("lista-produtos");

    if (!lista) return;

    lista.textContent = "Carregando produtos...";

    const { data: { user } } = await supabaseClient.auth.getUser();

    if (!user) {
        lista.textContent = "Usuário não autenticado.";
        return;
    }

    const { data, error } = await supabaseClient
        .from("produtos")
        .select("*")
        .eq("user_id", user.id)
        .order("id", { ascending: false });

    if (error) {
        console.error(error);
        lista.textContent = "Erro ao carregar produtos.";
        return;
    }

    lista.innerHTML = "";

    if (data.length === 0) {
        lista.textContent = "Nenhum produto cadastrado ainda.";
        return;
    }

   data.forEach(produto => {
        const item = document.createElement("div");
        item.className = "item-lista";

        item.textContent = produto.nome +
            " | Código: " + (produto.codigo || "-") +
            " | Tamanho: " + (produto.tamanho || "-") +
            " | Cor: " + (produto.cor || "-") +
            " | Estoque: " + produto.quantidade +
            " | Preço: R$ " + Number(produto.preco).toFixed(2);
const btnEditar = document.createElement("button");
btnEditar.textContent = "Editar";
btnEditar.type = "button";
btnEditar.style.backgroundColor = "#2563eb";
btnEditar.style.color = "#ffffff";
btnEditar.style.marginLeft = "10px";
btnEditar.addEventListener("click", () => {
    editarProduto(produto);
});

const btnExcluir = document.createElement("button");
btnExcluir.textContent = "Excluir";
btnExcluir.type = "button";
btnExcluir.style.backgroundColor = "#dc2626";
btnExcluir.style.color = "#ffffff";
btnExcluir.style.marginLeft = "10px";
btnExcluir.addEventListener("click", () => {
    excluirProduto(produto);
});

item.appendChild(btnEditar);
item.appendChild(btnExcluir);
        lista.appendChild(item);
    });
}
// FUNÇÃO PARA EXCLUIR PRODUTOS

async function excluirProduto(produto) {

    const confirmar = confirm(
        "Deseja realmente excluir o produto " + produto.nome + "?"
    );

    if (!confirmar) return;

    const { data: { user } } = await supabaseClient.auth.getUser();

    if (!user) {
        alert("Faça login novamente.");
        return;
    }

    const { data, error } = await supabaseClient
        .from("produtos")
        .delete()
        .eq("id", produto.id)
        .eq("user_id", user.id)
        .select("id");

    if (error) {
        if (error.code === "23503") {
            alert("Este produto possui histórico de vendas ou movimentações de estoque e não pode ser excluído.");
        } else {
            alert("Erro ao excluir: " + error.message);
        }
        return;
    }

    if (!data || data.length === 0) {
        alert("Não foi possível excluir o produto. Verifique as permissões.");
        return;
    }

    if (produtoEmEdicao === produto.id) {
        document.getElementById("cancelar-edicao").click();
    }

    alert("Produto excluído com sucesso!");

    await listarProdutos();
    }

// FUNÇÃO PARA EDITAR PRODUTOS
function editarProduto(produto) {
    produtoEmEdicao = produto.id;

    document.getElementById("nome").value = produto.nome || "";
    document.getElementById("codigo").value = produto.codigo || "";
    // Categoria e tamanho já cadastrados são preservados, mesmo fora das listas atuais
    selecionarCategoria(document.getElementById("categoria"), produto.categoria);
    atualizarCampoTamanho(
        document.getElementById("tamanho"),
        document.getElementById("categoria").value,
        produto.tamanho,
        true
    );
    document.getElementById("cor").value = produto.cor || "";
   document.getElementById("quantidade").value = produto.quantidade ?? 0;
document.getElementById("quantidade").readOnly = true;
document.getElementById("estoque_minimo").value = produto.estoque_minimo ?? 0;
    document.getElementById("preco_custo").value = produto.preco_custo ?? 0;
    document.getElementById("preco").value = produto.preco ?? 0;
    document.getElementById("descricao").value = produto.descricao || "";

    const formulario = document.getElementById("form-produto");

    formulario.querySelector('button[type="submit"]').textContent = "Salvar Alterações";
document.getElementById("cancelar-edicao").hidden = false;
    formulario.scrollIntoView({ behavior: "smooth" });
}
protegerPainel();
// Função para sair do sistema
document.querySelector(".btn-sair").addEventListener("click", async () => {

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Erro ao sair do sistema.");
        console.error(error);
        return;
    }

    window.location.href = "index.html";

});
// NAVEGAÇÃO DO MENU LATERAL

const conteudoPrincipal = document.querySelector("#conteudo-principal");

// Guardar o conteúdo original do painel
const painelOriginal = conteudoPrincipal.innerHTML;
// Consultar todos os registros com paginação
async function buscarTodosRegistros(tabela, campos, usuarioId) {
    const registros = [];
    const limite = 500;
    let inicio = 0;

    while (true) {
        const { data, error } = await supabaseClient
            .from(tabela)
            .select(campos)
            .eq("user_id", usuarioId)
            .order("id", { ascending: true })
            .range(inicio, inicio + limite - 1);

        if (error) {
            return { data: null, error };
        }

        registros.push(...data);

        if (data.length === 0) {
            break;
        }

        inicio += data.length;
    }

    return { data: registros, error: null };
}

// Vendas excluídas continuam no banco como "cancelada", mas não entram em nenhum total
async function buscarVendasAtivas(usuarioId) {
    const { data, error } = await buscarTodosRegistros(
        "vendas",
        "id, total, created_at, forma_pagamento, status",
        usuarioId
    );

    return { data: data && data.filter(venda => venda.status !== "cancelada"), error };
}
// Carregar indicadores do painel
async function carregarIndicadoresPainel() {
        const painelAtual = document.getElementById("vendas-hoje");

    if (!painelAtual) return;

    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) {
        console.error("Usuário não autenticado.");
        return;
    }
    // Consultar produtos cadastrados
const { data: produtos, error: erroProdutos } =
    await buscarTodosRegistros(
        "produtos",
        "id, nome, quantidade, estoque_minimo",
        user.id
    );
if (!painelAtual.isConnected) return;
if (erroProdutos) {
    console.error("Erro ao carregar produtos:", erroProdutos);
    return;
}
    // Atualizar total de produtos cadastrados
const totalProdutos = document.getElementById("total-produtos");

if (totalProdutos) {
    totalProdutos.textContent = produtos.length;
}
    // Identificar produtos com estoque baixo
const produtosEstoqueBaixo = produtos.filter(produto =>
    produto.quantidade <= produto.estoque_minimo
);

// Atualizar indicador de estoque baixo
const estoqueBaixo = document.getElementById("estoque-baixo");

if (estoqueBaixo) {
    estoqueBaixo.textContent = produtosEstoqueBaixo.length + " itens";
}
    // Exibir alertas de estoque baixo
const alertasEstoque = document.getElementById("alertas-estoque");

if (alertasEstoque) {
    alertasEstoque.replaceChildren();

    if (produtosEstoqueBaixo.length === 0) {
        alertasEstoque.textContent = "Nenhum alerta no momento.";
    } else {
        produtosEstoqueBaixo.forEach(produto => {
            const alerta = document.createElement("span");

            alerta.style.display = "block";

            alerta.textContent =
                "⚠️ " + produto.nome +
                " - Restam " + produto.quantidade + " unidades";

            alertasEstoque.appendChild(alerta);
        });
    }
}
// Consultar vendas registradas
const { data: vendas, error: erroVendas } =
    await buscarVendasAtivas(user.id);
if (!painelAtual.isConnected) return;
if (vendas) {
    vendas.sort((a, b) =>
        new Date(b.created_at) - new Date(a.created_at)
    );
}
if (erroVendas) {
    console.error("Erro ao carregar vendas:", erroVendas);
    return;
}
    // Calcular vendas de hoje
const hoje = new Date().toLocaleDateString("pt-BR");

const vendasHoje = vendas.filter(venda =>
    new Date(venda.created_at).toLocaleDateString("pt-BR") === hoje
);

const totalVendasHoje = vendasHoje.reduce(
    (total, venda) => total + Number(venda.total), 0
);

// Atualizar indicador de vendas de hoje
const indicadorVendasHoje = document.getElementById("vendas-hoje");

if (indicadorVendasHoje) {
    indicadorVendasHoje.textContent =
        totalVendasHoje.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
}
    // Calcular vendas do mês
const dataAtual = new Date();

const vendasMes = vendas.filter(venda => {
    const dataVenda = new Date(venda.created_at);

    return dataVenda.getMonth() === dataAtual.getMonth() &&
           dataVenda.getFullYear() === dataAtual.getFullYear();
});

const totalVendasMes = vendasMes.reduce(
    (total, venda) => total + Number(venda.total), 0
);

// Atualizar indicador de vendas do mês
const indicadorVendasMes = document.getElementById("vendas-mes");

if (indicadorVendasMes) {
    indicadorVendasMes.textContent =
        totalVendasMes.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
}
    // Calcular vendas dos últimos 7 dias
const ultimosSeteDias = [];

for (let i = 6; i >= 0; i--) {
    const dia = new Date(dataAtual);

    dia.setDate(dia.getDate() - i);

    const dataFormatada = dia.toLocaleDateString("pt-BR");

    const totalDia = vendas
        .filter(venda =>
            new Date(venda.created_at)
                .toLocaleDateString("pt-BR") === dataFormatada
        )
        .reduce((total, venda) =>
            total + Number(venda.total), 0
        );

    ultimosSeteDias.push({
        dia: dia.toLocaleDateString("pt-BR", {
            weekday: "short"
        }),
        total: totalDia
    });
}
    // Exibir gráfico de vendas
const graficoVendas = document.getElementById("grafico-vendas");

if (graficoVendas) {
    graficoVendas.replaceChildren();

    graficoVendas.style.display = "flex";
    graficoVendas.style.alignItems = "flex-end";
    graficoVendas.style.justifyContent = "space-around";
    graficoVendas.style.gap = "5px";

    const maiorVenda = Math.max(
        ...ultimosSeteDias.map(item => item.total), 1
    );

    ultimosSeteDias.forEach(item => {
        const coluna = document.createElement("div");

        coluna.style.flex = "1";
        coluna.style.textAlign = "center";

        const barra = document.createElement("div");

        barra.style.height =
            Math.max((item.total / maiorVenda) * 100, 2) + "px";

        barra.style.backgroundColor = "#2563eb";
        barra.style.borderRadius = "5px";

        barra.title = item.total.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });

        const legenda = document.createElement("small");
        legenda.textContent = item.dia;

        coluna.appendChild(barra);
        coluna.appendChild(legenda);
        graficoVendas.appendChild(coluna);
    });
}
    // Consultar itens vendidos
const { data: itensVendidos, error: erroItens } =
    await buscarTodosRegistros(
        "itens_venda",
        "venda_id, produto_id, nome_produto, quantidade",
        user.id
    );
if (!painelAtual.isConnected) return;
if (erroItens) {
    console.error("Erro ao consultar itens vendidos:", erroItens);
    return;
}
    // Calcular ranking dos produtos mais vendidos
const ranking = new Map();

const idsVendasAtivas = new Set(vendas.map(venda => venda.id));

itensVendidos.filter(item => idsVendasAtivas.has(item.venda_id)).forEach(item => {
    const chave = item.produto_id ?? item.nome_produto;

    if (!ranking.has(chave)) {
        ranking.set(chave, {
            nome: item.nome_produto,
            quantidade: 0
        });
    }

    ranking.get(chave).quantidade += Number(item.quantidade);
});

const produtosMaisVendidos = Array.from(ranking.values())
    .sort((a, b) => b.quantidade - a.quantidade)
    .slice(0, 5);
    // Exibir ranking dos produtos mais vendidos
const rankingProdutos = document.getElementById("ranking-produtos");

if (rankingProdutos) {
    rankingProdutos.replaceChildren();

    if (produtosMaisVendidos.length === 0) {
        rankingProdutos.textContent = "Nenhuma venda registrada.";
    } else {
        produtosMaisVendidos.forEach((produto, indice) => {
            const item = document.createElement("span");

            item.style.display = "block";
            item.style.marginBottom = "10px";

            item.textContent =
                (indice + 1) + "º - " +
                produto.nome + " | " +
                produto.quantidade + " unidades";

            rankingProdutos.appendChild(item);
        });
    }
}
    // Exibir últimas vendas
const ultimasVendas = document.getElementById("ultimas-vendas");

if (ultimasVendas) {
    ultimasVendas.replaceChildren();

    if (vendas.length === 0) {
        ultimasVendas.textContent = "Nenhuma venda registrada.";
    } else {
        vendas.slice(0, 5).forEach(venda => {
            const item = document.createElement("span");

            item.style.display = "block";
            item.style.marginBottom = "10px";

            item.textContent =
                new Date(venda.created_at).toLocaleDateString("pt-BR") +
                " | " + venda.forma_pagamento +
                " | " + Number(venda.total).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL"
                });

            ultimasVendas.appendChild(item);
        });
    }
}
}
carregarIndicadoresPainel();
const paginas = {
    produtos: ["Produtos", "Aqui ficará o cadastro e a listagem de produtos."],
    estoque: ["Estoque", "Aqui ficará o controle de entrada e saída de mercadorias."],
    vendas: ["Vendas", "Aqui ficará o registro das vendas."],
    clientes: ["Clientes", "Aqui ficará o cadastro de clientes."],
    financeiro: ["Financeiro", "Aqui ficará o controle financeiro da loja."],
    relatorios: ["Relatórios", "Aqui ficarão os relatórios da loja."],
    configuracoes: ["Configurações", "Aqui ficarão as configurações do sistema."]
};


document.querySelectorAll(".menu a[data-pagina]").forEach(link => {
    link.addEventListener("click", (event) => {
        event.preventDefault();

        const pagina = link.dataset.pagina;

        document.querySelectorAll(".menu a").forEach(item => {
            item.classList.remove("ativo");
        });
        link.classList.add("ativo");

        if (pagina === "painel") {
            conteudoPrincipal.innerHTML = painelOriginal;
            carregarIndicadoresPainel();
            return;
        }
if (pagina === "produtos"){
produtoEmEdicao = null;
    conteudoPrincipal.innerHTML = `
        <header class="topo">
            <h2>Cadastro de Produtos</h2>
            <p>Gerencie os produtos da sua loja.</p>
        </header>

        <section class="bloco">
            <h3>Adicionar novo produto</h3>

            <form id="form-produto">

                <input type="text" id="nome" placeholder="Nome do produto" required>

                <input type="text" id="codigo" placeholder="Código">

                <select id="categoria" required>
                    <option value="">Selecione a categoria</option>
                    ${CATEGORIAS_PRODUTO.map(categoria =>
                        `<option value="${escaparHtml(categoria)}">${escaparHtml(categoria)}</option>`
                    ).join("")}
                </select>

                <!-- Opções montadas por atualizarCampoTamanho() conforme a categoria -->
                <select id="tamanho" required></select>

                <input type="text" id="cor" placeholder="Cor">

                <input type="number" id="quantidade" placeholder="Quantidade em estoque" min="0" required>

                <input type="number" id="estoque_minimo" placeholder="Estoque mínimo (alerta)" min="0">

                <input type="number" id="preco_custo" placeholder="Preço de custo (R$)" step="0.01" min="0">

                <input type="number" id="preco" placeholder="Preço de venda (R$)" step="0.01" min="0" required>

                <textarea id="descricao" placeholder="Descrição do produto" rows="3"></textarea>

                <button type="submit">Salvar Produto</button>

<button type="button" id="cancelar-edicao" hidden>
    Cancelar edição
</button>

            </form>
        </section>

        <section class="bloco">
            <h3>Produtos cadastrados</h3>
            <div id="lista-produtos">
                Carregando produtos...
            </div>
        </section>
    `;

  const formulario = document.getElementById("form-produto");
  const campoCategoria = formulario.querySelector("#categoria");
  const campoTamanho = formulario.querySelector("#tamanho");

// Volta categoria e tamanho ao estado de um cadastro novo
function reiniciarCategoriaETamanho() {
    selecionarCategoria(campoCategoria, "");
    atualizarCampoTamanho(campoTamanho, "", "", false);
}

reiniciarCategoriaETamanho();

// Ao trocar a categoria, o tamanho só continua selecionado se for compatível
campoCategoria.addEventListener("change", () => {
    atualizarCampoTamanho(campoTamanho, campoCategoria.value, campoTamanho.value, false);
});

document.getElementById("cancelar-edicao").addEventListener("click", () => {
    produtoEmEdicao = null;
    formulario.reset();
    reiniciarCategoriaETamanho();
    document.getElementById("quantidade").readOnly = false;
    formulario.querySelector('button[type="submit"]').textContent = "Salvar Produto";
    document.getElementById("cancelar-edicao").hidden = true;
});

let salvandoProduto = false;

formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    // Impede um segundo envio enquanto o anterior ainda está sendo salvo
    if (salvandoProduto) return;

    salvandoProduto = true;

    const botaoSalvar = formulario.querySelector('button[type="submit"]');
    const botaoCancelar = document.getElementById("cancelar-edicao");
    const textoOriginalBotao = botaoSalvar.textContent;

    botaoSalvar.disabled = true;
    botaoCancelar.disabled = true;
    botaoSalvar.textContent = "Salvando...";

    try {
        await salvarProduto();
    } catch (erro) {
        console.error("Erro ao salvar produto:", erro);
        alert("Erro ao salvar: " + (erro?.message || erro));
    } finally {
        salvandoProduto = false;
        botaoSalvar.disabled = false;
        botaoCancelar.disabled = false;

        if (botaoSalvar.textContent === "Salvando...") {
            botaoSalvar.textContent = textoOriginalBotao;
        }
    }
});

async function salvarProduto() {
        const { data: usuario, error: erroUsuario } =
            await supabaseClient.auth.getUser();

        if (erroUsuario || !usuario.user) {
            alert("Faça login novamente.");
            return;
        }

        const novoProduto = {
            nome: formulario.querySelector("#nome").value.trim(),
            codigo: formulario.querySelector("#codigo").value.trim(),
            categoria: formulario.querySelector("#categoria").value.trim(),
            tamanho: formulario.querySelector("#tamanho").value,
            cor: formulario.querySelector("#cor").value.trim(),
            quantidade: Number(formulario.querySelector("#quantidade").value),
            estoque_minimo: Number(formulario.querySelector("#estoque_minimo").value || 0),
            preco_custo: Number(formulario.querySelector("#preco_custo").value || 0),
            preco: Number(formulario.querySelector("#preco").value),
            descricao: formulario.querySelector("#descricao").value.trim(),
            user_id: usuario.user.id
        };

      let error;

if (produtoEmEdicao !== null) {
    delete novoProduto.quantidade;
    const resultado = await supabaseClient
        .from("produtos")
        .update(novoProduto)
        .eq("id", produtoEmEdicao)
        .eq("user_id", usuario.user.id)
        .select("id");

    if (resultado.error) {
        console.error("Erro ao salvar produto:", resultado.error);
        alert("Erro ao salvar: " + resultado.error.message);
        return;
    }

    // Só considera sucesso se o Supabase devolveu o produto atualizado
    if (!resultado.data || resultado.data.length === 0) {
        alert("Nenhum produto foi atualizado. O produto pode ter sido excluído ou você não tem permissão para alterá-lo. Os dados continuam no formulário.");
        return;
    }
} else {
    const resultado = await supabaseClient
        .from("produtos")
        .insert(novoProduto);

    error = resultado.error;
}
        if (error) {
            console.error("Erro ao salvar produto:", error);
            alert("Erro ao salvar: " + error.message);
            return;
        }

       if (produtoEmEdicao !== null) {
    alert("Produto atualizado com sucesso!");
} else {
    alert("Produto cadastrado com sucesso!");
}

produtoEmEdicao = null;

formulario.reset();
reiniciarCategoriaETamanho();

formulario.querySelector("#quantidade").readOnly = false;
formulario.querySelector('button[type="submit"]').textContent = "Salvar Produto";
formulario.querySelector("#cancelar-edicao").hidden = true;

await listarProdutos();
}

    listarProdutos();
    return;
}
// MÓDULO DE ESTOQUE
if (pagina === "estoque") {

    conteudoPrincipal.innerHTML = `
        <header class="topo">
            <h2>Controle de Estoque</h2>
            <p>Gerencie entradas e saídas de mercadorias.</p>
        </header>

        <section class="bloco">
            <h3>Movimentar estoque</h3>

            <form id="form-estoque">

                <select id="produto-estoque" required>
                    <option value="">Selecione o produto</option>
                </select>

                <select id="tipo-movimento" required>
                    <option value="entrada">Entrada</option>
                    <option value="saida">Saída</option>
                </select>

                <input
                    type="number"
                    id="quantidade-estoque"
                    placeholder="Quantidade"
                    min="1"
                    step="1"
                    required
                >

                <input
                    type="text"
                    id="observacao-estoque"
                    placeholder="Observação (opcional)"
                >

                <button type="submit">Registrar movimentação</button>
            </form>
        </section>

        <section class="bloco">
            <h3>Estoque atual</h3>
            <input
                type="search"
                id="busca-estoque"
                placeholder="Buscar por nome, cor, tamanho ou código"
                aria-label="Buscar no estoque atual"
                autocomplete="off"
                style="width: 100%; min-height: 46px; padding: 11px 13px; border: 1px solid var(--cor-borda); border-radius: 8px; background: #ffffff; color: var(--cor-texto); font-size: 16px"
            >
            <div id="lista-estoque">Carregando...</div>
        </section>

        <section class="bloco">
            <h3>Histórico de movimentações</h3>
            <div id="historico-estoque">Carregando...</div>
        </section>
    `;

carregarProdutosEstoque();
     // CARREGAR PRODUTOS NO CAMPO DE ESTOQUE
async function carregarProdutosEstoque() {

    const seletor = document.getElementById("produto-estoque");

    const { data: usuario, error: erroUsuario } =
        await supabaseClient.auth.getUser();

    if (erroUsuario || !usuario.user) {
        seletor.innerHTML = '<option value="">Usuário não autenticado</option>';
        return;
    }

    const { data, error } = await supabaseClient
        .from("produtos")
        .select("id, nome, quantidade")
        .eq("user_id", usuario.user.id);

    if (error) {
        console.error("Erro ao buscar produtos:", error);
        seletor.innerHTML = '<option value="">Erro ao carregar produtos</option>';
        return;
    }

   seletor.innerHTML = '<option value="">Selecione o produto</option>';
   (data || []).forEach(produto => {
    const opcao = document.createElement("option");
    opcao.value = produto.id;
    opcao.textContent = produto.nome + " (Estoque: " + produto.quantidade + ")";
    seletor.appendChild(opcao);
});

}

// REGISTRAR MOVIMENTAÇÃO DE ESTOQUE

const formularioEstoque = document.getElementById("form-estoque");
let registrandoMovimentacao = false;

formularioEstoque.addEventListener("submit", async (event) => {
    event.preventDefault();

    // Impede um segundo envio enquanto a movimentação anterior está sendo registrada
    if (registrandoMovimentacao) return;

    registrandoMovimentacao = true;
    const botaoRegistrar = formularioEstoque.querySelector('button[type="submit"]');
    botaoRegistrar.disabled = true;

    try {
        await registrarMovimentacao();
    } catch (erro) {
        console.error("Erro ao registrar movimentação:", erro);
        alert("Erro ao registrar movimentação.");
    } finally {
        registrandoMovimentacao = false;
        botaoRegistrar.disabled = false;
    }
});

async function registrarMovimentacao() {
    const produtoId = document.getElementById("produto-estoque").value;
    const tipo = document.getElementById("tipo-movimento").value;
    const quantidade = Number(document.getElementById("quantidade-estoque").value);
    const observacao = document.getElementById("observacao-estoque").value;

    if (!produtoId || !Number.isInteger(quantidade) || quantidade <= 0) {
        alert("Selecione um produto e informe uma quantidade válida.");
        return;
    }

    const { data: usuario, error: erroUsuario } =
        await supabaseClient.auth.getUser();

    if (erroUsuario || !usuario.user) {
        alert("Usuário não autenticado.");
        return;
    }

    const user = usuario.user;

    // Buscar produto
    const { data: produto, error: erroProduto } = await supabaseClient
        .from("produtos")
        .select("id, nome, quantidade")
        .eq("id", produtoId)
        .eq("user_id", user.id)
        .single();

    if (erroProduto || !produto) {
        alert("Erro ao localizar o produto.");
        return;
    }

    const estoqueAtual = Number(produto.quantidade || 0);

    let novoEstoque;

    if (tipo === "saida") {
        if (quantidade > estoqueAtual) {
            alert("Estoque insuficiente!");
            return;
        }

        novoEstoque = estoqueAtual - quantidade;
    } else {
        novoEstoque = estoqueAtual + quantidade;
    }

    // Registrar movimentação
    const { data: movimento, error: erroMovimento } =
        await supabaseClient
            .from("movimentacoes_estoque")
            .insert({
                produto_id: produto.id,
                user_id: user.id,
                tipo: tipo,
                quantidade: quantidade,
                observacao: observacao
            })
            .select("id")
            .single();

    if (erroMovimento) {
        console.error(erroMovimento);
        alert("Erro ao registrar movimentação.");
        return;
    }

    // Atualizar quantidade do produto
    const { error: erroAtualizacao } = await supabaseClient
        .from("produtos")
        .update({ quantidade: novoEstoque })
        .eq("id", produto.id)
        .eq("user_id", user.id);

    if (erroAtualizacao) {
        console.error(erroAtualizacao);

        await supabaseClient
            .from("movimentacoes_estoque")
            .delete()
            .eq("id", movimento.id)
            .eq("user_id", user.id);

        alert("Não foi possível atualizar o estoque.");
        return;
    }

    alert("Movimentação registrada com sucesso!");

    formularioEstoque.reset();

    await carregarProdutosEstoque();
    await atualizarEstoqueAtual();
    await atualizarHistoricoEstoque();
}

// CARREGAR ESTOQUE ATUAL
let produtosEstoqueAtual = null;

// Minúsculas e sem acento: "calca" encontra "Calça"
function textoParaBusca(texto) {
    return String(texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

// Cada palavra digitada precisa ser o começo de alguma palavra do produto
function mostrarEstoqueAtual() {
    const lista = document.getElementById("lista-estoque");
    if (!lista || !produtosEstoqueAtual) return;

    const separador = /[^a-z0-9]+/;
    const termos = textoParaBusca(document.getElementById("busca-estoque").value)
        .split(separador).filter(Boolean);

    const encontrados = produtosEstoqueAtual.filter(produto => {
        const palavras = textoParaBusca(
            [descricaoProduto(produto), produto.codigo, produto.categoria].join(" ")
        ).split(separador);
        return termos.every(termo => palavras.some(palavra => palavra.startsWith(termo)));
    });

    if (encontrados.length === 0) {
        lista.textContent = termos.length > 0
            ? "Nenhum produto encontrado."
            : "Nenhum produto cadastrado.";
        return;
    }

    lista.innerHTML = encontrados.map(produto =>
        "<p>" + escaparHtml(descricaoProduto(produto)) + " - Estoque: " + escaparHtml(produto.quantidade) + "</p>"
    ).join("");
}

async function atualizarEstoqueAtual() {
    const lista = document.getElementById("lista-estoque");

    const { data: usuario } = await supabaseClient.auth.getUser();

    if (!usuario.user) return;

    const { data, error } = await supabaseClient
        .from("produtos")
        .select("nome, cor, tamanho, codigo, categoria, quantidade")
        .eq("user_id", usuario.user.id);

    if (error) {
        lista.textContent = "Erro ao carregar estoque.";
        console.error(error);
        return;
    }

    produtosEstoqueAtual = data || [];
    mostrarEstoqueAtual();
}

// CARREGAR HISTÓRICO
async function atualizarHistoricoEstoque() {
    const lista = document.getElementById("historico-estoque");

    const { data: usuario } = await supabaseClient.auth.getUser();

    if (!usuario.user) return;

    const { data, error } = await supabaseClient
        .from("movimentacoes_estoque")
        .select("tipo, quantidade, observacao, created_at, produto_id")
        .eq("user_id", usuario.user.id)
        .order("created_at", { ascending: false });

    if (error) {
        lista.textContent = "Erro ao carregar histórico.";
        console.error(error);
        return;
    }

    const { data: produtos } = await supabaseClient
        .from("produtos")
        .select("id, nome")
        .eq("user_id", usuario.user.id);

    const nomes = Object.fromEntries(
        (produtos || []).map(p => [p.id, p.nome])
    );

    lista.innerHTML = data.map(item => `
        <p>
            ${escaparHtml(String(item.tipo).toUpperCase())} —
            ${escaparHtml(nomes[item.produto_id] || "Produto")}:
            ${escaparHtml(item.quantidade)} unidades
            ${escaparHtml(item.observacao || "")}
        </p>
    `).join("") || "Nenhuma movimentação registrada.";
}

// CARREGAR INFORMAÇÕES INICIAIS
document.getElementById("busca-estoque").addEventListener("input", mostrarEstoqueAtual);
atualizarEstoqueAtual();
atualizarHistoricoEstoque();

    return;
}
        const informacao = paginas[pagina];
        // MÓDULO DE VENDAS
if (pagina === "vendas") {
    conteudoPrincipal.innerHTML = `
        <header class="topo">
            <h2>Vendas</h2>
            <p>Registre e acompanhe as vendas da VIIH STORE.</p>
        </header>

        <section class="bloco">
            <h3>Registrar nova venda</h3>

            <form id="form-venda">

                <label>Cliente</label>
                <select id="cliente-venda">
                    <option value="">Selecione o cliente</option>
                </select>

                <label>Produto</label>
                <select id="produto-venda" required>
                    <option value="">Selecione o produto</option>
                </select>

                <div id="campo-cor-venda" hidden></div>

                <label>Quantidade</label>
                <input
                    type="number"
                    id="quantidade-venda"
                    min="1"
                    step="1"
                    required
                >

                <label>Desconto</label>
                <input
                    type="number"
                    id="desconto-venda"
                    min="0"
                    step="0.01"
                    value="0"
                >

                <label>Forma de pagamento</label>
                <select id="pagamento-venda" required>
                    <option value="">Selecione</option>
                    <option value="Dinheiro">Dinheiro</option>
                    <option value="Pix">Pix</option>
                    <option value="Cartão de crédito">Cartão de crédito</option>
                    <option value="Cartão de débito">Cartão de débito</option>
                </select>

                <label>Observação</label>
                <input
                    type="text"
                    id="observacao-venda"
                    placeholder="Observação (opcional)"
                >

                <h3 id="total-venda">Total: R$ 0,00</h3>

                <button type="submit">
                    Finalizar venda
                </button>

            </form>
        </section>

        <section class="bloco">
            <h3>Histórico de vendas</h3>
            <div id="historico-vendas">
                Carregando vendas...
            </div>
        </section>
    `;
// CARREGAR PRODUTOS NO CAMPO DE VENDAS
    async function carregarProdutosVenda() {
        const seletor = document.getElementById("produto-venda");

        const { data: usuario, error: erroUsuario } =
            await supabaseClient.auth.getUser();

        if (erroUsuario || !usuario.user) {
            seletor.innerHTML =
                '<option value="">Usuário não autenticado</option>';
            return;
        }

        const { data, error } = await supabaseClient
            .from("produtos")
            .select("id, nome, cor, tamanho, quantidade, preco")
            .eq("user_id", usuario.user.id);

        if (error) {
            console.error("Erro ao carregar produtos:", error);
            seletor.innerHTML =
                '<option value="">Erro ao carregar produtos</option>';
            return;
        }

        seletor.innerHTML =
            '<option value="">Selecione o produto</option>';

        (data || []).forEach(produto => {
            const opcao = document.createElement("option");
            opcao.value = produto.id;
            opcao.dataset.preco = produto.preco;
            opcao.dataset.cor = String(produto.cor ?? "").trim();
            // O value é o ID exato do cadastro: só o estoque dele é baixado
            opcao.textContent =
                descricaoProduto(produto) + " - Estoque: " +
                produto.quantidade + " - R$ " +
                Number(produto.preco).toFixed(2);

            seletor.appendChild(opcao);
        });
    }
// CARREGAR CLIENTES NO CAMPO DE VENDAS
async function carregarClientesVenda() {
    const seletor = document.getElementById("cliente-venda");

    const { data: usuario } = await supabaseClient.auth.getUser();

    if (!usuario.user) {
        seletor.innerHTML = '<option value="">Usuário não autenticado</option>';
        return;
    }

    const { data, error } = await supabaseClient
        .from("clientes")
        .select("id, nome")
        .eq("user_id", usuario.user.id);

    if (error) {
        console.error("Erro ao carregar clientes:", error);
        seletor.innerHTML = '<option value="">Erro ao carregar clientes</option>';
        return;
    }

    seletor.innerHTML = '<option value="">Selecione o cliente</option>';

    (data || []).forEach(cliente => {
        const opcao = document.createElement("option");
        opcao.value = cliente.id;
        opcao.textContent = cliente.nome;
        seletor.appendChild(opcao);
    });
}
    carregarProdutosVenda();
    carregarClientesVenda();
    // CALCULAR TOTAL AUTOMATICAMENTE
    const formularioVenda = document.getElementById("form-venda");
    const produtoVenda = document.getElementById("produto-venda");
    const quantidadeVenda = document.getElementById("quantidade-venda");
    const descontoVenda = document.getElementById("desconto-venda");
    const totalVenda = document.getElementById("total-venda");

    function atualizarTotalVenda() {
        const preco = Number(
            produtoVenda.selectedOptions[0]?.dataset.preco || 0
        );

        const quantidade = Number(quantidadeVenda.value || 0);
        const desconto = Math.max(0, Number(descontoVenda.value || 0));

        const total = Math.max(0, (preco * quantidade) - desconto);

        totalVenda.textContent = "Total: " +
            total.toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });
    }

    // Só aparece quando o cadastro junta várias cores: pergunta qual foi vendida
    function atualizarCorVenda() {
        const area = document.getElementById("campo-cor-venda");
        const cor = produtoVenda.selectedOptions[0]?.dataset.cor || "";
        const cores = listaDeCores(cor);

        area.replaceChildren();
        area.hidden = cores.length < 2 && !corGenerica(cor);
        // "contents" deixa rótulo e campo com o mesmo espaçamento dos outros do formulário
        area.style.display = area.hidden ? "none" : "contents";
        if (area.hidden) return;

        const rotulo = document.createElement("label");
        rotulo.htmlFor = "cor-venda";
        rotulo.textContent = "Cor vendida";

        let campo;
        if (cores.length > 1) {
            campo = document.createElement("select");
            campo.add(new Option("Selecione a cor", ""));
            cores.forEach(c => campo.add(new Option(c, c)));
        } else {
            campo = document.createElement("input");
            campo.type = "text";
            campo.placeholder = "Ex.: Preto";
        }

        campo.id = "cor-venda";
        campo.required = true;
        area.append(rotulo, campo);
    }

    produtoVenda.addEventListener("change", atualizarCorVenda);
    formularioVenda.addEventListener("reset", () => setTimeout(atualizarCorVenda));
    produtoVenda.addEventListener("change", atualizarTotalVenda);
    quantidadeVenda.addEventListener("input", atualizarTotalVenda);
    descontoVenda.addEventListener("input", atualizarTotalVenda);
// FINALIZAR E REGISTRAR VENDA

formularioVenda.addEventListener("submit", async (event) => {
    event.preventDefault();

    const botao = formularioVenda.querySelector('button[type="submit"]');
    botao.disabled = true;

    try {
        const { data: usuario, error: erroUsuario } =
            await supabaseClient.auth.getUser();

        if (erroUsuario || !usuario.user) {
            throw new Error("Usuário não autenticado.");
        }

        const user = usuario.user;

        const clienteId = document.getElementById("cliente-venda").value;
        const produtoId = produtoVenda.value;
        const quantidade = Number(quantidadeVenda.value);
        const desconto = Number(descontoVenda.value || 0);
        const pagamento = document.getElementById("pagamento-venda").value;
        const observacao = document.getElementById("observacao-venda").value;

        if (!produtoId || !Number.isInteger(quantidade) || quantidade <= 0) {
            throw new Error("Selecione um produto e informe uma quantidade válida.");
        }

        if (!pagamento) {
            throw new Error("Selecione a forma de pagamento.");
        }

        // Buscar produto no banco
        const { data: produto, error: erroProduto } = await supabaseClient
            .from("produtos")
            .select("id, nome, cor, tamanho, quantidade, preco")
            .eq("id", produtoId)
            .eq("user_id", user.id)
            .single();

        if (erroProduto || !produto) {
            throw new Error("Não foi possível localizar o produto.");
        }

        // Cadastro com várias cores: vale a cor escolhida na venda
        const cores = listaDeCores(produto.cor);
        let corVendida = String(produto.cor ?? "").trim();

        if (cores.length > 1 || corGenerica(produto.cor)) {
            corVendida = document.getElementById("cor-venda")?.value.trim() || "";

            if (!corVendida || corGenerica(corVendida) || listaDeCores(corVendida).length > 1 ||
                (cores.length > 1 && !cores.includes(corVendida))) {
                throw new Error("Informe uma única cor vendida. Se o campo de cor não aparecer, abra a aba Vendas novamente.");
            }
        }

        const estoqueAtual = Number(produto.quantidade);
        const preco = Number(produto.preco);
        const subtotal = preco * quantidade;

        if (quantidade > estoqueAtual) {
            throw new Error("Estoque insuficiente para realizar a venda.");
        }

        if (!Number.isFinite(desconto) || desconto < 0 || desconto > subtotal) {
            throw new Error("Informe um desconto válido.");
        }

        const total = subtotal - desconto;

        // Registrar venda
        const { data: venda, error: erroVenda } = await supabaseClient
            .from("vendas")
            .insert({
                cliente_id: clienteId || null,
                user_id: user.id,
                subtotal: subtotal,
                desconto: desconto,
                total: total,
                forma_pagamento: pagamento,
                observacao: observacao
            })
            .select("id")
            .single();

        if (erroVenda) {
            throw erroVenda;
        }

        // Registrar item da venda
        const { error: erroItem } = await supabaseClient
            .from("itens_venda")
            .insert({
                venda_id: venda.id,
                produto_id: produto.id,
                user_id: user.id,
                nome_produto: produto.nome,
                // Cópia do momento da venda: editar o produto depois não muda o histórico
                cor_produto: corVendida,
                tamanho_produto: String(produto.tamanho ?? "").trim(),
                quantidade: quantidade,
                preco_unitario: preco,
                subtotal: subtotal
            });

        if (erroItem) {
            console.error(erroItem);

            await supabaseClient
                .from("vendas")
                .delete()
                .eq("id", venda.id)
                .eq("user_id", user.id);

            throw erroItem;
        }

        // Atualizar estoque
        const { error: erroEstoque } = await supabaseClient
            .from("produtos")
            .update({
                quantidade: estoqueAtual - quantidade
            })
            .eq("id", produto.id)
            .eq("user_id", user.id);

        if (erroEstoque) {
            console.error(erroEstoque);

            await supabaseClient
                .from("itens_venda")
                .delete()
                .eq("venda_id", venda.id)
                .eq("user_id", user.id);

            await supabaseClient
                .from("vendas")
                .delete()
                .eq("id", venda.id)
                .eq("user_id", user.id);

            throw erroEstoque;
        }

        alert("Venda realizada com sucesso!");

        formularioVenda.reset();

        // A venda já foi gravada: uma falha ao recarregar as listas (por exemplo,
        // se a pessoa trocou de aba) não deve aparecer como falha da venda.
        try {
            atualizarTotalVenda();
            await carregarProdutosVenda();
            await carregarHistoricoVendas();
        } catch (erroAtualizacaoTela) {
            console.error("Venda registrada, mas a tela não foi atualizada:", erroAtualizacaoTela);
        }

    } catch (erro) {
        console.error("Erro ao finalizar venda:", erro);
        alert("Não foi possível finalizar a venda: " + erro.message);

    } finally {
        botao.disabled = false;
    }
});
// CARREGAR HISTÓRICO DE VENDAS
async function carregarHistoricoVendas() {
    const lista = document.getElementById("historico-vendas");

    lista.textContent = "Carregando vendas...";

    const { data: usuario } = await supabaseClient.auth.getUser();

    if (!usuario.user) {
        lista.textContent = "Usuário não autenticado.";
        return;
    }

    const { data: vendas, error } = await supabaseClient
        .from("vendas")
        .select("*")
        .eq("user_id", usuario.user.id)
        .eq("status", "concluida")
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error);
        lista.textContent = "Erro ao carregar vendas.";
        return;
    }

    if (!vendas || vendas.length === 0) {
        lista.textContent = "Nenhuma venda registrada.";
        return;
    }

    const { data: clientes } = await supabaseClient
        .from("clientes")
        .select("id, nome")
        .eq("user_id", usuario.user.id);

    const ids = vendas.map(v => v.id);

    const { data: itens } = await supabaseClient
        .from("itens_venda")
        .select("*")
        .in("venda_id", ids);

    const nomesClientes = Object.fromEntries(
        (clientes || []).map(c => [c.id, c.nome])
    );

    lista.innerHTML = "";

    vendas.forEach(venda => {
        const bloco = document.createElement("div");
        bloco.className = "item-lista";

        const cliente = document.createElement("strong");
        cliente.textContent =
            "Cliente: " + (nomesClientes[venda.cliente_id] || "Não informado");

        bloco.appendChild(cliente);

        (itens || [])
            .filter(item => item.venda_id === venda.id)
            .forEach(item => {
                const produto = document.createElement("p");
                produto.textContent =
                    [item.nome_produto, corItemVendido(item), tamanhoItemVendido(item)]
                        .filter(Boolean).join(" | ") +
                    " - Quantidade: " + item.quantidade;

                bloco.appendChild(produto);
            });

        const total = document.createElement("p");
        total.textContent =
            "Total: " + Number(venda.total).toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });

        bloco.appendChild(total);

        const data = document.createElement("p");
        data.textContent =
            "Data: " + new Date(venda.created_at).toLocaleString("pt-BR");

        bloco.appendChild(data);

        const botaoDetalhes = document.createElement("button");

botaoDetalhes.textContent = "Ver detalhes";

botaoDetalhes.addEventListener("click", () => {

    const itensVenda = (itens || [])
        .filter(item => item.venda_id === venda.id);

    const produtosTexto = itensVenda.map(item =>
        `${item.nome_produto}
Cor: ${corItemVendido(item)}
Tamanho: ${tamanhoItemVendido(item) || "Não se aplica"}
Quantidade: ${item.quantidade}
Preço unitário: ${Number(item.preco_unitario).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        })}`
    ).join("\n\n");

    const detalhes = `
DETALHES DA VENDA

Cliente: ${nomesClientes[venda.cliente_id] || "Não informado"}

Produtos:
${produtosTexto}

Subtotal: ${Number(venda.subtotal).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}

Desconto: ${Number(venda.desconto).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}

Total: ${Number(venda.total).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}

Pagamento: ${venda.forma_pagamento || "Não informado"}

Observação: ${venda.observacao || "Nenhuma"}

Data: ${new Date(venda.created_at).toLocaleString("pt-BR")}
`;

    const modal = document.createElement("div");

Object.assign(modal.style, {
    position: "fixed",
    inset: "0",
    background: "rgba(0,0,0,0.65)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: "9999",
    padding: "20px"
});

const caixa = document.createElement("div");

Object.assign(caixa.style, {
    background: "#ffffff",
    color: "#333333",
    width: "100%",
    maxWidth: "500px",
    padding: "25px",
    borderRadius: "16px",
    boxShadow: "0 10px 35px rgba(0,0,0,0.3)",
    maxHeight: "85vh",
    overflowY: "auto"
});

const titulo = document.createElement("h2");
titulo.textContent = "VIIH STORE | Detalhes da venda";
titulo.style.color = "var(--cor-texto)";

const conteudo = document.createElement("pre");
conteudo.textContent = detalhes;

Object.assign(conteudo.style, {
    whiteSpace: "pre-wrap",
    fontFamily: "Arial, sans-serif",
    fontSize: "15px",
    lineHeight: "1.7"
});

const fechar = document.createElement("button");
fechar.textContent = "Fechar";
fechar.type = "button";
// Cores e estados (hover, foco, pressionado) vêm do botão secundário em css/painel.css
fechar.className = "btn-secundario";

Object.assign(fechar.style, {
    padding: "12px 25px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "15px",
    marginTop: "15px"
});

fechar.addEventListener("click", () => {
    modal.remove();
});

caixa.appendChild(titulo);
caixa.appendChild(conteudo);
caixa.appendChild(fechar);
modal.appendChild(caixa);
document.body.appendChild(modal);
});

        const itensDaVenda = (itens || []).filter(item => item.venda_id === venda.id);

        const botaoEditar = botaoComIcone("Editar", "#2563eb",
            '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>');
        botaoEditar.addEventListener("click", () => {
            abrirEdicaoVenda(venda, itensDaVenda[0], clientes || [], botaoEditar);
        });

        const botaoExcluir = botaoComIcone("Excluir", "#dc2626",
            '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5"/><path d="M14 11v5"/>');
        botaoExcluir.addEventListener("click", () => {
            confirmarExclusaoVenda(venda, itensDaVenda, nomesClientes[venda.cliente_id]);
        });

        const acoes = document.createElement("div");
        Object.assign(acoes.style, { display: "flex", flexWrap: "wrap", columnGap: "10px" });
        acoes.appendChild(botaoDetalhes);
        // O sistema registra um produto por venda; só esse formato pode ser editado
        if (itensDaVenda.length === 1) acoes.appendChild(botaoEditar);
        acoes.appendChild(botaoExcluir);

        bloco.appendChild(acoes);
        lista.appendChild(bloco);
    });
}

// EDITAR E EXCLUIR VENDAS
// Estoque, venda e auditoria mudam juntos no banco, em uma operação única
// (supabase/migrations/20261217180000_cancelar_editar_venda_auditoria.sql).
function mensagemErroVenda(erro) {
    return erro.code === "PGRST202"
        ? "a atualização do banco de dados ainda não foi instalada."
        : erro.message;
}

function botaoComIcone(texto, corFundo, desenho) {
    const botao = document.createElement("button");
    botao.type = "button";
    Object.assign(botao.style, {
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        backgroundColor: corFundo,
        color: "#ffffff"
    });
    botao.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
            aria-hidden="true">${desenho}</svg>`;
    botao.append(texto);
    return botao;
}

// Janela com o visual dos blocos do painel. Não fecha enquanto estiver salvando.
function criarJanelaVenda(conteudo) {
    const janela = document.createElement("dialog");
    janela.className = "bloco";
    Object.assign(janela.style, {
        margin: "auto",
        width: "calc(100% - 32px)",
        maxWidth: "500px",
        maxHeight: "90vh",
        overflowY: "auto"
    });
    janela.innerHTML = conteudo;

    const cancelar = janela.querySelector("[data-cancelar]");
    // O estilo dos formulários pintaria este botão igual ao principal
    Object.assign(cancelar.style, {
        background: "#ffffff",
        color: "var(--cor-principal)",
        border: "1px solid var(--cor-borda)"
    });
    cancelar.addEventListener("click", () => janela.remove());
    janela.addEventListener("cancel", evento => {
        evento.preventDefault();
        if (!cancelar.disabled) janela.remove();
    });

    return janela;
}

// Envia a operação bloqueando os botões da janela. Devolve true se deu certo.
async function enviarOperacaoVenda(janela, funcao, parametros, inicioDoErro) {
    const botoes = [...janela.querySelectorAll("button")];
    if (botoes.some(botao => botao.disabled)) return false;

    const principal = janela.querySelector('button[type="submit"]');
    const texto = principal.textContent;
    botoes.forEach(botao => botao.disabled = true);
    principal.textContent = "Aguarde...";

    try {
        const { error } = await supabaseClient.rpc(funcao, parametros);
        if (error) throw error;
    } catch (erro) {
        console.error(inicioDoErro, erro);
        alert(inicioDoErro + " " + mensagemErroVenda(erro));
        botoes.forEach(botao => botao.disabled = false);
        principal.textContent = texto;
        return false;
    }

    janela.remove();
    return true;
}

async function recarregarVendas() {
    if (!formularioVenda.isConnected) return;

    // Atualiza o estoque na lista de produtos sem perder uma venda que esteja sendo preenchida
    const produtoSelecionado = produtoVenda.value;
    await carregarProdutosVenda();
    if (produtoVenda.value !== produtoSelecionado) {
        produtoVenda.value = produtoSelecionado;
    }
    atualizarTotalVenda();
    await carregarHistoricoVendas();
}

function confirmarExclusaoVenda(venda, itensDaVenda, nomeCliente) {
    const janela = criarJanelaVenda(`
        <h3>Excluir venda</h3>
        <form id="form-excluir-venda">
            <p id="excluir-venda-resumo" style="white-space: pre-line; line-height: 1.8"></p>
            <p>As peças voltam para o estoque, e a venda sai do histórico, do financeiro e dos relatórios.</p>
            <button type="submit">Confirmar exclusão</button>
            <button type="button" data-cancelar autofocus>Cancelar</button>
        </form>
    `);

    janela.querySelector("#excluir-venda-resumo").textContent = [
        "Cliente: " + (nomeCliente || "Não informado"),
        ...itensDaVenda.map(item =>
            "Produto: " + [item.nome_produto, corItemVendido(item), tamanhoItemVendido(item)]
                .filter(Boolean).join(" | ") + " - Quantidade: " + item.quantidade
        ),
        "Total: " + Number(venda.total).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
        "Data: " + new Date(venda.created_at).toLocaleString("pt-BR")
    ].join("\n");
    janela.querySelector('button[type="submit"]').style.background = "#dc2626";

    janela.querySelector("form").addEventListener("submit", async (event) => {
        event.preventDefault();

        const excluiu = await enviarOperacaoVenda(
            janela, "cancelar_venda", { p_venda_id: venda.id }, "Não foi possível excluir a venda:"
        );
        if (!excluiu) return;

        alert("Venda excluída e estoque atualizado!");
        await recarregarVendas();
    });

    document.body.appendChild(janela);
    janela.showModal();
}

async function abrirEdicaoVenda(venda, item, clientes, botaoAbrir) {
    botaoAbrir.disabled = true;
    const { data: produtos, error: erroProdutos } = await supabaseClient
        .from("produtos")
        .select("id, nome, codigo, cor, tamanho, quantidade, preco")
        .eq("user_id", venda.user_id);
    botaoAbrir.disabled = false;

    const produtoOriginal = (produtos || []).find(p => p.id === item.produto_id);
    if (erroProdutos || !produtoOriginal) {
        console.error("Erro ao carregar produtos para a edição:", erroProdutos);
        alert("Não foi possível abrir a edição. Verifique sua conexão e tente novamente.");
        return;
    }
    if (!botaoAbrir.isConnected) return;

    const janela = criarJanelaVenda(`
        <h3>Editar venda</h3>
        <form id="form-editar-venda">
            <label for="editar-venda-cliente">Cliente</label>
            <select id="editar-venda-cliente">
                <option value="">Não informado</option>
            </select>

            <label for="editar-venda-produto">Produto</label>
            <select id="editar-venda-produto" required></select>

            <label for="editar-venda-cor">Cor</label>
            <select id="editar-venda-cor"></select>
            <input type="text" id="editar-venda-cor-digitada" placeholder="Digite a cor vendida. Ex.: Preto"
                aria-label="Cor vendida" hidden>

            <label for="editar-venda-tamanho">Tamanho</label>
            <select id="editar-venda-tamanho"></select>

            <label for="editar-venda-quantidade">Quantidade</label>
            <input type="number" id="editar-venda-quantidade" min="1" step="1" required>

            <label for="editar-venda-preco">Preço unitário</label>
            <input type="number" id="editar-venda-preco" min="0" step="0.01" required>

            <label for="editar-venda-desconto">Desconto</label>
            <input type="number" id="editar-venda-desconto" min="0" step="0.01" required>

            <label for="editar-venda-pagamento">Forma de pagamento</label>
            <select id="editar-venda-pagamento" required></select>

            <label for="editar-venda-observacao">Observações</label>
            <input type="text" id="editar-venda-observacao" placeholder="Observação (opcional)">

            <h3 id="editar-venda-total"></h3>

            <button type="submit">Salvar alterações</button>
            <button type="button" data-cancelar>Cancelar</button>
        </form>
    `);

    const campo = nome => janela.querySelector("#editar-venda-" + nome);
    const chave = texto => String(texto ?? "").trim().replace(/\s+/g, " ").toLowerCase();
    const nomeOriginal = chave(produtoOriginal.nome);

    // Cada variação aponta para o cadastro exato de onde o estoque sai
    function variacoesDoProduto(nome) {
        const variacoes = produtos.filter(p => chave(p.nome) === nome).flatMap(produto => {
            const tamanho = String(produto.tamanho ?? "").trim();
            const comum = { produto, tamanho, rotuloTamanho: descricaoTamanho(tamanho) || "Não se aplica" };

            if (corGenerica(produto.cor)) {
                return [{ ...comum, digitar: true, rotuloCor: "Outra cor (digitar)" }];
            }
            const cores = listaDeCores(produto.cor);
            return (cores.length > 0 ? cores : [""])
                .map(cor => ({ ...comum, cor, rotuloCor: cor || "Cor não informada" }));
        });

        if (nome !== nomeOriginal) return variacoes;

        // Como está registrado na venda: cor e tamanho null = não mudar
        const registrada = {
            produto: produtoOriginal,
            cor: null,
            tamanho: null,
            rotuloCor: corItemVendido(item),
            rotuloTamanho: tamanhoItemVendido(item) || "Não se aplica"
        };
        return [registrada, ...variacoes.filter(v =>
            v.produto.id !== produtoOriginal.id ||
            chave(v.rotuloCor) !== chave(registrada.rotuloCor) ||
            v.rotuloTamanho !== registrada.rotuloTamanho
        )];
    }

    let variacoes = [];
    const variacaoEscolhida = () => variacoes[Number(campo("tamanho").value)];

    function atualizarTotalEdicao() {
        const total = Number(campo("preco").value || 0) * Number(campo("quantidade").value || 0) -
            Number(campo("desconto").value || 0);
        campo("total").textContent = "Total: " +
            Math.max(0, total).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    }

    function aoMudarTamanho() {
        const { digitar, produto } = variacaoEscolhida();
        campo("cor-digitada").hidden = !digitar;
        campo("cor-digitada").required = Boolean(digitar);

        // Mesmo produto: mantém o preço cobrado. Outro produto: usa o preço do cadastro.
        if (campo("produto").value !== nomeOriginal) campo("preco").value = Number(produto.preco || 0);
        atualizarTotalEdicao();
    }

    function aoMudarCor() {
        const daCor = variacoes.filter(v => chave(v.rotuloCor) === campo("cor").value);
        campo("tamanho").replaceChildren(...daCor.map(v => {
            const repetido = daCor.filter(o => o.rotuloTamanho === v.rotuloTamanho).length > 1;
            return new Option(
                v.rotuloTamanho +
                (repetido && v.produto.codigo ? " | Código: " + v.produto.codigo : "") +
                " - Estoque: " + (v.produto.quantidade ?? 0),
                variacoes.indexOf(v)
            );
        }));
        aoMudarTamanho();
    }

    function aoMudarProduto() {
        variacoes = variacoesDoProduto(campo("produto").value);
        const cores = new Map();
        variacoes.forEach(({ rotuloCor }) => {
            if (!cores.has(chave(rotuloCor))) cores.set(chave(rotuloCor), rotuloCor);
        });
        campo("cor").replaceChildren(...[...cores].map(([valor, texto]) => new Option(texto, valor)));
        campo("preco").value = Number(item.preco_unitario);
        aoMudarCor();
    }

    clientes.forEach(c => campo("cliente").add(new Option(c.nome, c.id)));
    // Se a lista de clientes não carregou, não perde o cliente da venda
    if (venda.cliente_id && !clientes.some(c => c.id === venda.cliente_id)) {
        campo("cliente").add(new Option("Cliente atual", venda.cliente_id));
    }
    [...document.getElementById("pagamento-venda").options].forEach(opcao => {
        campo("pagamento").add(new Option(opcao.textContent, opcao.value));
    });
    [...new Map(produtos.map(p => [chave(p.nome), p.nome]))]
        .sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))
        .forEach(([valor, nome]) => campo("produto").add(new Option(nome, valor)));

    campo("cliente").value = venda.cliente_id ?? "";
    campo("produto").value = nomeOriginal;
    campo("quantidade").value = item.quantidade;
    campo("desconto").value = Number(venda.desconto || 0);
    campo("pagamento").value = venda.forma_pagamento || "";
    campo("observacao").value = venda.observacao || "";
    aoMudarProduto();

    campo("produto").addEventListener("change", aoMudarProduto);
    campo("cor").addEventListener("change", aoMudarCor);
    campo("tamanho").addEventListener("change", aoMudarTamanho);
    ["quantidade", "preco", "desconto"].forEach(nome =>
        campo(nome).addEventListener("input", atualizarTotalEdicao)
    );

    janela.querySelector("form").addEventListener("submit", async (event) => {
        event.preventDefault();

        const variacao = variacaoEscolhida();
        const cor = variacao.digitar ? campo("cor-digitada").value.trim() : variacao.cor;

        if (variacao.digitar && (!cor || corGenerica(cor) || listaDeCores(cor).length !== 1)) {
            alert("Informe uma única cor vendida.");
            return;
        }

        const salvou = await enviarOperacaoVenda(janela, "atualizar_venda", {
            p_venda_id: venda.id,
            p_cliente_id: campo("cliente").value || null,
            p_produto_id: variacao.produto.id,
            p_cor: cor,
            p_tamanho: variacao.tamanho,
            p_quantidade: Number(campo("quantidade").value),
            p_preco_unitario: Number(campo("preco").value),
            p_desconto: Number(campo("desconto").value),
            p_forma_pagamento: campo("pagamento").value,
            p_observacao: campo("observacao").value
        }, "Não foi possível salvar:");
        if (!salvou) return;

        alert("Venda atualizada com sucesso!");
        await recarregarVendas();
    });

    document.body.appendChild(janela);
    janela.showModal();
}

carregarHistoricoVendas();
    return;
}

       
// MÓDULO DE CLIENTES
if (pagina === "clientes") {

    conteudoPrincipal.innerHTML = `
        <header class="topo">
            <h2>Cadastro de Clientes</h2>
            <p>Gerencie os clientes da VIIH STORE.</p>
        </header>

        <section class="bloco">
            <h3>Novo Cliente</h3>

            <form id="form-cliente">

                <input type="text" id="nome-cliente"
                    placeholder="Nome completo" required>

                <input type="text" id="telefone-cliente"
                    placeholder="Telefone">

                <input type="email" id="email-cliente"
                    placeholder="E-mail">

                <input type="text" id="endereco-cliente"
                    placeholder="Endereço">

                <input type="text" id="observacoes-cliente"
                    placeholder="Observações">

                <button type="submit">Cadastrar Cliente</button>
            </form>
        </section>

        <section class="bloco">
            <h3>Clientes cadastrados</h3>
            <div id="lista-clientes">Carregando...</div>
        </section>
    `;

    async function carregarClientes() {
        const { data: usuario } =
            await supabaseClient.auth.getUser();

        if (!usuario.user) return;

        const { data, error } = await supabaseClient
            .from("clientes")
            .select("*")
            .eq("user_id", usuario.user.id)
            .order("created_at", { ascending: false });

        if (error) {
            console.error(error);
            return;
        }

        const lista = document.getElementById("lista-clientes");

        if (!lista) return; // a pessoa já saiu da aba Clientes

        lista.innerHTML = (data || []).map(cliente => `
            <div class="item-lista">
                <strong>${escaparHtml(cliente.nome)}</strong>
                <p>Telefone: ${escaparHtml(cliente.telefone || "-")}</p>
                <p>E-mail: ${escaparHtml(cliente.email || "-")}</p>
            </div>
        `).join("") || "Nenhum cliente cadastrado.";
    }

    const formularioCliente = document.getElementById("form-cliente");
    let salvandoCliente = false;

    formularioCliente.addEventListener("submit", async (event) => {

            event.preventDefault();

            // Impede um segundo envio enquanto o cadastro anterior está sendo salvo
            if (salvandoCliente) return;

            salvandoCliente = true;
            const botaoCadastrar = formularioCliente.querySelector('button[type="submit"]');
            botaoCadastrar.disabled = true;

            try {
                const { data: usuario } =
                    await supabaseClient.auth.getUser();

                if (!usuario.user) return;

                const { error } = await supabaseClient
                    .from("clientes")
                    .insert([{
                        nome: formularioCliente.querySelector("#nome-cliente").value,
                        telefone: formularioCliente.querySelector("#telefone-cliente").value,
                        email: formularioCliente.querySelector("#email-cliente").value,
                        endereco: formularioCliente.querySelector("#endereco-cliente").value,
                        observacoes: formularioCliente.querySelector("#observacoes-cliente").value,
                        user_id: usuario.user.id
                    }]);

                if (error) {
                    alert("Erro ao cadastrar cliente.");
                    console.error(error);
                    return;
                }

                alert("Cliente cadastrado com sucesso!");

                formularioCliente.reset();

                carregarClientes();
            } catch (erro) {
                alert("Erro ao cadastrar cliente.");
                console.error(erro);
            } finally {
                salvandoCliente = false;
                botaoCadastrar.disabled = false;
            }
        });

    carregarClientes();

    return;
}
if (pagina === "financeiro") {
    conteudoPrincipal.innerHTML = `
        <header class="topo">
            <h2>Financeiro</h2>
            <p>Controle financeiro da VIIH STORE</p>
        </header>

        <section class="bloco">
            <h3>Resumo financeiro</h3>
            <div id="resumo-financeiro">
                Carregando informações...
            </div>
        </section>

        <section class="bloco">
            <h3>Histórico financeiro</h3>
            <div id="historico-financeiro">
                Carregando vendas...
            </div>
        </section>
    `;

    async function carregarFinanceiro() {
        const resumo = document.getElementById("resumo-financeiro");
        const historico = document.getElementById("historico-financeiro");

        const { data: { user }, error: erroUsuario } =
            await supabaseClient.auth.getUser();

        if (erroUsuario || !user) {
            resumo.textContent = "Usuário não autenticado.";
            return;
        }

        // Busca paginada: o Supabase devolve no máximo 1000 linhas por consulta
        const { data: vendas, error } = await buscarVendasAtivas(user.id);

        if (error) {
            console.error(error);
            resumo.textContent = "Erro ao carregar financeiro.";
            return;
        }

        vendas.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        const lista = vendas || [];
        const hoje = new Date();

        const vendasHoje = lista.filter(v => {
            const data = new Date(v.created_at);
            return data.toDateString() === hoje.toDateString();
        });

        const vendasMes = lista.filter(v => {
            const data = new Date(v.created_at);
            return data.getMonth() === hoje.getMonth() &&
                   data.getFullYear() === hoje.getFullYear();
        });

        const somar = itens =>
            itens.reduce((total, v) => total + Number(v.total || 0), 0);

        const moeda = valor =>
            valor.toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });

        resumo.innerHTML = `
            <p>Total de vendas: <strong>${lista.length}</strong></p>
            <p>Faturamento de hoje: <strong>${moeda(somar(vendasHoje))}</strong></p>
            <p>Faturamento do mês: <strong>${moeda(somar(vendasMes))}</strong></p>
            <p>Faturamento total: <strong>${moeda(somar(lista))}</strong></p>
        `;

        historico.innerHTML = "";

        if (lista.length === 0) {
            historico.textContent = "Nenhuma venda registrada.";
            return;
        }

        lista.forEach(venda => {
            const item = document.createElement("div");
            item.className = "item-lista";

            item.textContent =
                `${new Date(venda.created_at).toLocaleString("pt-BR")} | ` +
                `${venda.forma_pagamento || "Não informado"} | ` +
                moeda(Number(venda.total || 0));

            historico.appendChild(item);
        });
    }

    carregarFinanceiro();
    return;
}

// MÓDULO DE RELATÓRIOS
if (pagina === "relatorios") {
    conteudoPrincipal.innerHTML = `
        <header class="topo">
            <h2>Relatórios</h2>
            <p>Relatórios de vendas da VIIH STORE.</p>
        </header>

        <section class="bloco">
            <h3>Resumo de vendas</h3>
            <div id="resumo-relatorios">
                Carregando informações...
            </div>
        </section>

        <section class="bloco">
            <h3>Vendas por cor</h3>

            <form id="form-vendas-cor">
                <label for="produto-cor">Produto (todas as cores e tamanhos)</label>
                <select id="produto-cor" required>
                    <option value="">Carregando produtos...</option>
                </select>

                <label for="inicio-cor">De</label>
                <input type="date" id="inicio-cor" required>

                <label for="fim-cor">Até</label>
                <input type="date" id="fim-cor" required>

                <button type="submit">Consultar</button>
            </form>

            <div id="resultado-vendas-cor" role="status" style="margin-top: 20px"></div>
        </section>

        <section class="bloco">
            <h3>Histórico de vendas</h3>
            <div id="lista-relatorios">
                Carregando vendas...
            </div>
        </section>
    `;

    async function carregarRelatorios() {

        const moeda = valor => Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
});

        const resumo = document.getElementById("resumo-relatorios");
        const lista = document.getElementById("lista-relatorios");

        const { data: { user } } =
            await supabaseClient.auth.getUser();

        if (!user) {
            resumo.textContent = "Usuário não autenticado.";
            return;
        }

        // Busca paginada: o Supabase devolve no máximo 1000 linhas por consulta
        const { data: vendas, error } = await buscarVendasAtivas(user.id);

        if (error) {
            resumo.textContent = "Erro ao carregar relatórios.";
            console.error(error);
            return;
        }

        vendas.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        const dados = vendas || [];

        const total = dados.reduce(
            (soma, venda) => soma + Number(venda.total || 0), 0
        );

        const hoje = new Date().toLocaleDateString("pt-BR");

        const vendasHoje = dados.filter(venda =>
            new Date(venda.created_at).toLocaleDateString("pt-BR") === hoje
        );

        const faturamentoHoje = vendasHoje.reduce(
            (soma, venda) => soma + Number(venda.total || 0), 0
        );

        resumo.innerHTML = `
            <p>Total de vendas: <strong>${dados.length}</strong></p>
            <p>Faturamento total: <strong>${moeda(total)}</strong></p>
            <p>Vendas de hoje: <strong>${vendasHoje.length}</strong></p>
            <p>Faturamento de hoje: <strong>${moeda(faturamentoHoje)}</strong></p>
        `;

        if (dados.length === 0) {
            lista.textContent = "Nenhuma venda registrada.";
            return;
        }

        lista.innerHTML = "";

        dados.forEach(venda => {
            const item = document.createElement("div");
            item.className = "item-lista";

           item.textContent =
    new Date(venda.created_at).toLocaleString("pt-BR") + " | " +
    (venda.forma_pagamento || "Não informado") + " | " +
    moeda(Number(venda.total || 0));

            lista.appendChild(item);
        });
    }

    // VENDAS POR COR (função vendas_por_cor do banco, em supabase/migrations)
    const formularioCor = document.getElementById("form-vendas-cor");
    const produtoCor = document.getElementById("produto-cor");
    const inicioCor = document.getElementById("inicio-cor");
    const fimCor = document.getElementById("fim-cor");
    const resultadoCor = document.getElementById("resultado-vendas-cor");

    // Período padrão: mês atual
    const dataParaCampo = data =>
        data.getFullYear() + "-" +
        String(data.getMonth() + 1).padStart(2, "0") + "-" +
        String(data.getDate()).padStart(2, "0");
    const agora = new Date();
    inicioCor.value = dataParaCampo(new Date(agora.getFullYear(), agora.getMonth(), 1));
    fimCor.value = dataParaCampo(new Date(agora.getFullYear(), agora.getMonth() + 1, 0));

    // Lista os nomes já vendidos, uma vez cada (as variações têm o mesmo nome)
    async function carregarProdutosCor() {
        const { data: { user } } = await supabaseClient.auth.getUser();
        if (!user) return;

        const { data: itens, error } = await buscarTodosRegistros(
            "itens_venda", "id, nome_produto", user.id
        );

        if (error) {
            console.error(error);
            produtoCor.innerHTML = '<option value="">Erro ao carregar produtos</option>';
            return;
        }

        const nomes = new Map();
        itens.forEach(item => {
            const nome = String(item.nome_produto ?? "").trim().replace(/\s+/g, " ");
            if (nome) nomes.set(nome.toLowerCase(), nome);
        });

        produtoCor.innerHTML = '<option value="">Selecione o produto</option>';
        [...nomes.values()]
            .sort((a, b) => a.localeCompare(b, "pt-BR"))
            .forEach(nome => {
                const opcao = document.createElement("option");
                opcao.value = nome;
                opcao.textContent = nome;
                produtoCor.appendChild(opcao);
            });
    }

    formularioCor.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (inicioCor.value > fimCor.value) {
            resultadoCor.textContent = "A data inicial deve ser anterior à data final.";
            return;
        }

        const botao = formularioCor.querySelector('button[type="submit"]');
        botao.disabled = true;
        resultadoCor.textContent = "Consultando...";

        try {
            const { data, error } = await supabaseClient.rpc("vendas_por_cor", {
                p_nome_produto: produtoCor.value,
                p_inicio: inicioCor.value,
                p_fim: fimCor.value
            });

            if (error) throw error;

            resultadoCor.replaceChildren();

            if (!data || data.length === 0) {
                resultadoCor.textContent = "Nenhuma venda deste produto no período.";
                return;
            }

            const adicionarLinha = texto => {
                const linha = document.createElement("div");
                linha.className = "item-lista";
                linha.style.marginBottom = "10px";
                linha.textContent = texto;
                resultadoCor.appendChild(linha);
            };

            data.forEach(linha => adicionarLinha(linha.cor + ": " + linha.quantidade));
            adicionarLinha("Total: " + data.reduce(
                (soma, linha) => soma + Number(linha.quantidade), 0
            ));
        } catch (erro) {
            console.error("Erro no relatório por cor:", erro);
            resultadoCor.textContent = "Não foi possível consultar as vendas por cor.";
        } finally {
            botao.disabled = false;
        }
    });

    carregarProdutosCor();
    carregarRelatorios();
    return;
}if (!informacao) return;

if (pagina === "configuracoes") {
    conteudoPrincipal.innerHTML = `
        <header class="topo">
            <h2>Configurações</h2>
            <p>Gerencie as configurações da VIIH STORE.</p>
        </header>

        <section class="bloco">
            <h3>Dados da loja</h3>

            <form id="form-configuracoes">
                <input type="text" id="nome-loja"
                    placeholder="Nome da loja" value="VIIH STORE">

                <input type="text" id="telefone-loja"
                    placeholder="Telefone">

                <input type="text" id="endereco-loja"
                    placeholder="Endereço">

                <button type="submit">Salvar configurações</button>
            </form>
        </section>

<section class="bloco">
  <h3>Segurança e Usuários</h3>
  <p>Gerencie a segurança e os acessos ao sistema.</p>
  <p>Alteração de senha e permissões de usuários serão configuradas aqui.</p>
</section>

<section class="bloco">
  <h3>Estoque e Vendas</h3>
  <p>Configure as regras de estoque e vendas da loja.</p>
  <p>Estoque mínimo, descontos e formas de pagamento serão configurados aqui.</p>
</section>
    `;

    const configSalvas = JSON.parse(
    localStorage.getItem("viihStoreConfig") || "{}"
);

document.getElementById("nome-loja").value =
    configSalvas.nome || "VIIH STORE";

document.getElementById("telefone-loja").value =
    configSalvas.telefone || "";

document.getElementById("endereco-loja").value =
    configSalvas.endereco || "";
    
    const formConfig = document.getElementById("form-configuracoes");

formConfig.addEventListener("submit", (event) => {
    event.preventDefault();

    const configuracoes = {
        nome: document.getElementById("nome-loja").value,
        telefone: document.getElementById("telefone-loja").value,
        endereco: document.getElementById("endereco-loja").value
    };

    localStorage.setItem(
        "viihStoreConfig",
        JSON.stringify(configuracoes)
    );

    alert("Configurações salvas com sucesso!");
});

    return;
}

        conteudoPrincipal.innerHTML = `
            <header class="topo">
                <h2>${informacao[0]}</h2>
                <p>${informacao[1]}</p>
            </header>
        `;
    });

});
