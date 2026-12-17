"use strict";

const CACHE_NAME = "guanachef-master-control-v06-1";
const CACHE_PREFIX = "guanachef-master-control-";

const ARCHIVOS = [
    "./index.html",
    "./app.js",
    "./manifest.json"
];

// INSTALACIÓN Y ALMACENAMIENTO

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

// ACTIVACIÓN Y LIMPIEZA DE VERSIONES ANTERIORES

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

// FUNCIONAMIENTO CON Y SIN INTERNET

self.addEventListener("fetch", function (event) {

    const solicitud = event.request;
    const url = new URL(solicitud.url);

    // No interceptar solicitudes al servidor externo.

    if (solicitud.method !== "GET") {
        return;
    }

    if (url.origin !== self.location.origin) {
        return;
    }

    if (!url.href.startsWith(self.registration.scope)) {
        return;
    }

    // Abrir la aplicación con o sin conexión.

    if (solicitud.mode === "navigate") {

        event.respondWith(

            fetch(solicitud)
                .catch(function () {

                    return caches.open(CACHE_NAME)
                        .then(function (cache) {

                            return cache.match("./index.html");

                        });

                })

        );

        return;

    }

    // Recuperar archivos de la aplicación.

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

                    const guardado = await cache.match(solicitud);

                    return guardado || respuesta;

                } catch (error) {

                    const guardado = await cache.match(solicitud);

                    if (guardado) {
                        return guardado;
                    }

                    return new Response(
                        "Archivo no disponible sin conexión.",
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
