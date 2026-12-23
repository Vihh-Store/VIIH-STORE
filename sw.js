// =========================================
// VIIH-STORE - SERVICE WORKER (PWA)
// Estratégia "rede primeiro": com internet, sempre busca a versão mais nova
// do site; a cópia guardada só é usada quando o aparelho está sem conexão.
// VERSAO é trocada a cada publicação por .github/workflows/publicar.yml (veja pwa.js).
// Dados do Supabase nunca são guardados aqui.
// =========================================

const VERSAO = "2026.12.19";
const CACHE = "viih-store-" + VERSAO;

// Sem estes o sistema não abre: se um falhar, a instalação é desfeita e a cópia anterior continua valendo
const ESSENCIAIS = [
    "./",
    "./index.html",
    "./painel.html",
    "./script.js",
    "./painel.js",
    "./pwa.js",
    "./atualizacao.js",
    "./css/style.css",
    "./css/painel.css",
    "./css/atualizacao.css"
];

const COMPLEMENTARES = [
    "./css/tema-natal.css",
    "./historico-versoes.json",
    "./redefinir-senha.html",
    "./redefinir-senha.js",
    "./manifest.webmanifest",
    "./icones/icone-192.png",
    "./icones/vstory-180.png",
    "./icones/vstory-192.png",
    "./icones/vstory-512.png"
];

self.addEventListener("install", (evento) => {
    evento.waitUntil(
        caches.open(CACHE).then(cache => {
            const guardar = arquivo => cache.add(new Request(arquivo, { cache: "no-cache" }));
            return Promise.all([
                ...ESSENCIAIS.map(guardar),
                ...COMPLEMENTARES.map(arquivo => guardar(arquivo).catch(() => null))
            ]);
        })
    );
    // Pode assumir já: as páginas abertas não buscam mais nenhum arquivo do site.
    // Quem decide a hora de recarregar é atualizacao.js.
    self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
    evento.waitUntil(
        caches.keys()
            .then(nomes => Promise.all(
                nomes
                    .filter(nome => nome.startsWith("viih-store-") && nome !== CACHE)
                    .map(nome => caches.delete(nome))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (evento) => {
    const pedido = evento.request;
    const url = new URL(pedido.url);

    // Só arquivos do próprio site; Supabase, CDN e fontes seguem direto pela rede
    if (pedido.method !== "GET" || url.origin !== self.location.origin) return;

    // A versão publicada é sempre consultada no servidor, nunca guardada
    if (url.pathname.endsWith("/version.json")) return;

    evento.respondWith(redePrimeiro(pedido));
});

async function redePrimeiro(pedido) {
    const cache = await caches.open(CACHE);

    try {
        // "no-cache" obriga o navegador a conferir no servidor se há versão nova
        const resposta = pedido.mode === "navigate"
            ? await fetch(pedido.url, { cache: "no-cache", credentials: "same-origin" })
            : await fetch(pedido, { cache: "no-cache" });

        if (resposta.ok) {
            cache.put(pedido, resposta.clone());
        }
        return resposta;
    } catch (erroDeRede) {
        // Sem internet: usa a última cópia guardada
        const guardada = await cache.match(pedido, { ignoreSearch: true });
        if (guardada) return guardada;

        if (pedido.mode === "navigate") {
            const pagina = await cache.match("./painel.html") || await cache.match("./index.html");
            if (pagina) return pagina;
        }
        throw erroDeRede;
    }
}
