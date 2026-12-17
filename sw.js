"use strict";

// =============================================
// MASTER CONTROL V0.6 - GUANACHEF
// SERVICE WORKER - MODO OFFLINE
// =============================================

const CACHE_NAME = "guanachef-master-control-v06-2";
const CACHE_PREFIX = "guanachef-master-control-";

const ARCHIVOS = [
    "./index.html",
    "./app.js",
    "./manifest.json",
    "./icon-192.png",
    "./icon-512.png"
];

// =============================================
// 01. INSTALACION
// =============================================

self.addEventListener("install", function (event) {

    event.waitUntil(

        caches.open(CACHE_NAME)
            .then(function (cache) {

                return cache.addAll(ARCHIVOS);

            })
            .then(function () {

                return self.skipWaiting();

            })

    );

});

// =============================================
// 02. ACTIVACION
// =============================================

self.addEventListener("activate", function (event) {

    event.waitUntil(

        caches.keys()
            .then(function (nombres) {

                return Promise.all(

                    nombres
                        .filter(function (nombre) {

                            return nombre.startsWith(CACHE_PREFIX)
                                && nombre !== CACHE_NAME;

                        })
                        .map(function (nombre) {

                            return caches.delete(nombre);

                        })

                );

            })
            .then(function () {

                return self.clients.claim();

            })

    );

});

// =============================================
// 03. FUNCIONAMIENTO ONLINE Y OFFLINE
// =============================================

self.addEventListener("fetch", function (event) {

    const solicitud = event.request;
    const url = new URL(solicitud.url);

    // No interceptar solicitudes POST.

    if (solicitud.method !== "GET") {
        return;
    }

    // No interceptar Google Apps Script.

    if (url.origin !== self.location.origin) {
        return;
    }

    if (!url.href.startsWith(self.registration.scope)) {
        return;
    }

    // =========================================
    // ABRIR LA APLICACION
    // =========================================

    if (solicitud.mode === "navigate") {

        event.respondWith(

            caches.open(CACHE_NAME)
                .then(async function (cache) {

                    try {

                        const respuesta = await fetch(solicitud);

                        if (respuesta.ok) {

                            await cache.put(
                                "./index.html",
                                respuesta.clone()
                            );

                            return respuesta;

                        }

                        const guardado =
                            await cache.match("./index.html");

                        return guardado || respuesta;

                    } catch (error) {

                        const guardado =
                            await cache.match("./index.html");

                        return guardado || new Response(
                            "Aplicacion no disponible.",
                            {
                                status: 503,
                                headers: {
                                    "Content-Type": "text/plain"
                                }
                            }
                        );

                    }

                })

        );

        return;

    }

    // =========================================
    // RECUPERAR ARCHIVOS
    // =========================================

    event.respondWith(

        caches.open(CACHE_NAME)
            .then(async function (cache) {

                try {

                    const respuesta = await fetch(solicitud);

                    if (respuesta.ok) {

                        await cache.put(
                            solicitud,
                            respuesta.clone()
                        );

                        return respuesta;

                    }

                    const guardado =
                        await cache.match(solicitud);

                    return guardado || respuesta;

                } catch (error) {

                    const guardado =
                        await cache.match(solicitud);

                    if (guardado) {

                        return guardado;

                    }

                    return new Response(
                        "Archivo no disponible sin conexion.",
                        {
                            status: 503,
                            headers: {
                                "Content-Type": "text/plain"
                            }
                        }
                    );

                }

            })

    );

});

// =============================================
// FIN - MASTER CONTROL V0.6
// =============================================
