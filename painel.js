import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm";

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
        window.location.replace("index.html");
        return;
    }

    console.log("Painel autorizado:", data.session.user.email);
}
let produtoEmEdicao = null;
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
    document.getElementById("categoria").value = produto.categoria || "";
    document.getElementById("marca").value = produto.marca || "";
    document.getElementById("modelo").value = produto.modelo || "";
    document.getElementById("tamanho").value = produto.tamanho || "";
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
    await buscarTodosRegistros(
        "vendas",
        "id, total, created_at, forma_pagamento",
        user.id
    );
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
        "produto_id, nome_produto, quantidade",
        user.id
    );
if (!painelAtual.isConnected) return;
if (erroItens) {
    console.error("Erro ao consultar itens vendidos:", erroItens);
    return;
}
    // Calcular ranking dos produtos mais vendidos
const ranking = new Map();

itensVendidos.forEach(item => {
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

                <input type="text" id="categoria" placeholder="Categoria">

                <input type="text" id="marca" placeholder="Marca">

                <input type="text" id="modelo" placeholder="Modelo">

                <select id="tamanho" required>
                    <option value="">Selecione o tamanho</option>
                    <option value="PP">PP</option>
                    <option value="P">P</option>
                    <option value="M">M</option>
                    <option value="G">G</option>
                    <option value="GG">GG</option>
                    <option value="XG">XG</option>
                    <option value="U">Tamanho Único</option>
                </select>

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

document.getElementById("cancelar-edicao").addEventListener("click", () => {
    produtoEmEdicao = null;
    formulario.reset();
    document.getElementById("quantidade").readOnly = false;
    formulario.querySelector('button[type="submit"]').textContent = "Salvar Produto";
    document.getElementById("cancelar-edicao").hidden = true;
});

formulario.addEventListener("submit", async (event) => {
    event.preventDefault();
        const { data: usuario, error: erroUsuario } =
            await supabaseClient.auth.getUser();

        if (erroUsuario || !usuario.user) {
            alert("Faça login novamente.");
            return;
        }

        const novoProduto = {
            nome: document.getElementById("nome").value.trim(),
            codigo: document.getElementById("codigo").value.trim(),
            categoria: document.getElementById("categoria").value.trim(),
            marca: document.getElementById("marca").value.trim(),
            modelo: document.getElementById("modelo").value.trim(),
            tamanho: document.getElementById("tamanho").value,
            cor: document.getElementById("cor").value.trim(),
            quantidade: Number(document.getElementById("quantidade").value),
            estoque_minimo: Number(document.getElementById("estoque_minimo").value || 0),
            preco_custo: Number(document.getElementById("preco_custo").value || 0),
            preco: Number(document.getElementById("preco").value),
            descricao: document.getElementById("descricao").value.trim(),
            user_id: usuario.user.id
        };

      let error;

if (produtoEmEdicao !== null) {
    delete novoProduto.quantidade;
    const resultado = await supabaseClient
        .from("produtos")
        .update(novoProduto)
        .eq("id", produtoEmEdicao)
        .eq("user_id", usuario.user.id);

    error = resultado.error;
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

document.getElementById("quantidade").readOnly = false;
formulario.querySelector('button[type="submit"]').textContent = "Salvar Produto";
document.getElementById("cancelar-edicao").hidden = true;

await listarProdutos();
    });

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

formularioEstoque.addEventListener("submit", async (event) => {
    event.preventDefault();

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
});

// CARREGAR ESTOQUE ATUAL
async function atualizarEstoqueAtual() {
    const lista = document.getElementById("lista-estoque");

    const { data: usuario } = await supabaseClient.auth.getUser();

    if (!usuario.user) return;

    const { data, error } = await supabaseClient
        .from("produtos")
        .select("nome, quantidade")
        .eq("user_id", usuario.user.id);

    if (error) {
        lista.textContent = "Erro ao carregar estoque.";
        console.error(error);
        return;
    }

  lista.innerHTML = data.map(produto =>
    "<p>" + produto.nome + " - Estoque: " + produto.quantidade + "</p>"
).join("");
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
            ${item.tipo.toUpperCase()} —
            ${nomes[item.produto_id] || "Produto"}:
            ${item.quantidade} unidades
            ${item.observacao || ""}
        </p>
    `).join("") || "Nenhuma movimentação registrada.";
}

// CARREGAR INFORMAÇÕES INICIAIS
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
            .select("id, nome, quantidade, preco")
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
            opcao.textContent =
                produto.nome + " - Estoque: " +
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

    produtoVenda.addEventListener("change", atualizarTotalVenda);
    quantidadeVenda.addEventListener("input", atualizarTotalVenda);
    descontoVenda.addEventListener("input", atualizarTotalVenda);
// FINALIZAR E REGISTRAR VENDA
const formularioVenda = document.getElementById("form-venda");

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
            .select("id, nome, quantidade, preco")
            .eq("id", produtoId)
            .eq("user_id", user.id)
            .single();

        if (erroProduto || !produto) {
            throw new Error("Não foi possível localizar o produto.");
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

        atualizarTotalVenda();
        await carregarProdutosVenda();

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
                    item.nome_produto + " - Quantidade: " +
                    item.quantidade;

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
titulo.style.color = "#c02670";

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

Object.assign(fechar.style, {
    background: "#c02670",
    color: "#ffffff",
    border: "none",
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

bloco.appendChild(botaoDetalhes);
        lista.appendChild(bloco);
    });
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

        lista.innerHTML = (data || []).map(cliente => `
            <div class="item-lista">
                <strong>${cliente.nome}</strong>
                <p>Telefone: ${cliente.telefone || "-"}</p>
                <p>E-mail: ${cliente.email || "-"}</p>
            </div>
        `).join("") || "Nenhum cliente cadastrado.";
    }

    document.getElementById("form-cliente")
        .addEventListener("submit", async (event) => {

            event.preventDefault();

            const { data: usuario } =
                await supabaseClient.auth.getUser();

            if (!usuario.user) return;

            const { error } = await supabaseClient
                .from("clientes")
                .insert([{
                    nome: document.getElementById("nome-cliente").value,
                    telefone: document.getElementById("telefone-cliente").value,
                    email: document.getElementById("email-cliente").value,
                    endereco: document.getElementById("endereco-cliente").value,
                    observacoes: document.getElementById("observacoes-cliente").value,
                    user_id: usuario.user.id
                }]);

            if (error) {
                alert("Erro ao cadastrar cliente.");
                console.error(error);
                return;
            }

            alert("Cliente cadastrado com sucesso!");

            event.target.reset();

            carregarClientes();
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

        const { data: vendas, error } = await supabaseClient
            .from("vendas")
            .select("total, created_at, forma_pagamento")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false });

        if (error) {
            console.error(error);
            resumo.textContent = "Erro ao carregar financeiro.";
            return;
        }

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

        const { data: vendas, error } = await supabaseClient
            .from("vendas")
            .select("total, created_at, forma_pagamento")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false });

        if (error) {
            resumo.textContent = "Erro ao carregar relatórios.";
            console.error(error);
            return;
        }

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
