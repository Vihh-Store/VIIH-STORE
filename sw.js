// =========================================
// VIIH-STORE - SERVICE WORKER (PWA)
// Estratégia "rede primeiro": com internet, sempre busca a versão mais nova
// do site; a cópia guardada só é usada quando o aparelho está sem conexão.
// A cada publicação, atualize VERSAO (igual à de pwa.js).
// Dados do Supabase nunca são guardados aqui.
// =========================================

const VERSAO = "2026.12.17.2";
const CACHE = "viih-store-" + VERSAO;

const ARQUIVOS_BASE = [
    "./",
    "./index.html",
    "./painel.html",
    "./script.js",
    "./painel.js",
    "./pwa.js",
    "./css/style.css",
    "./css/painel.css",
    "./css/tema-natal.css",
    "./manifest.webmanifest",
    "./icones/icone-192.png",
    "./icones/icone-512.png",
    "./icones/apple-touch-icon.png"
];

self.addEventListener("install", (evento) => {
    evento.waitUntil(
        caches.open(CACHE).then(cache =>
            // Um arquivo que falhar não impede a instalação
            Promise.all(ARQUIVOS_BASE.map(arquivo =>
                cache.add(new Request(arquivo, { cache: "no-cache" })).catch(() => null)
            ))
        )
    );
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
