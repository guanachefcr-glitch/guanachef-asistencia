"use strict";

const SERVIDOR =
    "https://script.google.com/macros/s/AKfycbzp_qSv48OtoMaxvSIgpSGyS-2jZQ0yvfilzyudUVvDz9rSs3gP_fT-DS_p8BUp-tW--A/exec";

const CLAVE_REGISTROS = "guanachef_registros_v06";
const CLAVE_ACCION = "guanachef_ultima_accion_v06";

const entrada = document.getElementById("entrada");
const salida = document.getElementById("salida");
const sincronizar = document.getElementById("sincronizar");
const token = document.getElementById("token");
const mensaje = document.getElementById("mensaje");
const pendientes = document.getElementById("pendientes");

let ocupado = false;
let claveValidada = null;

function obtenerRegistros() {
    return JSON.parse(
        localStorage.getItem(CLAVE_REGISTROS) || "[]"
    );
}

function guardarRegistros(registros) {
    localStorage.setItem(
        CLAVE_REGISTROS,
        JSON.stringify(registros)
    );
}

function mostrarMensaje(texto, color) {
    mensaje.textContent = texto;
    mensaje.style.color = color || "#ffffff";
}

function actualizarPendientes() {
    pendientes.textContent =
        "Marcaciones pendientes: " +
        obtenerRegistros().length;
}

function bloquearBotones(valor) {
    ocupado = valor;
    entrada.disabled = valor;
    salida.disabled = valor;
    sincronizar.disabled = valor;
}

async function enviarServidor(datos) {

    const controlador = new AbortController();

    const limite = setTimeout(
        () => controlador.abort(),
        30000
    );

    try {

        const respuesta = await fetch(SERVIDOR, {
            method: "POST",
            mode: "cors",
            credentials: "omit",
            redirect: "follow",
            headers: {
                "Content-Type": "text/plain;charset=UTF-8"
            },
            body: JSON.stringify(datos),
            signal: controlador.signal
        });

        if (!respuesta.ok) {
            throw new Error("Servidor no disponible.");
        }

        return await respuesta.json();

    } finally {

        clearTimeout(limite);

    }
}

async function verificarClave() {

    const clave = token.value;

    if (!clave.trim()) {
        throw new Error("Introduce la clave de autorización.");
    }

    const respuesta = await enviarServidor({
        operacion: "verificar",
        token: clave
    });

    if (!respuesta.ok) {

        claveValidada = null;

        throw new Error(
            respuesta.mensaje || "Clave incorrecta."
        );

    }

    claveValidada = clave;

    return respuesta;
}

async function registrar(accion) {

    if (ocupado) return;

    if (!token.value.trim()) {

        mostrarMensaje(
            "Introduce la clave de autorización.",
            "#ffc107"
        );

        return;
    }

    bloquearBotones(true);

    try {

        if (navigator.onLine) {

            await verificarClave();

        } else if (claveValidada !== token.value) {

            mostrarMensaje(
                "Sin conexión. La clave no puede verificarse. " +
                "La marcación quedará pendiente de revisión.",
                "#ffc107"
            );

        }

        const registros = obtenerRegistros();

        const ultimo = registros[registros.length - 1];

        const ultimaAccion = ultimo
            ? ultimo.accion
            : localStorage.getItem(CLAVE_ACCION);

        if (ultimaAccion === accion) {

            mostrarMensaje(
                "No puedes repetir la misma marcación.",
                "#ffc107"
            );

            return;

        }

        const registro = {
            id: crypto.randomUUID(),
            accion: accion,
            fechaLocal: new Date().toISOString(),
            redDisponible: navigator.onLine,
            estado: "PENDIENTE"
        };

        registros.push(registro);

        guardarRegistros(registros);

        localStorage.setItem(CLAVE_ACCION, accion);

        actualizarPendientes();

        mostrarMensaje(
            accion + " guardada en el teléfono.",
            "#69db7c"
        );

    } catch (error) {

        mostrarMensaje(
            error.message,
            "#ff6b6b"
        );

        return;

    } finally {

        bloquearBotones(false);

    }

    if (navigator.onLine) {
        await sincronizarRegistros();
    }
}

async function sincronizarRegistros() {

    if (ocupado) return;

    if (!navigator.onLine) {

        mostrarMensaje(
            "Sin Internet. Los registros siguen guardados.",
            "#ffc107"
        );

        return;
    }

    const registros = obtenerRegistros();

    if (registros.length === 0) {

        mostrarMensaje(
            "No hay registros pendientes.",
            "#69db7c"
        );

        return;
    }

    if (!token.value.trim()) {

        mostrarMensaje(
            "Introduce la clave para sincronizar.",
            "#ffc107"
        );

        return;
    }

    bloquearBotones(true);

    mostrarMensaje(
        "Sincronizando registros...",
        "#d4af37"
    );

    try {

        const lote = registros.slice(0, 100);

        const respuesta = await enviarServidor({
            operacion: "sincronizar",
            token: token.value,
            registros: lote
        });

        if (!respuesta.ok) {

            throw new Error(
                respuesta.mensaje ||
                "No se pudo sincronizar."
            );

        }

        if (!Array.isArray(respuesta.confirmados)) {

            throw new Error(
                "Confirmación del servidor no válida."
            );

        }

        const confirmados = new Set(
            respuesta.confirmados
        );

        const restantes = obtenerRegistros().filter(
            registro => !confirmados.has(registro.id)
        );

        guardarRegistros(restantes);

        actualizarPendientes();

        mostrarMensaje(
            "Registros confirmados: " +
            confirmados.size +
            ". Pendientes: " +
            restantes.length +
            ".",
            restantes.length ? "#ffc107" : "#69db7c"
        );

    } catch (error) {

        mostrarMensaje(
            "No se pudo confirmar la sincronización. " +
            "Los registros se conservan. " +
            error.message,
            "#ff6b6b"
        );

    } finally {

        bloquearBotones(false);

    }
}

entrada.addEventListener("click", function () {
    registrar("ENTRADA");
});

salida.addEventListener("click", function () {
    registrar("SALIDA");
});

sincronizar.addEventListener(
    "click",
    sincronizarRegistros
);

token.addEventListener("input", function () {
    claveValidada = null;
});

window.addEventListener(
    "online",
    sincronizarRegistros
);

window.addEventListener("offline", function () {

    mostrarMensaje(
        "Modo sin conexión activado.",
        "#ffc107"
    );

});

async function iniciarSistema() {

    try {

        actualizarPendientes();

        bloquearBotones(false);

        mostrarMensaje(
            "Sistema disponible. Introduce tu clave.",
            "#69db7c"
        );

    } catch (error) {

        bloquearBotones(true);

        mostrarMensaje(
            "Almacenamiento local no disponible.",
            "#ff6b6b"
        );

        return;
    }

    if ("serviceWorker" in navigator) {

        try {

            const registro =
                await navigator.serviceWorker.register(
                    "./sw.js"
                );

            await registro.update();

        } catch (error) {

            console.log(error);

        }
    }
}

iniciarSistema();
