import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Página aberta pelo link do e-mail "Esqueci minha senha" (enviado em script.js)

// Mesma configuração de script.js e painel.js
const SUPABASE_URL = 'https://amcmuqdcjkyrzdjeoifl.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_9d9mwTzubX6O_709D0QAbQ_VsYZ9NKM';

// Lido antes de createClient, que consome e limpa o endereço.
// O registro em sessionStorage mantém a troca possível se a página for recarregada.
const REGISTRO = "recuperacaoDeSenha";
const dadosDoLink = new URLSearchParams(location.hash.slice(1));
if (dadosDoLink.get("type") === "recovery") sessionStorage.setItem(REGISTRO, "1");

const supabaseClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const formulario = document.getElementById("formLogin");
const novaSenha = document.getElementById("novaSenha");
const confirmarSenha = document.getElementById("confirmarSenha");
const botao = document.getElementById("btnEntrar");
const mensagem = document.getElementById("mensagemSenha");

function mostrarMensagem(texto, cor = "#343A40") {
    mensagem.textContent = texto;
    mensagem.style.color = cor;
}

function mensagemErro(erro) {
    if (erro.code === "same_password") return "A nova senha precisa ser diferente da atual.";
    if (erro.code === "weak_password") return "Senha fraca. Use mais caracteres, misturando letras e números.";
    if (erro.name === "AuthSessionMissingError" || erro.status === 401 || erro.status === 403) {
        return "O link expirou. Volte ao login e peça um novo em \"Esqueci minha senha\".";
    }
    return "Não foi possível salvar a senha. Verifique a internet e tente de novo.";
}

async function verificarLink() {
    const { data } = await supabaseClient.auth.getSession();

    // Só o link do e-mail libera a troca: ter o sistema aberto no aparelho não basta
    if (dadosDoLink.has("error") || !sessionStorage.getItem(REGISTRO) || !data.session) {
        sessionStorage.removeItem(REGISTRO);
        mostrarMensagem(
            "Este link não é válido ou já expirou. Volte ao login e peça um novo em \"Esqueci minha senha\".",
            "red"
        );
        return;
    }

    mostrarMensagem("Digite a nova senha para " + data.session.user.email + ".");
    formulario.hidden = false;
}

formulario.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (novaSenha.value.length < novaSenha.minLength) {
        mostrarMensagem("A nova senha precisa ter pelo menos 8 caracteres.", "red");
        return;
    }

    if (novaSenha.value !== confirmarSenha.value) {
        mostrarMensagem("As duas senhas não são iguais.", "red");
        return;
    }

    botao.disabled = true;
    mostrarMensagem("Salvando...");

    const { error } = await supabaseClient.auth.updateUser({ password: novaSenha.value });

    if (error) {
        console.error("Erro ao salvar a nova senha:", error);
        mostrarMensagem(mensagemErro(error), "red");
        botao.disabled = false;
        return;
    }

    sessionStorage.removeItem(REGISTRO);
    formulario.reset();
    formulario.hidden = true;

    // Encerra só o acesso aberto pelo link, neste aparelho; a entrada é feita com a senha nova
    await supabaseClient.auth.signOut({ scope: "local" });
    mostrarMensagem("Senha alterada com sucesso! Volte ao login e entre com a nova senha.", "green");
});

verificarLink();
