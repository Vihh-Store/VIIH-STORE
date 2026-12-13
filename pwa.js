// =========================================
// VIIH-STORE - PWA (instalação como aplicativo) e versão do sistema
// A cada publicação, atualize VIIH_VERSAO (igual à VERSAO de sw.js).
// A versão aparece embaixo da assinatura, no login e no menu do painel,
// para conferir no celular se a versão nova já chegou.
// =========================================

const VIIH_VERSAO = "2026.12.13.3";

document.querySelectorAll(".assinatura-dev").forEach(assinatura => {
    const versao = document.createElement("span");
    versao.className = "versao-sistema";
    versao.textContent = "Versão " + VIIH_VERSAO;
    assinatura.appendChild(document.createElement("br"));
    assinatura.appendChild(versao);
});

if ("serviceWorker" in navigator && window.isSecureContext) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch(erro => {
            console.warn("Não foi possível ativar o modo aplicativo (PWA):", erro);
        });
    });
}
