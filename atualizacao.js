// =========================================
// VIIH-STORE - ATUALIZAÇÃO AUTOMÁTICA E HISTÓRICO DE VERSÕES
// Compara a versão carregada (VIIH_VERSAO, em pwa.js) com a publicada (version.json).
// Havendo versão nova, avisa e recarrega a página, mas só quando não há venda, cadastro,
// edição, gravação ou formulário em andamento.
// Só recarrega a página: não apaga localStorage, sessão de login nem dados do banco.
// =========================================

window.viihAtualizacao = (() => {
    const CONSULTAR_A_CADA = 60000;
    const SOSSEGO = 10000;         // tempo sem tocar na tela antes de atualizar sozinho
    const CONTAGEM = 5;            // segundos de aviso antes de recarregar
    const CHAVE = "viihAtualizacao"; // sessionStorage: { para, de, aba }

    let versaoNova = null;
    let versaoDispensada = null;   // aviso fechado no X
    let ultimaInteracao = Date.now();
    let naoTentarAntesDe = 0;
    let contagem = null;
    let consultando = false;
    let aplicando = false;

    const esperar = ms => new Promise(resolver => setTimeout(resolver, ms));

    // cache: "no-store" ignora o cache do navegador; sw.js não guarda version.json
    async function buscar(endereco, cache) {
        const controle = new AbortController();
        const limite = setTimeout(() => controle.abort(), 15000);
        try {
            const resposta = await fetch(endereco, { cache, signal: controle.signal });
            if (!resposta.ok) throw new Error(endereco + ": resposta " + resposta.status);
            return await resposta.text();
        } finally {
            clearTimeout(limite);
        }
    }

    // ---------- ÚLTIMA ATUALIZAÇÃO FEITA NESTA ABA ----------
    function lerRegistro() {
        try {
            return JSON.parse(sessionStorage.getItem(CHAVE)) || null;
        } catch {
            return null;
        }
    }

    function gravarRegistro(registro) {
        try {
            if (registro) sessionStorage.setItem(CHAVE, JSON.stringify(registro));
            else sessionStorage.removeItem(CHAVE);
            return true;
        } catch {
            return false;
        }
    }

    const registroInicial = lerRegistro();
    const acabouDeAtualizar = registroInicial?.para === VIIH_VERSAO;
    // Já recarregou para esta versão e ela não veio: não tenta sozinho outra vez (evita repetição sem fim)
    let versaoJaTentada = registroInicial && !acabouDeAtualizar ? registroInicial.para : null;
    const abaAnterior = registroInicial?.aba || null;

    if (acabouDeAtualizar) gravarRegistro(null);
    else if (abaAnterior) gravarRegistro({ ...registroInicial, aba: null });

    // ---------- FORMULÁRIOS NÃO SALVOS ----------
    // Guarda como cada formulário estava quando a pessoa entrou nele
    const formularios = new Map();

    // De senhas, guarda só se o campo está preenchido
    const resumir = (formulario, valor, marcado) => JSON.stringify(
        [...formulario.elements]
            .filter(campo => campo.matches("input, select, textarea"))
            .map(campo => campo.type === "password" ? Boolean(valor(campo))
                : ["checkbox", "radio"].includes(campo.type) ? marcado(campo)
                : valor(campo))
    );
    const situacao = formulario => resumir(formulario, campo => campo.value, campo => campo.checked);

    // Como o formulário é ao abrir a tela, antes de qualquer preenchimento
    const situacaoPadrao = formulario => resumir(
        formulario,
        campo => campo.matches("select")
            ? ([...campo.options].find(opcao => opcao.defaultSelected) || campo.options[0])?.value ?? ""
            : campo.defaultValue,
        campo => campo.defaultChecked
    );

    document.addEventListener("focusin", ({ target }) => {
        if (target.form && !formularios.has(target.form)) {
            formularios.set(target.form, situacao(target.form));
        }
    });

    // Preenchimento que não passou pelo foco (automático do navegador, por exemplo)
    ["input", "change"].forEach(tipo => document.addEventListener(tipo, ({ target }) => {
        if (target.form && !formularios.has(target.form)) {
            formularios.set(target.form, situacaoPadrao(target.form));
        }
    }, true));

    const formularioSalvo = formulario => formularios.set(formulario, situacao(formulario));

    // O evento vem antes de os campos serem limpos
    document.addEventListener("reset", ({ target }) => setTimeout(() => formularioSalvo(target)));

    function ocupado() {
        for (const formulario of formularios.keys()) {
            if (!formulario.isConnected) formularios.delete(formulario);
        }

        return Boolean(
            document.querySelector("dialog[open], [data-janela-aberta]") ||
            // Vendas, edições e gravações: definida em painel.js
            window.viihOperacaoEmAndamento?.() ||
            [...formularios].some(([formulario, antes]) => antes !== situacao(formulario))
        );
    }

    ["pointerdown", "keydown", "input", "wheel", "touchmove"].forEach(tipo =>
        document.addEventListener(tipo, () => { ultimaInteracao = Date.now(); }, { capture: true, passive: true })
    );

    // ---------- AVISO NA TELA ----------
    const aviso = document.createElement("section");
    aviso.className = "aviso-atualizacao";
    aviso.setAttribute("aria-label", "Atualização do sistema");
    aviso.hidden = true;

    const textos = document.createElement("div");
    textos.setAttribute("role", "status");
    const titulo = document.createElement("strong");
    const detalhe = document.createElement("p");
    textos.append(titulo, detalhe);

    // Fora do role="status", para o leitor de tela não falar a cada segundo
    const segundos = document.createElement("span");
    segundos.className = "segundos-atualizacao";
    segundos.setAttribute("aria-hidden", "true");

    const acao = document.createElement("button");
    acao.type = "button";
    const fechar = document.createElement("button");
    fechar.type = "button";
    fechar.className = "fechar-atualizacao";
    fechar.textContent = "×";
    fechar.setAttribute("aria-label", "Fechar aviso");
    fechar.addEventListener("click", () => {
        versaoDispensada = versaoNova;
        aviso.hidden = true;
    });

    aviso.append(fechar, textos, segundos, acao);
    document.body.appendChild(aviso);

    function mostrarAviso({ tipo, textoTitulo, textoDetalhe, restam = null, botao = null, aoClicar = null }) {
        if (aviso.dataset.tipo !== tipo) {
            aviso.dataset.tipo = tipo;
            titulo.textContent = textoTitulo;
            detalhe.textContent = textoDetalhe;
            acao.hidden = !botao;
            acao.textContent = botao || "";
            acao.onclick = aoClicar;
        }
        segundos.textContent = restam === null ? "" : restam + " s";
        aviso.hidden = false;
    }

    // ---------- CONSULTA DA VERSÃO PUBLICADA ----------
    async function consultar() {
        if (consultando || aplicando || document.hidden) return;
        consultando = true;

        try {
            const { versao } = JSON.parse(await buscar("version.json?t=" + Date.now(), "no-store"));
            if (!/^[\w.-]{1,40}$/.test(versao)) throw new Error("version.json inválido");

            if (versao === VIIH_VERSAO) {
                if (versaoNova) aviso.hidden = true;
                versaoNova = null;
            } else {
                versaoNova = versao;
            }
        } catch {
            // Sem internet ou publicação em andamento: tenta de novo na próxima consulta
        } finally {
            consultando = false;
        }
    }

    // A cada segundo, enquanto houver versão nova, decide se já pode atualizar
    function decidir() {
        if (!versaoNova || aplicando || document.hidden) return;

        const comum = { textoTitulo: "Nova versão disponível" };
        const agora = Date.now();

        if (ocupado()) {
            contagem = null;
            if (versaoDispensada === versaoNova) return void (aviso.hidden = true);
            mostrarAviso({ ...comum, tipo: "espera",
                textoDetalhe: "Termine o que está fazendo. O sistema será atualizado em seguida, sem perder nada." });
        } else if (versaoJaTentada === versaoNova) {
            if (versaoDispensada === versaoNova) return;
            mostrarAviso({ ...comum, tipo: "manual", botao: "Atualizar agora", aoClicar: () => aplicar(true),
                textoDetalhe: "A atualização automática não foi concluída. Toque para tentar de novo." });
        } else if (agora < naoTentarAntesDe || agora - ultimaInteracao < SOSSEGO) {
            contagem = null;
            if (versaoDispensada === versaoNova) return void (aviso.hidden = true);
            mostrarAviso({ ...comum, tipo: "breve", botao: "Atualizar agora", aoClicar: () => aplicar(true),
                textoDetalhe: "O sistema será atualizado em instantes." });
        } else {
            contagem = contagem === null ? CONTAGEM : contagem - 1;
            if (contagem <= 0) return void aplicar(false);
            mostrarAviso({ ...comum, tipo: "contagem", restam: contagem, botao: "Atualizar agora", aoClicar: () => aplicar(true),
                textoDetalhe: "Atualizando automaticamente. Seu login continua ativo." });
        }
    }

    // ---------- APLICAÇÃO ----------
    // Espera o service worker novo guardar os arquivos, para o modo sem internet já ter a versão nova
    async function atualizarServiceWorker() {
        const registro = await navigator.serviceWorker?.getRegistration();
        if (!registro) return;

        await registro.update();
        const novo = registro.installing || registro.waiting;
        if (!novo) return;

        await new Promise(resolver => {
            const conferir = () => ["activated", "redundant"].includes(novo.state) && resolver();
            novo.addEventListener("statechange", conferir);
            conferir();
        });
    }

    // Renova no cache do navegador os arquivos desta página (o GitHub Pages pede 10 minutos de cache).
    // Um arquivo que falhar não trava a atualização: a versão nova já foi conferida no pwa.js.
    function renovarArquivos() {
        const enderecos = [...document.querySelectorAll('script[src], link[rel="stylesheet"]')]
            .map(elemento => elemento.src || elemento.href)
            .filter(endereco => new URL(endereco).origin === location.origin);
        return Promise.allSettled([location.href.split("#")[0], ...enderecos].map(endereco => buscar(endereco, "reload")));
    }

    async function aplicar(aPedido) {
        if (aplicando || !versaoNova || ocupado()) return;
        aplicando = true;
        contagem = null;
        const inicio = Date.now();
        mostrarAviso({ tipo: "aplicando", textoTitulo: "Atualizando o sistema…",
            textoDetalhe: "Leva só alguns segundos. Seu login continua ativo." });

        try {
            // O servidor precisa já entregar o código da versão anunciada; senão, recarregar não adiantaria
            const codigo = await buscar("pwa.js", "no-store");
            if (!codigo.includes('"' + versaoNova + '"')) throw new Error("publicação ainda em andamento");

            await Promise.race([atualizarServiceWorker().catch(() => {}), esperar(8000)]);
            await renovarArquivos();

            // A pessoa pode ter voltado a usar o sistema durante a preparação
            if (ocupado() || (!aPedido && ultimaInteracao > inicio)) {
                aplicando = false;
                return;
            }

            const aba = document.querySelector(".menu a.ativo")?.dataset.pagina || null;
            const registrou = gravarRegistro({ para: versaoNova, de: VIIH_VERSAO, aba });
            // Sem esse registro não há como evitar repetições: só recarrega a pedido
            if (!registrou && !aPedido) {
                versaoJaTentada = versaoNova;
                aplicando = false;
                return;
            }

            location.reload();
        } catch (erro) {
            console.warn("Atualização adiada:", erro);
            naoTentarAntesDe = Date.now() + CONSULTAR_A_CADA;
            aplicando = false;
        }
    }

    // ---------- HISTÓRICO DE VERSÕES ----------
    async function mostrarHistorico() {
        if (document.querySelector(".janela-versoes")) return;

        const janela = document.createElement("dialog");
        janela.className = "janela-versoes";
        janela.setAttribute("aria-labelledby", "titulo-versoes");

        const cabecalho = document.createElement("h2");
        cabecalho.id = "titulo-versoes";
        cabecalho.textContent = "Versões e melhorias";
        const atual = document.createElement("p");
        atual.textContent = "Versão em uso: " + VIIH_VERSAO;
        const lista = document.createElement("div");
        lista.textContent = "Carregando...";
        const botao = document.createElement("button");
        botao.type = "button";
        botao.textContent = "Fechar";
        botao.addEventListener("click", () => janela.close());
        janela.addEventListener("close", () => janela.remove());

        janela.append(cabecalho, atual, lista, botao);
        document.body.appendChild(janela);
        janela.showModal();

        try {
            const historico = JSON.parse(await buscar("historico-versoes.json", "no-cache"));
            lista.replaceChildren(...historico.map(({ data, titulo: nome, melhorias }) => {
                const item = document.createElement("section");
                const tituloItem = document.createElement("h3");
                tituloItem.textContent = nome;
                const dia = document.createElement("time");
                dia.dateTime = data;
                dia.textContent = data.split("-").reverse().join("/");
                const pontos = document.createElement("ul");
                pontos.append(...melhorias.map(texto => {
                    const ponto = document.createElement("li");
                    ponto.textContent = texto;
                    return ponto;
                }));
                item.append(dia, tituloItem, pontos);
                return item;
            }));
        } catch (erro) {
            console.error("Erro ao carregar o histórico de versões:", erro);
            lista.textContent = "Não foi possível carregar o histórico. Verifique a internet.";
        }
    }

    document.querySelectorAll("[data-historico-versoes]").forEach(botao =>
        botao.addEventListener("click", mostrarHistorico)
    );

    // ---------- INÍCIO ----------
    if (acabouDeAtualizar) {
        mostrarAviso({ tipo: "concluida", textoTitulo: "Sistema atualizado",
            textoDetalhe: "Você já está usando a versão " + VIIH_VERSAO + ".",
            botao: "Ver novidades", aoClicar: () => { aviso.hidden = true; mostrarHistorico(); } });
        setTimeout(() => { if (aviso.dataset.tipo === "concluida") aviso.hidden = true; }, 10000);
    }

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) return;
        // Dá tempo de a pessoa retomar o que fazia e de o Supabase renovar a sessão
        ultimaInteracao = Date.now();
        contagem = null;
        consultar();
    });
    window.addEventListener("online", consultar);
    setInterval(consultar, CONSULTAR_A_CADA);
    setInterval(decidir, 1000);
    consultar();

    return { abaAnterior, formularioSalvo };
})();
