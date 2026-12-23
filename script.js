import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

// Configuração do Supabase
const SUPABASE_URL = 'https://amcmuqdcjkyrzdjeoifl.supabase.co';

const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_9d9mwTzubX6O_709D0QAbQ_VsYZ9NKM';

// Se o link do e-mail de recuperação cair no login, leva para a página da nova senha
const linkDeSenha = /[#&](type=recovery|error_code=)/.test(location.hash);
if (linkDeSenha) location.replace("redefinir-senha.html" + location.hash);

// Criar conexão
const supabaseClient = createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    { auth: { detectSessionInUrl: !linkDeSenha } }
);

// Mensagem de retorno do login
const mensagem = document.createElement("p");
mensagem.id = "mensagemLogin";
mensagem.style.textAlign = "center";
mensagem.style.marginTop = "12px";

document.querySelector("#formLogin").appendChild(mensagem);

// Se o painel fechou sozinho, mostra o motivo registrado por ele
const motivoSaidaPainel = sessionStorage.getItem("motivoSaidaPainel");

if (motivoSaidaPainel) {
    sessionStorage.removeItem("motivoSaidaPainel");
    mensagem.textContent = motivoSaidaPainel;
    mensagem.style.color = "red";
}

// Traduz o erro real do Supabase (antes, qualquer erro aparecia como senha incorreta)
function mensagemErroLogin(erro) {
    const texto = String(erro?.message || "").toLowerCase();

    if (texto.includes("invalid login credentials")) {
        return "E-mail ou senha incorretos. Tente novamente.";
    }
    if (texto.includes("email not confirmed")) {
        return "Este e-mail ainda não foi confirmado. Verifique a caixa de entrada.";
    }
    if (erro?.status === 429 || texto.includes("rate limit") || texto.includes("too many")) {
        return "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.";
    }
    if (texto.includes("banned")) {
        return "Este acesso está bloqueado. Verifique o usuário no painel do Supabase.";
    }
    if (texto.includes("failed to fetch") || texto.includes("network")) {
        return "Sem conexão com o servidor. Verifique a internet e tente de novo.";
    }
    return "Não foi possível entrar: " + (erro?.message || "erro desconhecido");
}

// Função de login
document.querySelector("#formLogin").addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.querySelector("#email").value.trim();
    const senha = document.querySelector("#senha").value;

    mensagem.textContent = "Verificando acesso...";
    mensagem.style.color = "#762b59";

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: senha
    });

    if (error) {
        console.error("Erro no login:", error);
        mensagem.textContent = mensagemErroLogin(error);
        mensagem.style.color = "red";
        return;
    }

    mensagem.textContent = "Login realizado com sucesso!";
    mensagem.style.color = "green";

    console.log("Usuário autenticado:", data.user.email);

   window.location.href = "painel.html";
});

// Recuperação de senha
document.querySelector("#esqueciSenha").addEventListener("click", async (event) => {
    event.preventDefault();

    const email = document.querySelector("#email").value.trim();

    if (!email) {
        mensagem.textContent = "Digite seu e-mail para recuperar a senha.";
        mensagem.style.color = "red";
        return;
    }

    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
        redirectTo: new URL("redefinir-senha.html", location.href).href
    });

    if (error) {
        mensagem.textContent = "Não foi possível enviar o e-mail: " + error.message;
        mensagem.style.color = "red";
        return;
    }

    mensagem.textContent = "Confira seu e-mail para redefinir sua senha.";
    mensagem.style.color = "green";
});