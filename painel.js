import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Configuração do Supabase
const SUPABASE_URL = 'https://amcmuqdcjkyrzdjeoifl.supabase.co';

const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_9d9mwTzubX6O_709D0QAbQ_VsYZ9NKM';

// Conta os envios ao banco em andamento, para a atualização automática não recarregar a página no meio
let gravacoesEmAndamento = 0;

function buscarContandoGravacoes(endereco, opcoes) {
    const pedido = fetch(endereco, opcoes);

    if (!["GET", "HEAD"].includes(String(opcoes?.method || "GET").toUpperCase())) {
        gravacoesEmAndamento++;
        // A folga cobre o intervalo entre as etapas de uma mesma operação
        const terminar = () => setTimeout(() => gravacoesEmAndamento--, 2000);
        pedido.then(terminar, terminar);
    }
    return pedido;
}

const supabaseClient = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    { global: { fetch: buscarContandoGravacoes } }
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
    modo: "desligado", // desligado a pedido da loja em 27/12/2026 (para religar no fim do ano: "auto")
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

// TEMA ESCURO (Configurações > Aparência, cores no fim de css/painel.css)
// A escolha fica guardada neste aparelho. O painel.html aplica o tema salvo antes de a página aparecer.
const COR_BARRA_TEMA = { claro: "#360A1D", escuro: "#22090F" };

function temaAtual() {
    return document.documentElement.dataset.tema === "escuro" ? "escuro" : "claro";
}

function aplicarTema(tema) {
    const escuro = tema === "escuro";
    if (escuro) document.documentElement.dataset.tema = "escuro";
    else delete document.documentElement.dataset.tema;
    document.querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", escuro ? COR_BARRA_TEMA.escuro : COR_BARRA_TEMA.claro);
    document.querySelectorAll('input[name="tema"]').forEach(opcao => {
        opcao.checked = opcao.value === tema;
    });
}

function salvarTema(tema) {
    aplicarTema(tema);
    try {
        if (tema === "escuro") localStorage.setItem("viihTema", "escuro");
        else localStorage.removeItem("viihTema");
    } catch (erro) {
        console.warn("Não foi possível guardar o tema neste aparelho:", erro);
    }
}

aplicarTema(temaAtual());

// Trocou o tema em outra aba aberta: esta acompanha
window.addEventListener("storage", evento => {
    if (evento.key === "viihTema") aplicarTema(evento.newValue === "escuro" ? "escuro" : "claro");
});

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

// ==========================================
// CAMPO PESQUISÁVEL DE PRODUTO (Estoque → Movimentar estoque e Vendas → nova venda)
// sufixo: final dos ids do campo ("estoque" ou "venda").
// O ID do produto escolhido fica em #produto-<sufixo>, vazio enquanto nada for selecionado na lista.
// ==========================================
const SEPARADOR_PRODUTO = " · ";

function htmlBuscaProduto(sufixo, dica = "Digite ou selecione um produto") {
    return `
                <div class="campo-busca-produto">
                    <input
                        type="text"
                        inputmode="text"
                        id="busca-produto-${sufixo}"
                        placeholder="${dica}"
                        aria-label="Produto"
                        role="combobox"
                        aria-autocomplete="list"
                        aria-expanded="false"
                        aria-controls="opcoes-produto-${sufixo}"
                        autocomplete="off"
                        spellcheck="false"
                        required
                    >
                    <button type="button" class="limpar-busca-produto" aria-label="Limpar produto">×</button>
                    <input type="hidden" id="produto-${sufixo}">
                    <div id="opcoes-produto-${sufixo}" class="opcoes-produto" role="listbox" aria-label="Produtos" hidden></div>
                </div>`;
}

// Liga o comportamento ao HTML acima. buscaCompleta: além do nome, procura no código, na categoria,
// na cor e no tamanho. bloquearSemEstoque (venda): produto sem saldo aparece no fim e não pode ser escolhido.
// aoMudar é chamada quando o produto escolhido muda ou é limpo.
function criarBuscaProduto({ sufixo, mostrarPreco = false, buscaCompleta = false, bloquearSemEstoque = false, aoMudar = () => {} }) {
    const busca = document.getElementById("busca-produto-" + sufixo);
    const escolhido = document.getElementById("produto-" + sufixo);
    const lista = document.getElementById("opcoes-produto-" + sufixo);
    let produtos = [];
    let aviso = "Carregando produtos...";
    let opcaoAtiva = -1;
    let opcional = false;

    const semSaldo = produto => bloquearSemEstoque && !(Number(produto.quantidade) > 0);

    // Ex.: "Short alfaiataria · Verde · M · Estoque: 3" (na venda, também o preço)
    function textoOpcao(produto) {
        const temPreco = mostrarPreco && produto.preco !== null && produto.preco !== undefined;
        return [
            String(produto.nome ?? "").trim(),
            String(produto.cor ?? "").trim(),
            descricaoTamanho(produto.tamanho),
            semSaldo(produto) ? "Sem estoque" : "Estoque: " + (produto.quantidade ?? 0),
            temPreco && Number(produto.preco).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
            buscaCompleta && String(produto.codigo ?? "").trim() && "Cód. " + produto.codigo.trim()
        ].filter(Boolean).join(SEPARADOR_PRODUTO);
    }

    function produtoPorId(id) {
        return produtos.find(produto => String(produto.id) === String(id)) || null;
    }

    // Sem produto escolhido, o navegador não deixa enviar o formulário.
    // Quando o campo é opcional, só o texto digitado sem escolher impede o envio.
    function validar() {
        const podeFicarVazio = opcional && !busca.value.trim();
        busca.required = !opcional;
        busca.setCustomValidity(escolhido.value || podeFicarVazio ? "" : "Selecione um produto da lista.");
    }

    // Guarda o ID escolhido
    function definirEscolhido(id) {
        const mudou = escolhido.value !== String(id);
        escolhido.value = id;
        validar();
        // Se a pessoa já trocou de aba, não há mais nada na tela para atualizar
        if (mudou && busca.isConnected) aoMudar();
    }

    function marcarOpcaoAtiva(indice) {
        const opcoes = lista.querySelectorAll('[role="option"]');
        opcaoAtiva = opcoes.length ? (indice + opcoes.length) % opcoes.length : -1;

        opcoes.forEach((opcao, i) => opcao.classList.toggle("ativa", i === opcaoAtiva));

        if (opcaoAtiva >= 0) {
            busca.setAttribute("aria-activedescendant", opcoes[opcaoAtiva].id);
            opcoes[opcaoAtiva].scrollIntoView({ block: "nearest" });
        }
    }

    function abrir() {
        // Com um produto já escolhido, mostra a lista completa para permitir a troca.
        // Ao editar o texto de um produto escolhido, vale só a parte do nome.
        const termos = escolhido.value
            ? []
            : normalizarTexto(busca.value.split(SEPARADOR_PRODUTO)[0]).split(/\s+/).filter(Boolean);

        const encontrados = produtos
            .map(produto => {
                const texto = normalizarTexto([
                    produto.nome,
                    ...(buscaCompleta ? [produto.codigo, produto.categoria, produto.cor, descricaoTamanho(produto.tamanho)] : [])
                ].join(" "));
                const palavras = texto.split(/[\s,;]+/);
                return {
                    produto,
                    encontrado: termos.every(termo => texto.includes(termo)),
                    exatas: termos.filter(termo => palavras.includes(termo)).length
                };
            })
            .filter(({ encontrado }) => encontrado)
            // Palavra inteira primeiro: em "bia p", o tamanho P vem antes da cor Preto
            .sort((a, b) => (buscaCompleta ? b.exatas - a.exatas : 0) ||
                // Na venda, os sem estoque vão para o fim
                semSaldo(a.produto) - semSaldo(b.produto))
            .map(({ produto }) => produto);

        lista.replaceChildren(...encontrados.map(produto => {
            const opcao = document.createElement("div");
            opcao.id = "opcao-produto-" + produto.id;
            opcao.dataset.id = produto.id;
            opcao.setAttribute("role", "option");
            opcao.setAttribute("aria-selected", String(produto.id) === escolhido.value);
            if (semSaldo(produto)) opcao.setAttribute("aria-disabled", "true");
            opcao.textContent = textoOpcao(produto);
            return opcao;
        }));

        if (encontrados.length === 0) {
            const semOpcoes = document.createElement("p");
            semOpcoes.setAttribute("role", "status");
            semOpcoes.textContent = aviso || "Nenhum produto encontrado";
            lista.appendChild(semOpcoes);
        }

        // Nenhuma opção começa marcada: digitar não equivale a selecionar
        opcaoAtiva = -1;
        busca.removeAttribute("aria-activedescendant");
        lista.hidden = false;
        busca.setAttribute("aria-expanded", "true");
        document.addEventListener("pointerup", fecharAoTocarFora);
    }

    function fechar() {
        lista.hidden = true;
        opcaoAtiva = -1;
        busca.setAttribute("aria-expanded", "false");
        busca.removeAttribute("aria-activedescendant");
        document.removeEventListener("pointerup", fecharAoTocarFora);
    }

    // "pointerup" não dispara ao rolar a página com o dedo, então a lista não fecha sem querer
    function fecharAoTocarFora(evento) {
        if (!evento.target.closest(".campo-busca-produto")) fechar();
    }

    function escolher(id) {
        const produto = produtoPorId(id);
        if (!produto || semSaldo(produto)) return;

        busca.value = textoOpcao(produto);
        definirEscolhido(produto.id);
        fechar();
    }

    // Celular: leva o campo para o alto da tela, para a lista não ficar escondida atrás do teclado
    busca.addEventListener("focus", () => {
        if (!matchMedia("(pointer: coarse) and (max-width: 650px)").matches) return;
        setTimeout(() => {
            if (document.activeElement === busca && busca.getBoundingClientRect().top > 24) {
                busca.scrollIntoView({ block: "start", behavior: "smooth" });
            }
        }, 350);
    });

    busca.addEventListener("click", () => {
        if (!lista.hidden) return;
        // Seleciona o texto do produto escolhido, para a próxima digitação substituí-lo
        if (escolhido.value) busca.select();
        abrir();
    });

    // Limpa a pesquisa e já deixa o campo pronto (com o teclado aberto) para outro produto
    busca.parentElement.querySelector(".limpar-busca-produto").addEventListener("click", () => {
        busca.value = "";
        definirEscolhido("");
        busca.focus();
        abrir();
    });

    // Qualquer mudança no texto desfaz a escolha anterior
    busca.addEventListener("input", () => {
        definirEscolhido("");
        abrir();
    });

    busca.addEventListener("keydown", evento => {
        const aberta = !lista.hidden;

        if (evento.key === "ArrowDown" || evento.key === "ArrowUp") {
            evento.preventDefault();
            if (!aberta) abrir();
            const desce = evento.key === "ArrowDown";
            marcarOpcaoAtiva(opcaoAtiva < 0 ? (desce ? 0 : -1) : opcaoAtiva + (desce ? 1 : -1));
        } else if (evento.key === "Enter" && aberta) {
            // Com a lista aberta, Enter escolhe o item marcado e nunca envia o formulário
            evento.preventDefault();
            const opcao = lista.querySelector(".ativa");
            // Código completo de um só produto: Enter já escolhe (serve para leitor de código de barras)
            const digitado = normalizarTexto(busca.value);
            const doCodigo = buscaCompleta && digitado
                ? produtos.filter(produto => normalizarTexto(produto.codigo) === digitado)
                : [];
            if (opcao) escolher(opcao.dataset.id);
            else if (doCodigo.length === 1) escolher(doCodigo[0].id);
        } else if (evento.key === "Escape" && aberta) {
            evento.preventDefault();
            fechar();
        } else if (evento.key === "Tab") {
            fechar();
        }
    });

    // Mantém o foco (e o teclado do celular) no campo ao tocar na lista
    lista.addEventListener("mousedown", evento => evento.preventDefault());
    lista.addEventListener("click", evento => {
        const opcao = evento.target.closest('[role="option"]');
        if (opcao) escolher(opcao.dataset.id);
    });

    busca.form.addEventListener("reset", () => {
        definirEscolhido("");
        fechar();
    });

    definirEscolhido("");

    return {
        // Cadastro do produto escolhido, ou null
        produto: () => escolhido.value ? produtoPorId(escolhido.value) : null,

        todos: () => produtos,

        limpar() {
            busca.value = "";
            definirEscolhido("");
            fechar();
        },

        definirOpcional(valor) {
            opcional = valor;
            validar();
        },

        // Busca os produtos da conta. Um produto já escolhido continua escolhido, com o saldo novo.
        async carregar() {
            const { data: usuario, error: erroUsuario } = await supabaseClient.auth.getUser();

            if (erroUsuario || !usuario.user) {
                produtos = [];
                aviso = "Usuário não autenticado";
            } else {
                const { data, error } = await supabaseClient
                    .from("produtos")
                    .select("id, nome, codigo, categoria, cor, tamanho, quantidade, preco")
                    .eq("user_id", usuario.user.id);

                if (error) {
                    console.error("Erro ao buscar produtos:", error);
                    produtos = [];
                    aviso = "Erro ao carregar produtos";
                } else {
                    produtos = (data || []).sort((a, b) =>
                        textoOpcao(a).localeCompare(textoOpcao(b), "pt-BR", { numeric: true })
                    );
                    aviso = produtos.length ? "" : "Nenhum produto cadastrado";
                }
            }

            if (escolhido.value) {
                const atual = produtoPorId(escolhido.value);
                busca.value = atual ? textoOpcao(atual) : "";
                if (!atual) definirEscolhido("");
            }

            // Se a lista já estava aberta, mostra o que acabou de chegar
            if (!lista.hidden) abrir();
        }
    };
}

// ==========================================
// VENDA EM ANDAMENTO
// Fica fora da aba Vendas para os itens não se perderem quando a pessoa consulta outra aba.
// itens: [{ produto, cor, quantidade }]; tentativa: último envio ainda sem confirmação
// ==========================================
const vendaAberta = { itens: [], tentativa: null };

// 32 caracteres hexadecimais (aceitos como uuid). crypto.randomUUID não existe em páginas sem https.
function novaChaveDeOperacao() {
    return [...crypto.getRandomValues(new Uint8Array(16))]
        .map(byte => byte.toString(16).padStart(2, "0")).join("");
}

// Consultada por atualizacao.js antes de recarregar a página
window.viihOperacaoEmAndamento = () =>
    gravacoesEmAndamento > 0 ||
    vendaAberta.itens.length > 0 ||
    vendaAberta.tentativa !== null ||
    (produtoEmEdicao !== null && document.getElementById("form-produto") !== null);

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

    // A lista atual continua na tela enquanto a nova não chega, para não perder a rolagem
    const resumo = document.getElementById("lista-produtos-resumo");
    if (resumo) resumo.textContent = "Carregando produtos...";

    const mostrarFalha = texto =>
        preencherRecolhivel("lista-produtos", { estado: "erro", contador: "!", resumo: texto });

    const { data: { user } } = await supabaseClient.auth.getUser();

    if (!lista.isConnected) return;
    if (!user) {
        mostrarFalha("Usuário não autenticado.");
        return;
    }

    // count: total real no banco, mesmo que a consulta devolva só uma parte
    const { data, error, count } = await supabaseClient
        .from("produtos")
        .select("*", { count: "exact" })
        .eq("user_id", user.id)
        .order("id", { ascending: false });

    if (!lista.isConnected) return;
    if (error) {
        console.error(error);
        mostrarFalha("Erro ao carregar produtos.");
        return;
    }

    const total = count ?? data.length;
    const rolagem = lista.scrollTop;

    const itens = data.map(produto => {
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
        return item;
    });

    preencherRecolhivel("lista-produtos", {
        estado: total > 0 ? "cheio" : "vazio",
        contador: total,
        rotulo: textoQuantidade(total, "produto cadastrado", "produtos cadastrados"),
        resumo: total === 0
            ? "Nenhum produto cadastrado ainda."
            : textoQuantidade(total, "produto cadastrado", "produtos cadastrados") + ", do mais novo para o mais antigo.",
        itens
    });
    lista.scrollTop = rolagem;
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

// ==========================================
// BARRA DO TOPO: central de notificações do sistema e menu do perfil (painel.html, .barra-topo)
// O sino mostra só avisos do sistema:
//   - novidades, melhorias e correções do histórico de versões (historico-versoes.json);
//   - comunicados da Versátil Sistemas (comunicados.json; lista vazia enquanto não houver aviso).
// Estoque, vendas e produtos mais vendidos ficam só no Painel.
// O que já foi lido fica guardado neste aparelho, separado por conta. Nada é gravado no banco.
// ==========================================
const botaoNotificacoes = document.getElementById("botao-notificacoes");
const painelNotificacoes = document.getElementById("painel-notificacoes");
const listaNotificacoes = document.getElementById("lista-notificacoes");
const contadorSino = document.getElementById("sino-contador");
const botaoMarcarLidas = document.getElementById("marcar-notificacoes-lidas");
const botaoPerfil = document.getElementById("botao-perfil");
const menuPerfil = document.getElementById("menu-perfil");

// "tipo" de cada entrada do histórico ou comunicado; sem tipo conhecido, vale "atualizacao"
const TIPOS_NOTIFICACAO = {
    novidade: { rotulo: "Nova funcionalidade", icone: "brilho" },
    melhoria: { rotulo: "Melhoria", icone: "ok" },
    correcao: { rotulo: "Correção", icone: "ferramenta" },
    atualizacao: { rotulo: "Atualização do sistema", icone: "documento" },
    manutencao: { rotulo: "Manutenção programada", icone: "engrenagem" },
    aviso: { rotulo: "Comunicado da Versátil Sistemas", icone: "alerta" }
};

// Formato de comunicados.json (publicado pela Versátil Sistemas; [] quando não houver aviso):
// [{ "id": "manutencao-2027-01-10", "tipo": "manutencao", "titulo": "Manutenção programada",
//    "mensagem": "O sistema ficará fora do ar das 23h às 23h30.", "data": "2027-01-08", "ate": "2027-01-10" }]
// "ate" é opcional: depois desse dia o comunicado deixa de aparecer.

let notificacoesSistema = [];
let notificacoesLidas = new Set();
let contaDasNotificacoes = null;
let notificacoesPedidas = 0;

function abrirSuspenso(botao, painel, abrir) {
    if (!botao || !painel) return;
    botao.setAttribute("aria-expanded", String(abrir));
    painel.hidden = !abrir;
}

// Fecha o sino e o perfil (menos o que for passado em "exceto")
function fecharSuspensos(exceto) {
    if (exceto !== painelNotificacoes) abrirSuspenso(botaoNotificacoes, painelNotificacoes, false);
    if (exceto !== menuPerfil) abrirSuspenso(botaoPerfil, menuPerfil, false);
}

function iconeSprite(nome) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "icone");
    svg.setAttribute("aria-hidden", "true");
    const uso = document.createElementNS("http://www.w3.org/2000/svg", "use");
    uso.setAttribute("href", "#i-" + nome);
    svg.appendChild(uso);
    return svg;
}

function avisoNotificacao(texto) {
    const aviso = document.createElement("li");
    aviso.className = "notificacao-vazia";
    aviso.textContent = texto;
    listaNotificacoes.appendChild(aviso);
}

// "2026-12-27" -> "27/12/2026"
function dataDaNotificacao(texto) {
    return /^\d{4}-\d{2}-\d{2}/.test(texto || "") ? texto.slice(0, 10).split("-").reverse().join("/") : "";
}

function notificacoesDasVersoes(historico) {
    return (Array.isArray(historico) ? historico : [])
        .filter(versao => versao && typeof versao.titulo === "string" && typeof versao.data === "string")
        .map(versao => ({
            id: "versao:" + versao.data + ":" + versao.titulo,
            origem: "versao",
            tipo: TIPOS_NOTIFICACAO[versao.tipo] ? versao.tipo : "atualizacao",
            titulo: versao.titulo,
            data: versao.data,
            texto: Array.isArray(versao.melhorias) && typeof versao.melhorias[0] === "string" ? versao.melhorias[0] : ""
        }));
}

function notificacoesDosComunicados(comunicados, agora = new Date()) {
    return (Array.isArray(comunicados) ? comunicados : [])
        .filter(aviso => aviso && typeof aviso.id === "string" && typeof aviso.titulo === "string")
        .filter(aviso => {
            if (typeof aviso.ate !== "string" || !aviso.ate) return true;
            const fim = new Date(aviso.ate.length === 10 ? aviso.ate + "T23:59:59" : aviso.ate);
            return Number.isNaN(fim.getTime()) || fim >= agora;
        })
        .map(aviso => ({
            id: "comunicado:" + aviso.id,
            origem: "comunicado",
            tipo: TIPOS_NOTIFICACAO[aviso.tipo] ? aviso.tipo : "aviso",
            titulo: aviso.titulo,
            data: typeof aviso.data === "string" ? aviso.data : "",
            texto: typeof aviso.mensagem === "string" ? aviso.mensagem : ""
        }));
}

// Lidas guardadas por conta (a chave leva o id da conta: uma conta nunca vê o estado da outra)
function chaveNotificacoesLidas(userId) {
    return "viihNotificacoesLidas:" + userId;
}

function lerNotificacoesLidas(userId) {
    try {
        const salvo = JSON.parse(localStorage.getItem(chaveNotificacoesLidas(userId)));
        return salvo && Array.isArray(salvo.lidas) ? new Set(salvo.lidas.filter(id => typeof id === "string")) : null;
    } catch {
        return null;
    }
}

function gravarNotificacoesLidas() {
    if (!contaDasNotificacoes) return;
    // Guarda só o que ainda existe na lista, para não crescer sem fim
    const atuais = notificacoesSistema.map(notificacao => notificacao.id).filter(id => notificacoesLidas.has(id));
    try {
        localStorage.setItem(chaveNotificacoesLidas(contaDasNotificacoes), JSON.stringify({ lidas: atuais }));
    } catch {
        // sem espaço ou modo privado: vale só enquanto a página estiver aberta
    }
}

function notificacoesNaoLidas() {
    return notificacoesSistema.filter(notificacao => !notificacoesLidas.has(notificacao.id));
}

function atualizarContadorSino() {
    if (!botaoNotificacoes || !contadorSino) return;
    const total = notificacoesNaoLidas().length;
    contadorSino.hidden = total === 0;
    contadorSino.textContent = total > 9 ? "9+" : String(total);
    botaoNotificacoes.setAttribute("aria-label", total === 0
        ? "Notificações: nenhuma nova"
        : "Notificações: " + textoQuantidade(total, "não lida", "não lidas"));
    if (botaoMarcarLidas) botaoMarcarLidas.hidden = total === 0;
}

function marcarNotificacoesComoLidas(ids) {
    ids.forEach(id => notificacoesLidas.add(id));
    gravarNotificacoesLidas();
    desenharNotificacoes();
}

function desenharNotificacoes(falhou = false) {
    if (!listaNotificacoes) return;
    atualizarContadorSino();
    listaNotificacoes.replaceChildren();

    if (falhou && notificacoesSistema.length === 0) {
        avisoNotificacao("Não foi possível carregar as notificações agora. Tente de novo em instantes.");
        return;
    }

    const naoLidas = notificacoesNaoLidas();
    if (naoLidas.length === 0) {
        avisoNotificacao("Nenhuma notificação no momento");
        return;
    }

    // Todas as não lidas (a caixa tem rolagem): o número do sino é sempre igual ao da lista
    naoLidas.forEach(notificacao => {
        const tipo = TIPOS_NOTIFICACAO[notificacao.tipo];
        const item = document.createElement("li");
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "notificacao notificacao-" + notificacao.tipo;

        const icone = document.createElement("span");
        icone.className = "notificacao-icone";
        icone.appendChild(iconeSprite(tipo.icone));

        const texto = document.createElement("span");
        texto.className = "notificacao-texto";
        const meta = document.createElement("span");
        meta.className = "notificacao-meta";
        meta.textContent = [tipo.rotulo, dataDaNotificacao(notificacao.data)].filter(Boolean).join(" · ");
        const titulo = document.createElement("strong");
        titulo.textContent = notificacao.titulo;
        texto.append(meta, titulo);
        if (notificacao.texto) {
            const resumo = document.createElement("span");
            resumo.className = "notificacao-resumo" + (notificacao.origem === "comunicado" ? " notificacao-resumo-completo" : "");
            resumo.textContent = notificacao.texto;
            texto.appendChild(resumo);
        }

        botao.append(icone, texto);
        botao.addEventListener("click", () => {
            marcarNotificacoesComoLidas([notificacao.id]);
            if (notificacao.origem === "versao") {
                fecharSuspensos();
                painelNotificacoes?.querySelector("[data-historico-versoes]")?.click();
            } else {
                botaoNotificacoes?.focus();
            }
        });
        item.appendChild(botao);
        listaNotificacoes.appendChild(item);
    });
}

// Arquivo do próprio site, sempre conferido no servidor (sem cópia velha)
async function buscarArquivoDoSite(arquivo, opcional) {
    const resposta = await fetch(arquivo, { cache: "no-cache" });
    if (opcional && resposta.status === 404) return [];
    if (!resposta.ok) throw new Error(arquivo + ": " + resposta.status);
    return resposta.json();
}

async function carregarNotificacoes() {
    const pedido = ++notificacoesPedidas;
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user || pedido !== notificacoesPedidas) return;

    let historico;
    try {
        historico = await buscarArquivoDoSite("historico-versoes.json", false);
    } catch (erro) {
        if (pedido !== notificacoesPedidas) return;
        console.warn("Notificações: não foi possível ler o histórico de versões.", erro);
        desenharNotificacoes(true);
        return;
    }
    if (pedido !== notificacoesPedidas) return;
    // Comunicados são opcionais: sem o arquivo ou sem internet, o sino segue só com as versões
    const comunicados = await buscarArquivoDoSite("comunicados.json", true).catch(() => []);
    if (pedido !== notificacoesPedidas) return;

    const versoes = notificacoesDasVersoes(historico);
    // Um id repetido no arquivo conta uma vez só
    notificacoesSistema = [...new Map(
        [...notificacoesDosComunicados(comunicados), ...versoes].map(notificacao => [notificacao.id, notificacao])
    ).values()];

    if (contaDasNotificacoes !== user.id) {
        contaDasNotificacoes = user.id;
        const salvas = lerNotificacoesLidas(user.id);
        if (salvas) {
            notificacoesLidas = salvas;
        } else {
            // Primeira vez neste aparelho: só a versão mais recente chega como nova;
            // as anteriores a pessoa já viu no sistema.
            notificacoesLidas = new Set(versoes.slice(1).map(versao => versao.id));
            gravarNotificacoesLidas();
        }
    }
    desenharNotificacoes();
}

botaoNotificacoes?.addEventListener("click", () => {
    const abrir = painelNotificacoes.hidden;
    fecharSuspensos(painelNotificacoes);
    abrirSuspenso(botaoNotificacoes, painelNotificacoes, abrir);
    if (abrir) carregarNotificacoes();
});

botaoMarcarLidas?.addEventListener("click", () => {
    marcarNotificacoesComoLidas(notificacoesNaoLidas().map(notificacao => notificacao.id));
    botaoNotificacoes?.focus();
});

// "Ver histórico de versões" abre a janela de atualizacao.js; aqui só fecha a caixa do sino
painelNotificacoes?.querySelector(".notificacoes-historico")?.addEventListener("click", () => fecharSuspensos());

botaoPerfil?.addEventListener("click", () => {
    const abrir = menuPerfil.hidden;
    fecharSuspensos(menuPerfil);
    abrirSuspenso(botaoPerfil, menuPerfil, abrir);
});

menuPerfil?.querySelector('[data-ir="configuracoes"]')?.addEventListener("click", () => {
    fecharSuspensos();
    document.querySelector('.menu a[data-pagina="configuracoes"]')?.click();
});

// Sair do menu do perfil usa o mesmo botão Sair do menu lateral
menuPerfil?.querySelector(".perfil-sair")?.addEventListener("click", () => {
    fecharSuspensos();
    document.querySelector(".btn-sair").click();
});

// Clique fora ou tecla Esc fecham o que estiver aberto.
// composedPath: um item que some da lista ao ser tocado (ex.: aviso lido) ainda conta como clique dentro
document.addEventListener("click", evento => {
    const dentro = evento.composedPath().some(elemento => elemento instanceof Element && elemento.matches(".notificacoes, .perfil"));
    if (!dentro) fecharSuspensos();
});

document.addEventListener("keydown", evento => {
    if (evento.key !== "Escape") return;
    const aberto = painelNotificacoes && !painelNotificacoes.hidden ? botaoNotificacoes
        : menuPerfil && !menuPerfil.hidden ? botaoPerfil : null;
    if (aberto) {
        fecharSuspensos();
        aberto.focus();
    }
});

carregarNotificacoes();

// ==========================================
// PERFIL DA CONTA: cargo ao lado do sino e nome no menu do perfil
// Vem da tabela perfis_usuario (só leitura; cada conta só enxerga a própria linha, pela RLS).
// Só muda o que aparece na tela: quem libera ou nega acesso continua sendo o banco.
// ==========================================
const CARGOS_POR_PERFIL = {
    gestora: "Administrador",
    admin_tecnico: "Administrador",
    teste: "Conta de teste"
    // Acessos de funcionários (futuro): incluir aqui o perfil novo, ex.: funcionaria: "Funcionária".
    // O perfil novo também precisa ser aceito no banco (migração própria, com autorização).
};

// Nome dentro do menu do perfil. A conta da loja (gestora) aparece como Vihh - Store;
// as outras contas continuam com o nome do próprio cadastro.
const NOME_POR_PERFIL = {
    gestora: "Vihh - Store"
};

let perfilDaContaPedido = null;

// Perfil da conta autenticada (uma consulta por página aberta; em caso de erro, tenta de novo depois)
function perfilAutenticado() {
    if (!perfilDaContaPedido) {
        perfilDaContaPedido = (async () => {
            try {
                const { data: { user } } = await supabaseClient.auth.getUser();
                if (!user) return null;
                const { data, error } = await supabaseClient
                    .from("perfis_usuario")
                    .select("perfil, nome_exibicao")
                    .eq("user_id", user.id)
                    .limit(1);
                if (error || !Array.isArray(data)) {
                    perfilDaContaPedido = null;
                    return null;
                }
                return data[0] || null;
            } catch {
                perfilDaContaPedido = null;
                return null;
            }
        })();
    }
    return perfilDaContaPedido;
}

function cargoDoPerfil(perfil) {
    return CARGOS_POR_PERFIL[perfil?.perfil] || "";
}

// Nome da conta: o do perfil da loja; senão o do cadastro da conta; senão o nome de exibição
async function nomeDaConta(user) {
    const perfil = await perfilAutenticado();
    return NOME_POR_PERFIL[perfil?.perfil] || primeiroNomeDaConta(user, perfil);
}

// Cargo ao lado do sino; nome, cargo e e-mail dentro do menu do perfil
async function preencherPerfil() {
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) return;
    const perfil = await perfilAutenticado();
    const nome = await nomeDaConta(user);
    const cargo = cargoDoPerfil(perfil);
    const cargoTopo = document.getElementById("perfil-nome");
    const nomeMenu = document.getElementById("perfil-nome-menu");
    const cargoMenu = document.getElementById("perfil-cargo-menu");
    const email = document.getElementById("perfil-email");
    if (cargoTopo) cargoTopo.textContent = cargo || "Minha conta";
    if (nomeMenu) nomeMenu.textContent = nome || "Minha conta";
    if (cargoMenu) {
        cargoMenu.textContent = cargo;
        cargoMenu.hidden = !cargo;
    }
    if (email) email.textContent = user.email || "";
    botaoPerfil?.setAttribute("aria-label", "Menu do perfil: " + (cargo || "Minha conta"));
}
preencherPerfil();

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
// ==========================================
// PAINÉIS RECOLHÍVEIS
// Produtos Mais Vendidos, Últimas Vendas e Alertas de estoque (painel.html) e
// os montados por htmlRecolhivel (Produtos cadastrados e Histórico de vendas) seguem o mesmo modelo:
// bloco-<id>, botão <id>-botao, painel <id>-painel, contador <id>-contador, resumo <id>-resumo e lista <id>.
// ==========================================

// Quantos itens o Painel mostra no ranking e nas últimas vendas (os mesmos 5 de antes)
const LIMITE_RANKING_PAINEL = 5;
const LIMITE_ULTIMAS_VENDAS_PAINEL = 5;

// Painel recolhível, fechado, para as telas montadas aqui. Depois de colocar na página, chamar prepararRecolhiveis().
function htmlRecolhivel(id, icone, titulo, carregando) {
    return `
        <div class="coluna-recolhiveis">
        <section class="bloco recolhivel" id="bloco-${id}" data-estado="carregando">
            <h3 class="recolhivel-titulo">
                <button type="button" class="recolhivel-botao" id="${id}-botao"
                        aria-expanded="false" aria-controls="${id}-painel">
                    <span class="recolhivel-icone" aria-hidden="true"><svg class="icone"><use href="#i-${icone}"/></svg></span>
                    <span class="recolhivel-nome">${titulo}</span>
                    <span class="recolhivel-contador" id="${id}-contador">…</span>
                    <span class="recolhivel-seta" aria-hidden="true"><svg class="icone"><use href="#i-seta"/></svg></span>
                </button>
            </h3>

            <div class="recolhivel-painel" id="${id}-painel" inert>
                <div class="recolhivel-conteudo">
                    <p class="recolhivel-resumo" id="${id}-resumo">${carregando}</p>
                    <div class="recolhivel-lista" id="${id}"></div>
                </div>
            </div>
        </section>
        </div>`;
}

// Abre e fecha cada lista, de forma independente. O painel é remontado a cada volta,
// então o clique é ligado de novo (uma vez por montagem).
function prepararRecolhiveis() {
    document.querySelectorAll(".recolhivel-botao").forEach(botao => {
        const painel = document.getElementById(botao.getAttribute("aria-controls"));

        if (!painel || botao.dataset.pronto) return;
        botao.dataset.pronto = "sim";

        botao.addEventListener("click", () => {
            const abrir = botao.getAttribute("aria-expanded") !== "true";

            botao.setAttribute("aria-expanded", String(abrir));
            painel.classList.toggle("aberto", abrir);
            painel.inert = !abrir;
        });
    });
}

function textoQuantidade(numero, singular, plural) {
    return numero + " " + (numero === 1 ? singular : plural);
}

function formatarMoeda(valor) {
    return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Preenche um painel recolhível. Só troca o conteúdo: aberto continua aberto.
function preencherRecolhivel(id, { estado, contador, rotulo, resumo, itens = [] }) {
    const bloco = document.getElementById("bloco-" + id);
    const lista = document.getElementById(id);
    const campoContador = document.getElementById(id + "-contador");
    const campoResumo = document.getElementById(id + "-resumo");

    if (!bloco || !lista || !campoContador || !campoResumo) return;

    bloco.dataset.estado = estado;
    campoContador.textContent = contador;
    if (rotulo) campoContador.setAttribute("aria-label", rotulo);
    else campoContador.removeAttribute("aria-label");
    campoResumo.textContent = resumo;
    lista.replaceChildren(...itens);
}

function mostrarErroRecolhivel(id, oQue) {
    preencherRecolhivel(id, {
        estado: "erro",
        contador: "!",
        resumo: "Não foi possível carregar " + oQue + " agora. Volte ao Painel para tentar de novo."
    });
}

// Um item de lista. Tudo entra como texto (textContent): nomes nunca viram código.
// numeros = [{ rotulo, valor }]; sem rótulo, mostra só o valor em destaque.
function criarItemRecolhivel({ classe = "", posicao = "", nome, detalhe = "", numeros = [], situacao = "" }) {
    const item = document.createElement("li");
    item.className = ("recolhivel-item " + classe).trim();

    const info = document.createElement("div");
    info.className = "item-info";

    const campoNome = document.createElement("strong");
    campoNome.className = "item-nome";

    if (posicao) {
        const campoPosicao = document.createElement("span");
        campoPosicao.className = "item-posicao";
        campoPosicao.textContent = posicao;
        campoNome.appendChild(campoPosicao);
    }

    campoNome.append(nome);
    info.appendChild(campoNome);

    if (detalhe) {
        const campoDetalhe = document.createElement("span");
        campoDetalhe.className = "item-detalhe";
        campoDetalhe.textContent = detalhe;
        info.appendChild(campoDetalhe);
    }

    item.appendChild(info);

    if (numeros.length > 0) {
        const campoNumeros = document.createElement("div");
        campoNumeros.className = "item-numeros";

        numeros.forEach(({ rotulo, valor }) => {
            const campo = document.createElement("span");
            const numero = document.createElement("b");

            numero.textContent = valor;
            if (rotulo) campo.append(rotulo + ": ");
            campo.appendChild(numero);
            campoNumeros.appendChild(campo);
        });

        item.appendChild(campoNumeros);
    }

    if (situacao) {
        const campoSituacao = document.createElement("span");
        campoSituacao.className = "item-situacao";
        campoSituacao.textContent = situacao;
        item.appendChild(campoSituacao);
    }

    return item;
}

// ALERTAS DE ESTOQUE
// Esgotado = quantidade zero ou menos. Estoque baixo = quantidade positiva até o estoque mínimo do produto.
function classificarAlertasEstoque(produtos) {
    const prioridade = { esgotado: 0, baixo: 1 };

    return produtos
        .map(produto => {
            const quantidade = Number(produto.quantidade) || 0;
            const minimo = Number(produto.estoque_minimo) || 0;
            const situacao = quantidade <= 0 ? "esgotado" : quantidade <= minimo ? "baixo" : null;

            return { ...produto, quantidade, minimo, situacao };
        })
        .filter(produto => produto.situacao)
        .sort((a, b) =>
            prioridade[a.situacao] - prioridade[b.situacao] ||
            a.quantidade - b.quantidade ||
            String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR")
        );
}

// alertas = lista de classificarAlertasEstoque(); null = não foi possível consultar
function mostrarAlertasEstoque(alertas) {
    const bloco = document.getElementById("bloco-alertas-estoque");
    const icone = bloco && bloco.querySelector(".recolhivel-icone");

    if (!alertas) {
        mostrarErroRecolhivel("alertas-estoque", "os alertas");
        return;
    }

    const esgotados = alertas.filter(produto => produto.situacao === "esgotado").length;
    const baixos = alertas.length - esgotados;

    // Ícone do título: triângulo de alerta quando há produtos para repor, sinal de ok quando está tudo em dia
    if (icone) {
        const nomeIcone = alertas.length > 0 ? "alerta" : "ok";
        icone.dataset.icone = nomeIcone;
        icone.querySelector("use")?.setAttribute("href", "#i-" + nomeIcone);
    }

    preencherRecolhivel("alertas-estoque", {
        estado: esgotados > 0 ? "esgotado" : baixos > 0 ? "baixo" : "ok",
        contador: alertas.length,
        rotulo: textoQuantidade(alertas.length, "produto em alerta", "produtos em alerta"),
        resumo: alertas.length === 0
            ? "Nenhum produto em alerta. Estoque em dia."
            : [
                esgotados > 0 ? textoQuantidade(esgotados, "esgotado", "esgotados") : "",
                baixos > 0 ? textoQuantidade(baixos, "com estoque baixo", "com estoque baixo") : ""
            ].filter(Boolean).join(" · "),
        itens: alertas.map(produto => criarItemRecolhivel({
            classe: "alerta-" + produto.situacao,
            nome: produto.nome || "Produto sem nome",
            detalhe: [
                produto.cor ? "Cor: " + produto.cor : "",
                produto.tamanho ? "Tam.: " + produto.tamanho : ""
            ].filter(Boolean).join(" · "),
            numeros: [
                { rotulo: "Atual", valor: produto.quantidade },
                { rotulo: "Mínimo", valor: produto.minimo }
            ],
            situacao: produto.situacao === "esgotado" ? "Esgotado" : "Estoque baixo"
        }))
    });
}

// PRODUTOS MAIS VENDIDOS: produtos = [{ nome, quantidade }] já em ordem; null = não foi possível consultar
function mostrarRankingProdutos(produtos) {
    if (!produtos) {
        mostrarErroRecolhivel("ranking-produtos", "o ranking");
        return;
    }

    preencherRecolhivel("ranking-produtos", {
        estado: produtos.length > 0 ? "cheio" : "vazio",
        contador: produtos.length,
        rotulo: textoQuantidade(produtos.length, "produto no ranking", "produtos no ranking"),
        resumo: produtos.length === 0 ? "Nenhuma venda registrada."
            : produtos.length === 1 ? "O produto mais vendido, por unidades."
            : "Os " + produtos.length + " produtos mais vendidos, por unidades.",
        itens: produtos.map((produto, indice) => criarItemRecolhivel({
            posicao: (indice + 1) + "º",
            nome: produto.nome || "Produto sem nome",
            numeros: [{ valor: textoQuantidade(produto.quantidade, "unidade", "unidades") }]
        }))
    });
}

// ÚLTIMAS VENDAS: vendas já em ordem, da mais recente para a mais antiga; null = não foi possível consultar
function mostrarUltimasVendas(vendas) {
    if (!vendas) {
        mostrarErroRecolhivel("ultimas-vendas", "as últimas vendas");
        return;
    }

    preencherRecolhivel("ultimas-vendas", {
        estado: vendas.length > 0 ? "cheio" : "vazio",
        contador: vendas.length,
        rotulo: textoQuantidade(vendas.length, "venda na lista", "vendas na lista"),
        resumo: vendas.length === 0 ? "Nenhuma venda registrada."
            : vendas.length === 1 ? "A venda mais recente."
            : "As " + vendas.length + " vendas mais recentes.",
        itens: vendas.map(venda => criarItemRecolhivel({
            nome: new Date(venda.created_at).toLocaleDateString("pt-BR"),
            detalhe: venda.forma_pagamento || "Pagamento não informado",
            numeros: [{ valor: formatarMoeda(venda.total) }]
        }))
    });
}

// HISTÓRICO DE VENDAS (abas Vendas e Relatórios): total = null quando não foi possível consultar
function mostrarHistoricoVendas(id, total, itens, falha = "") {
    const lista = document.getElementById(id);
    if (!lista) return;
    const rolagem = lista.scrollTop;
    const quantidade = textoQuantidade(total, "venda registrada", "vendas registradas");

    preencherRecolhivel(id, total === null
        ? { estado: "erro", contador: "!", resumo: falha }
        : {
            estado: total > 0 ? "cheio" : "vazio",
            contador: total,
            rotulo: quantidade,
            resumo: total === 0 ? "Nenhuma venda registrada." : quantidade + ", da mais recente para a mais antiga.",
            itens
        });
    lista.scrollTop = rolagem;
}

// Carregar indicadores do painel
// ==========================================
// BOAS-VINDAS: a saudação "Olá, Vihh - Store" é fixa e fica em painel.html.
// Nada aqui escreve nela: o carregamento do perfil não pode trocar o texto.
// ==========================================
const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MESES_CURTOS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

// Ex.: "Sex, 26 de Dez de 2026"
function dataCurtaDeHoje(agora = new Date()) {
    return `${DIAS_CURTOS[agora.getDay()]}, ${agora.getDate()} de ${MESES_CURTOS[agora.getMonth()]} de ${agora.getFullYear()}`;
}

// Primeiro nome guardado no cadastro da conta; se não houver, o nome de exibição do perfil (quando existir)
function primeiroNomeDaConta(user, perfil) {
    const dados = user?.user_metadata || {};
    const nome = [dados.nome, dados.full_name, dados.name, perfil?.nome_exibicao]
        .find(valor => typeof valor === "string" && valor.trim()) || "";
    return nome.trim().split(/\s+/)[0] || "";
}

function mostrarDataDeHoje() {
    const dataHoje = document.getElementById("data-hoje");
    if (dataHoje) {
        const agora = new Date();
        dataHoje.textContent = dataCurtaDeHoje(agora);
        const completa = agora.toLocaleDateString("pt-BR", {
            weekday: "long", day: "numeric", month: "long", year: "numeric"
        });
        dataHoje.title = completa.charAt(0).toUpperCase() + completa.slice(1);
    }
}

// ==========================================
// GRÁFICO "VENDAS NOS ÚLTIMOS 7 DIAS": linha suave com área em degradê rosé
// Usa só os totais reais de cada dia. O valor aparece ao passar o mouse, tocar ou focar o ponto.
// ==========================================
const SVG_NS = "http://www.w3.org/2000/svg";
const GRAFICO_LARGURA = 700;
const GRAFICO_ALTURA = 200;
const GRAFICO_MARGEM_X = 24;
const GRAFICO_MARGEM_TOPO = 18;
const GRAFICO_MARGEM_BASE = 6;

// Curva monotônica (Fritsch–Carlson): passa por todos os pontos sem "inventar" picos nem valores abaixo de zero
function caminhoSuave(pontos) {
    const n = pontos.length;
    if (n === 0) return "";
    if (n === 1) return `M${pontos[0].x},${pontos[0].y}`;

    const inclinacoes = [];
    for (let i = 0; i < n - 1; i++) {
        inclinacoes.push((pontos[i + 1].y - pontos[i].y) / (pontos[i + 1].x - pontos[i].x));
    }

    const tangentes = pontos.map((_, i) => {
        if (i === 0) return inclinacoes[0];
        if (i === n - 1) return inclinacoes[n - 2];
        const a = inclinacoes[i - 1];
        const b = inclinacoes[i];
        return a * b <= 0 ? 0 : (a + b) / 2;
    });

    for (let i = 0; i < n - 1; i++) {
        if (inclinacoes[i] === 0) {
            tangentes[i] = 0;
            tangentes[i + 1] = 0;
            continue;
        }
        const a = tangentes[i] / inclinacoes[i];
        const b = tangentes[i + 1] / inclinacoes[i];
        const soma = a * a + b * b;
        if (soma > 9) {
            const t = 3 / Math.sqrt(soma);
            tangentes[i] = t * a * inclinacoes[i];
            tangentes[i + 1] = t * b * inclinacoes[i];
        }
    }

    const arredondar = valor => Math.round(valor * 100) / 100;
    let caminho = `M${arredondar(pontos[0].x)},${arredondar(pontos[0].y)}`;
    for (let i = 0; i < n - 1; i++) {
        const passo = (pontos[i + 1].x - pontos[i].x) / 3;
        caminho += ` C${arredondar(pontos[i].x + passo)},${arredondar(pontos[i].y + tangentes[i] * passo)}`
            + ` ${arredondar(pontos[i + 1].x - passo)},${arredondar(pontos[i + 1].y - tangentes[i + 1] * passo)}`
            + ` ${arredondar(pontos[i + 1].x)},${arredondar(pontos[i + 1].y)}`;
    }
    return caminho;
}

function elementoSvg(nome, atributos = {}) {
    const elemento = document.createElementNS(SVG_NS, nome);
    Object.entries(atributos).forEach(([chave, valor]) => elemento.setAttribute(chave, valor));
    return elemento;
}

// Passo "redondo" para os números do eixo (1, 2, 2,5 ou 5 vezes uma potência de 10)
function passoDoEixo(valor) {
    if (!(valor > 0)) return 1;
    const potencia = Math.pow(10, Math.floor(Math.log10(valor)));
    const fracao = valor / potencia;
    const base = fracao <= 1 ? 1 : fracao <= 2 ? 2 : fracao <= 2.5 ? 2.5 : fracao <= 5 ? 5 : 10;
    return base * potencia;
}

// Marcas do eixo a partir da maior venda real: 0 até um pouco acima dela, em até 4 partes
function marcasDoEixo(maior) {
    if (!(maior > 0)) return [0];
    const passo = passoDoEixo(maior / 4);
    const partes = Math.max(1, Math.ceil(maior / passo - 1e-9));
    return Array.from({ length: partes + 1 }, (_, i) => Math.round(i * passo * 100) / 100);
}

const formatoEixo = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });

// dias = [{ dia: "sáb.", data: "26/12", total: 120 }, ...] (do mais antigo para hoje)
function desenharGraficoVendas(grafico, dias) {
    if (!grafico) return;

    grafico.replaceChildren();
    grafico.classList.add("grafico-linha");

    const maior = Math.max(...dias.map(item => item.total), 0);
    const marcas = marcasDoEixo(maior);
    const escala = marcas[marcas.length - 1] || 1;
    const totalSemana = dias.reduce((soma, item) => soma + item.total, 0);
    const alturaUtil = GRAFICO_ALTURA - GRAFICO_MARGEM_TOPO - GRAFICO_MARGEM_BASE;
    const passoX = (GRAFICO_LARGURA - GRAFICO_MARGEM_X * 2) / Math.max(dias.length - 1, 1);

    const pontos = dias.map((item, i) => ({
        x: GRAFICO_MARGEM_X + passoX * i,
        y: GRAFICO_MARGEM_TOPO + alturaUtil * (1 - item.total / escala),
        item
    }));

    grafico.setAttribute("role", "group");
    grafico.setAttribute("aria-label",
        "Vendas nos últimos 7 dias: " + formatarMoeda(totalSemana) + " no total");

    // Área do desenho
    const area = document.createElement("div");
    area.className = "grafico-area";

    const svg = elementoSvg("svg", {
        class: "grafico-svg",
        viewBox: `0 0 ${GRAFICO_LARGURA} ${GRAFICO_ALTURA}`,
        preserveAspectRatio: "none",
        "aria-hidden": "true",
        focusable: "false"
    });

    const defs = elementoSvg("defs");
    const degrade = elementoSvg("linearGradient", { id: "grafico-degrade", x1: "0", y1: "0", x2: "0", y2: "1" });
    degrade.append(
        elementoSvg("stop", { offset: "0%", class: "grafico-degrade-topo" }),
        elementoSvg("stop", { offset: "100%", class: "grafico-degrade-base" })
    );
    defs.appendChild(degrade);
    svg.appendChild(defs);

    // Linhas-guia na altura de cada número do eixo (sem vendas: três linhas discretas)
    const fracoesGuia = marcas.length > 1 ? marcas.map(marca => 1 - marca / escala) : [0, 0.5, 1];
    fracoesGuia.forEach(fracao => {
        const y = GRAFICO_MARGEM_TOPO + alturaUtil * fracao;
        svg.appendChild(elementoSvg("line", {
            class: "grafico-guia",
            x1: 0, x2: GRAFICO_LARGURA, y1: y, y2: y
        }));
    });

    const linha = caminhoSuave(pontos);
    const base = GRAFICO_ALTURA - GRAFICO_MARGEM_BASE;
    const ultimo = pontos[pontos.length - 1];
    svg.appendChild(elementoSvg("path", {
        class: "grafico-preenchimento",
        d: `${linha} L${ultimo.x},${base} L${pontos[0].x},${base} Z`
    }));
    svg.appendChild(elementoSvg("path", { class: "grafico-traco", d: linha }));
    area.appendChild(svg);

    // Caixa com o valor do dia (uma só, movida até o ponto escolhido)
    const dica = document.createElement("div");
    dica.className = "grafico-dica";
    dica.setAttribute("role", "status");
    dica.hidden = true;

    let pontoAtivo = null;

    function mostrarDica(botao, ponto) {
        if (pontoAtivo && pontoAtivo !== botao) pontoAtivo.classList.remove("ativo");
        pontoAtivo = botao;
        botao.classList.add("ativo");

        dica.replaceChildren();
        const valor = document.createElement("strong");
        valor.textContent = formatarMoeda(ponto.item.total);
        const quando = document.createElement("span");
        quando.textContent = `${ponto.item.dia} ${ponto.item.data}`;
        dica.append(valor, quando);

        const esquerda = (ponto.x / GRAFICO_LARGURA) * 100;
        dica.style.left = esquerda + "%";
        dica.style.top = (ponto.y / GRAFICO_ALTURA) * 100 + "%";
        dica.dataset.lado = esquerda < 15 ? "inicio" : esquerda > 85 ? "fim" : "meio";
        dica.hidden = false;
    }

    function esconderDica() {
        if (pontoAtivo) pontoAtivo.classList.remove("ativo");
        pontoAtivo = null;
        dica.hidden = true;
    }

    pontos.forEach(ponto => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "grafico-ponto";
        botao.style.left = (ponto.x / GRAFICO_LARGURA) * 100 + "%";
        botao.style.top = (ponto.y / GRAFICO_ALTURA) * 100 + "%";
        botao.dataset.valor = String(ponto.item.total);
        botao.setAttribute("aria-label", `${ponto.item.dia} ${ponto.item.data}: ${formatarMoeda(ponto.item.total)}`);

        botao.addEventListener("pointerenter", () => mostrarDica(botao, ponto));
        botao.addEventListener("focus", () => mostrarDica(botao, ponto));
        botao.addEventListener("click", () => mostrarDica(botao, ponto));
        botao.addEventListener("blur", esconderDica);
        area.appendChild(botao);
    });

    area.addEventListener("pointerleave", evento => {
        if (evento.pointerType === "mouse" && !area.contains(document.activeElement)) esconderDica();
    });
    area.appendChild(dica);

    // Dias embaixo do gráfico
    const legenda = document.createElement("div");
    legenda.className = "grafico-dias";
    legenda.setAttribute("aria-hidden", "true");
    pontos.forEach(ponto => {
        const dia = document.createElement("span");
        dia.style.left = (ponto.x / GRAFICO_LARGURA) * 100 + "%";
        dia.textContent = ponto.item.dia;
        legenda.appendChild(dia);
    });

    // Números do eixo à esquerda (em reais, tirados só das vendas reais)
    const eixo = document.createElement("div");
    eixo.className = "grafico-eixo";
    eixo.setAttribute("aria-hidden", "true");
    marcas.forEach(marca => {
        const rotulo = document.createElement("span");
        rotulo.style.top = ((GRAFICO_MARGEM_TOPO + alturaUtil * (1 - marca / escala)) / GRAFICO_ALTURA) * 100 + "%";
        rotulo.textContent = formatoEixo.format(marca);
        eixo.appendChild(rotulo);
    });

    grafico.append(eixo, area, legenda);

    if (totalSemana === 0) {
        const aviso = document.createElement("p");
        aviso.className = "grafico-vazio";
        aviso.textContent = "Nenhuma venda nos últimos 7 dias.";
        grafico.appendChild(aviso);
    }
}

async function carregarIndicadoresPainel() {
        const painelAtual = document.getElementById("vendas-hoje");

    if (!painelAtual) return;

    mostrarDataDeHoje();

    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) {
        console.error("Usuário não autenticado.");
        return;
    }
    prepararRecolhiveis();
    // Consultar produtos cadastrados
const { data: produtos, error: erroProdutos } =
    await buscarTodosRegistros(
        "produtos",
        "id, nome, cor, tamanho, quantidade, estoque_minimo",
        user.id
    );
if (!painelAtual.isConnected) return;
if (erroProdutos) {
    // Sem os produtos, só os alertas ficam sem dados; vendas, ranking e gráfico continuam
    console.error("Erro ao carregar produtos:", erroProdutos);
    mostrarAlertasEstoque(null);
} else {
    // Atualizar total de produtos cadastrados
    const totalProdutos = document.getElementById("total-produtos");

    if (totalProdutos) {
        totalProdutos.textContent = produtos.length;
    }

    // Identificar produtos esgotados ou com estoque baixo
    const produtosEstoqueBaixo = classificarAlertasEstoque(produtos);

    // Atualizar indicador de estoque baixo
    const estoqueBaixo = document.getElementById("estoque-baixo");

    if (estoqueBaixo) {
        estoqueBaixo.textContent = textoQuantidade(produtosEstoqueBaixo.length, "item", "itens");
    }

    // Exibir alertas de estoque (lista recolhível)
    mostrarAlertasEstoque(produtosEstoqueBaixo);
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
    mostrarUltimasVendas(null);
    mostrarRankingProdutos(null);
    const grafico = document.getElementById("grafico-vendas");
    if (grafico) {
        grafico.classList.remove("grafico-linha");
        grafico.textContent = "Não foi possível carregar o gráfico agora. Tente de novo em instantes.";
    }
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
    indicadorVendasHoje.textContent = formatarMoeda(totalVendasHoje);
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
    indicadorVendasMes.textContent = formatarMoeda(totalVendasMes);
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
        data: dia.toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit"
        }),
        total: totalDia
    });
}
    // Exibir gráfico de vendas (linha suave; o valor de cada dia aparece ao passar o mouse ou tocar no ponto)
desenharGraficoVendas(document.getElementById("grafico-vendas"), ultimosSeteDias);
    // Exibir últimas vendas (já estão da mais recente para a mais antiga)
mostrarUltimasVendas(vendas.slice(0, LIMITE_ULTIMAS_VENDAS_PAINEL));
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
    mostrarRankingProdutos(null);
    return;
}
    // Calcular ranking dos produtos mais vendidos (só vendas ativas, por unidades)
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
    .slice(0, LIMITE_RANKING_PAINEL);
    // Exibir ranking dos produtos mais vendidos
mostrarRankingProdutos(produtosMaisVendidos);
}
carregarIndicadoresPainel();

// Voltando ao aplicativo (outra aba, celular desbloqueado, PWA reaberto) com o Painel na tela: busca os números de novo
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && document.getElementById("vendas-hoje")) {
        carregarIndicadoresPainel();
    }
});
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

        ${htmlRecolhivel("lista-produtos", "etiqueta", "Produtos cadastrados", "Carregando produtos...")}
    `;
    prepararRecolhiveis();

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

                ${htmlBuscaProduto("estoque")}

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
                style="width: 100%; min-height: 46px; padding: 11px 13px; border: 1px solid var(--cor-borda); border-radius: 8px; background: var(--cor-branco); color: var(--cor-texto); font-size: 16px"
            >
            <div id="lista-estoque">Carregando...</div>
        </section>

        <section class="bloco">
            <h3>Histórico de movimentações</h3>
            <div id="historico-estoque">Carregando...</div>
        </section>
    `;

const buscaProdutoEstoque = criarBuscaProduto({ sufixo: "estoque" });
buscaProdutoEstoque.carregar();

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

    await buscaProdutoEstoque.carregar();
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
                ${htmlBuscaProduto("venda", "Pesquise: nome, código, cor, tamanho...")}

                <div id="campo-cor-venda" hidden></div>

                <label for="quantidade-venda">Quantidade</label>
                <input
                    type="number"
                    inputmode="numeric"
                    id="quantidade-venda"
                    min="1"
                    step="1"
                    value="1"
                >

                <button type="button" id="adicionar-item-venda" class="btn-secundario">
                    Adicionar à venda
                </button>

                <div id="itens-venda" aria-live="polite"></div>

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

                <p id="subtotal-venda">Subtotal: R$ 0,00</p>
                <h3 id="total-venda">Total: R$ 0,00</h3>

                <button type="submit">
                    Finalizar venda
                </button>

            </form>
        </section>

        ${htmlRecolhivel("historico-vendas", "carrinho", "Histórico de vendas", "Carregando vendas...")}
    `;
    prepararRecolhiveis();
// CAMPO PESQUISÁVEL DE PRODUTO DA NOVA VENDA
    const buscaProdutoVenda = criarBuscaProduto({
        sufixo: "venda",
        mostrarPreco: true,
        buscaCompleta: true,
        bloquearSemEstoque: true,
        aoMudar: () => {
            atualizarCorVenda();
            atualizarTotalVenda();
        }
    });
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

    // ITENS E TOTAL DA VENDA
    const formularioVenda = document.getElementById("form-venda");
    const quantidadeVenda = document.getElementById("quantidade-venda");
    const descontoVenda = document.getElementById("desconto-venda");
    const totalVenda = document.getElementById("total-venda");
    const itensVenda = document.getElementById("itens-venda");
    const moedaVenda = centavos => (centavos / 100).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

    // Contas em centavos, para não acumular erro de arredondamento
    const emCentavos = valor => Math.round(Number(valor || 0) * 100);
    const subtotalItens = () => vendaAberta.itens.reduce(
        (soma, item) => soma + emCentavos(item.produto.preco) * item.quantidade, 0
    );
    const quantidadeNaVenda = produtoId => vendaAberta.itens
        .filter(item => item.produto.id === produtoId)
        .reduce((soma, item) => soma + item.quantidade, 0);

    // O produto selecionado e ainda não adicionado também conta: "Finalizar venda" o inclui
    function atualizarTotalVenda() {
        const selecionado = buscaProdutoVenda.produto();
        const quantidade = Math.max(0, Number(quantidadeVenda.value || 0));
        const subtotal = subtotalItens() +
            (selecionado ? emCentavos(selecionado.preco) * quantidade : 0);
        const desconto = Math.max(0, emCentavos(descontoVenda.value));

        document.getElementById("subtotal-venda").textContent =
            "Subtotal: " + moedaVenda(subtotal) +
            (selecionado && vendaAberta.itens.length ? " (inclui o produto selecionado acima)" : "");
        totalVenda.textContent = "Total: " + moedaVenda(Math.max(0, subtotal - desconto));
    }

    function mostrarItensVenda() {
        itensVenda.replaceChildren(...vendaAberta.itens.map(item => {
            const { produto } = item;
            const nome = descricaoProduto({ ...produto, cor: item.cor });
            const saldo = Number(produto.quantidade) || 0;

            const linha = document.createElement("div");
            linha.className = "item-venda";
            linha.dataset.id = produto.id;

            const descricao = document.createElement("p");
            const titulo = document.createElement("strong");
            titulo.textContent = nome;
            descricao.append(
                titulo,
                `${item.quantidade} × ${moedaVenda(emCentavos(produto.preco))} = ` +
                moedaVenda(emCentavos(produto.preco) * item.quantidade)
            );
            linha.appendChild(descricao);

            if (quantidadeNaVenda(produto.id) > saldo) {
                const aviso = document.createElement("p");
                aviso.className = "aviso-saldo";
                aviso.textContent = "Saldo disponível: " + saldo;
                linha.appendChild(aviso);
            }

            const criarBotao = (texto, rotulo, desativado, acao) => {
                const botao = document.createElement("button");
                botao.type = "button";
                botao.className = "btn-secundario";
                botao.textContent = texto;
                botao.setAttribute("aria-label", rotulo + ": " + nome);
                botao.disabled = desativado;
                botao.addEventListener("click", () => {
                    acao();
                    atualizarItensVenda();
                });
                return botao;
            };
            const quantidade = document.createElement("span");
            quantidade.textContent = item.quantidade;

            const acoes = document.createElement("div");
            acoes.className = "acoes-item-venda";
            acoes.append(
                criarBotao("−", "Diminuir quantidade", item.quantidade <= 1, () => item.quantidade--),
                quantidade,
                criarBotao("+", "Aumentar quantidade", quantidadeNaVenda(produto.id) >= saldo, () => item.quantidade++),
                criarBotao("Remover", "Remover da venda", false, () => {
                    vendaAberta.itens = vendaAberta.itens.filter(outro => outro !== item);
                })
            );
            linha.appendChild(acoes);
            return linha;
        }));
    }

    function atualizarItensVenda() {
        mostrarItensVenda();
        // Com itens na venda, o campo de produto pode ficar vazio ao finalizar
        buscaProdutoVenda.definirOpcional(vendaAberta.itens.length > 0);
        atualizarTotalVenda();
    }

    // Busca saldo e preço atuais e repassa aos itens que já estão na venda
    async function atualizarProdutosVenda() {
        await buscaProdutoVenda.carregar();

        const cadastrados = buscaProdutoVenda.todos();
        // Lista vazia = falha ao carregar: mantém os itens como estavam
        if (cadastrados.length > 0) {
            vendaAberta.itens.forEach(item => {
                item.produto = cadastrados.find(produto => produto.id === item.produto.id) ||
                    { ...item.produto, quantidade: 0 };
            });
        }
        if (formularioVenda.isConnected) atualizarItensVenda();
    }

    // Só aparece quando o cadastro junta várias cores: pergunta qual foi vendida
    function atualizarCorVenda() {
        const area = document.getElementById("campo-cor-venda");
        const cor = String(buscaProdutoVenda.produto()?.cor ?? "").trim();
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

    // Passa o produto selecionado para os itens da venda. Lança erro se algo estiver faltando.
    function incluirProdutoSelecionado() {
        const produto = buscaProdutoVenda.produto();
        const quantidade = Number(quantidadeVenda.value);

        if (!produto) {
            throw new Error("Selecione um produto da lista.");
        }

        if (!Number.isInteger(quantidade) || quantidade <= 0) {
            throw new Error("Informe uma quantidade válida.");
        }

        // Cadastro com várias cores: vale a cor escolhida na venda
        const cores = listaDeCores(produto.cor);
        let cor = String(produto.cor ?? "").trim();

        if (cores.length > 1 || corGenerica(produto.cor)) {
            cor = document.getElementById("cor-venda")?.value.trim() || "";

            if (!cor || corGenerica(cor) || listaDeCores(cor).length > 1 ||
                (cores.length > 1 && !cores.includes(cor))) {
                throw new Error("Informe uma única cor vendida.");
            }
        }

        const saldo = Number(produto.quantidade) || 0;
        const jaNaVenda = quantidadeNaVenda(produto.id);

        if (jaNaVenda + quantidade > saldo) {
            throw new Error(
                `Estoque insuficiente de ${descricaoProduto(produto)}. Disponível: ${saldo}` +
                (jaNaVenda ? ` (${jaNaVenda} já nesta venda).` : ".")
            );
        }

        const repetido = vendaAberta.itens.find(item =>
            item.produto.id === produto.id && normalizarTexto(item.cor) === normalizarTexto(cor)
        );

        if (repetido) {
            repetido.quantidade += quantidade;
        } else {
            vendaAberta.itens.push({ produto, cor, quantidade });
        }

        buscaProdutoVenda.limpar();
        quantidadeVenda.value = "1";
        atualizarItensVenda();
    }

    function adicionarItemVenda() {
        try {
            incluirProdutoSelecionado();
            // No computador, já fica pronto para a próxima peça; no celular, abriria o teclado sobre a lista
            if (matchMedia("(pointer: fine)").matches) {
                document.getElementById("busca-produto-venda").focus();
            }
        } catch (erro) {
            alert(erro.message);
            // O saldo pode ter mudado em outro aparelho
            atualizarProdutosVenda();
        }
    }

    document.getElementById("adicionar-item-venda").addEventListener("click", adicionarItemVenda);
    quantidadeVenda.addEventListener("keydown", evento => {
        // Enter na quantidade adiciona a peça, em vez de finalizar a venda
        if (evento.key !== "Enter") return;
        evento.preventDefault();
        adicionarItemVenda();
    });

    formularioVenda.addEventListener("reset", () => setTimeout(atualizarCorVenda));
    quantidadeVenda.addEventListener("input", atualizarTotalVenda);
    descontoVenda.addEventListener("input", atualizarTotalVenda);

    atualizarItensVenda();
    atualizarProdutosVenda();
    carregarClientesVenda();
// FINALIZAR E REGISTRAR VENDA
// Venda, itens e baixa no estoque são gravados juntos no banco, em uma operação única
// (supabase/migrations/20261219120000_registrar_venda_varios_itens.sql).

formularioVenda.addEventListener("submit", async (event) => {
    event.preventDefault();

    const botao = formularioVenda.querySelector('button[type="submit"]');
    if (botao.disabled) return;
    botao.disabled = true;
    // Nada muda na venda enquanto ela está sendo gravada
    formularioVenda.inert = true;

    try {
        const { data: usuario, error: erroUsuario } =
            await supabaseClient.auth.getUser();

        if (erroUsuario || !usuario.user) {
            throw new Error("Usuário não autenticado.");
        }

        if (buscaProdutoVenda.produto()) incluirProdutoSelecionado();

        if (vendaAberta.itens.length === 0) {
            throw new Error("Adicione pelo menos um produto à venda.");
        }

        const pagamento = document.getElementById("pagamento-venda").value;

        if (!pagamento) {
            throw new Error("Selecione a forma de pagamento.");
        }

        const desconto = Number(descontoVenda.value || 0);

        if (!Number.isFinite(desconto) || desconto < 0 || emCentavos(desconto) > subtotalItens()) {
            throw new Error("Informe um desconto válido.");
        }

        const dados = {
            p_itens: vendaAberta.itens.map(item => ({
                produto_id: item.produto.id,
                cor: item.cor,
                quantidade: item.quantidade,
                preco_unitario: Number(item.produto.preco || 0)
            })),
            p_desconto: desconto,
            p_forma_pagamento: pagamento,
            p_cliente_id: document.getElementById("cliente-venda").value || null,
            p_observacao: document.getElementById("observacao-venda").value
        };

        // Repetir o mesmo envio usa a mesma chave, e o banco não grava a venda duas vezes
        const conteudo = JSON.stringify(dados);
        if (vendaAberta.tentativa?.conteudo !== conteudo) {
            vendaAberta.tentativa = { conteudo, chave: novaChaveDeOperacao() };
        }

        const { error } = await supabaseClient.rpc("registrar_venda", {
            p_chave: vendaAberta.tentativa.chave,
            ...dados
        });

        if (error) {
            // Sem código = não houve resposta do banco (internet caiu, por exemplo)
            throw new Error(error.code
                ? mensagemErroVenda(error)
                : "não houve resposta, e a venda pode ter sido gravada. Verifique a internet e toque em " +
                  "Finalizar venda de novo, sem mudar nada: ela não será duplicada.");
        }

        vendaAberta.itens = [];
        vendaAberta.tentativa = null;

        alert("Venda realizada com sucesso!");

        formularioVenda.reset();

        // A venda já foi gravada: uma falha ao recarregar as listas (por exemplo,
        // se a pessoa trocou de aba) não deve aparecer como falha da venda.
        try {
            await recarregarVendas();
        } catch (erroAtualizacaoTela) {
            console.error("Venda registrada, mas a tela não foi atualizada:", erroAtualizacaoTela);
        }

    } catch (erro) {
        console.error("Erro ao finalizar venda:", erro);
        alert("Não foi possível finalizar a venda: " + erro.message);
        // Preço ou saldo podem ter mudado; os itens continuam na venda. Sem await, para não prender a tela
        atualizarProdutosVenda();

    } finally {
        formularioVenda.inert = false;
        botao.disabled = false;
    }
});
// CARREGAR HISTÓRICO DE VENDAS
async function carregarHistoricoVendas() {
    const lista = document.getElementById("historico-vendas");

    // A lista atual continua na tela enquanto a nova não chega, para não perder a rolagem
    document.getElementById("historico-vendas-resumo").textContent = "Carregando vendas...";

    const { data: usuario } = await supabaseClient.auth.getUser();

    if (!lista.isConnected) return;
    if (!usuario.user) {
        mostrarHistoricoVendas("historico-vendas", null, [], "Usuário não autenticado.");
        return;
    }

    // count: total real no banco, mesmo que a consulta devolva só uma parte
    const { data: vendas, error, count } = await supabaseClient
        .from("vendas")
        .select("*", { count: "exact" })
        .eq("user_id", usuario.user.id)
        .eq("status", "concluida")
        .order("created_at", { ascending: false });

    if (!lista.isConnected) return;
    if (error) {
        console.error(error);
        mostrarHistoricoVendas("historico-vendas", null, [], "Erro ao carregar vendas.");
        return;
    }

    if (!vendas || vendas.length === 0) {
        mostrarHistoricoVendas("historico-vendas", 0, []);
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

    if (!lista.isConnected) return;

    const blocos = vendas.map(venda => {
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
    modal.dataset.janelaAberta = ""; // adia a atualização automática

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
    background: "var(--cor-branco)",
    color: "var(--cor-texto)",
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
        // A edição no banco (atualizar_venda) só aceita vendas com um único item
        if (itensDaVenda.length === 1) acoes.appendChild(botaoEditar);
        acoes.appendChild(botaoExcluir);

        bloco.appendChild(acoes);
        return bloco;
    });

    mostrarHistoricoVendas("historico-vendas", count ?? vendas.length, blocos);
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
        background: "var(--cor-branco)",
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
    await atualizarProdutosVenda();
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

        ${htmlRecolhivel("lista-relatorios", "carrinho", "Histórico de vendas", "Carregando vendas...")}
    `;
    prepararRecolhiveis();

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
            mostrarHistoricoVendas("lista-relatorios", null, [], "Usuário não autenticado.");
            return;
        }

        // Busca paginada: o Supabase devolve no máximo 1000 linhas por consulta
        const { data: vendas, error } = await buscarVendasAtivas(user.id);

        if (!lista.isConnected) return;
        if (error) {
            resumo.textContent = "Erro ao carregar relatórios.";
            mostrarHistoricoVendas("lista-relatorios", null, [], "Erro ao carregar vendas.");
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

        mostrarHistoricoVendas("lista-relatorios", dados.length, dados.map(venda => {
            const item = document.createElement("div");
            item.className = "item-lista";

           item.textContent =
    new Date(venda.created_at).toLocaleString("pt-BR") + " | " +
    (venda.forma_pagamento || "Não informado") + " | " +
    moeda(Number(venda.total || 0));

            return item;
        }));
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
  <h3>Aparência</h3>
  <p>Escolha como o sistema aparece neste aparelho. A troca vale na hora.</p>
  <div class="opcoes-tema" role="radiogroup" aria-label="Tema do sistema">
    <label class="opcao-tema"><input type="radio" name="tema" value="claro"> ☀️ Claro</label>
    <label class="opcao-tema"><input type="radio" name="tema" value="escuro"> 🌙 Escuro</label>
  </div>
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

    window.viihAtualizacao?.formularioSalvo(formConfig);
    alert("Configurações salvas com sucesso!");
});

    // Aparência: marca o tema em uso e troca na hora, sem precisar salvar
    aplicarTema(temaAtual());
    document.querySelectorAll('input[name="tema"]').forEach(opcao => {
        opcao.addEventListener("change", () => {
            if (opcao.checked) salvarTema(opcao.value);
        });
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

// Depois de uma atualização automática, volta para a aba que estava aberta
if (window.viihAtualizacao?.abaAnterior) {
    document.querySelector(`.menu a[data-pagina="${CSS.escape(window.viihAtualizacao.abaAnterior)}"]`)?.click();
}
