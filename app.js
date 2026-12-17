"use strict";

const CLAVE_REGISTROS = "guanachef_registros_v06";

const entrada = document.getElementById("entrada");
const salida = document.getElementById("salida");
const sincronizar = document.getElementById("sincronizar");
const token = document.getElementById("token");
const mensaje = document.getElementById("mensaje");
const pendientes = document.getElementById("pendientes");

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
    const registros = obtenerRegistros();

    pendientes.textContent =
        "Marcaciones pendientes: " + registros.length;
}

function registrar(accion) {

    if (!token.value.trim()) {
        mostrarMensaje(
            "Introduce la clave de autorización.",
            "#ffc107"
        );
        return;
    }

    try {

        const registros = obtenerRegistros();

        const ultimo = registros[registros.length - 1];

        if (ultimo && ultimo.accion === accion) {
            mostrarMensaje(
                "No puedes repetir la misma marcación.",
                "#ffc107"
            );
            return;
        }

        const ahora = new Date();

        const registro = {
            id: crypto.randomUUID(),
            accion: accion,
            fechaLocal: ahora.toISOString(),
            redDisponible: navigator.onLine,
            estado: "PENDIENTE"
        };

        registros.push(registro);

        guardarRegistros(registros);
        actualizarPendientes();

        mostrarMensaje(
            accion + " guardada en el teléfono. " +
            "Pendiente de validación.",
            "#69db7c"
        );

    } catch (error) {

        mostrarMensaje(
            "No se pudo guardar la marcación: " +
            error.message,
            "#ff6b6b"
        );

    }
}

function sincronizarRegistros() {

    if (!navigator.onLine) {

        mostrarMensaje(
            "Sin Internet. Los registros siguen guardados.",
            "#ffc107"
        );

        return;
    }

    mostrarMensaje(
        "Conexión disponible. Servidor pendiente de configurar.",
        "#ffc107"
    );
}

entrada.addEventListener("click", function () {
    registrar("ENTRADA");
});

salida.addEventListener("click", function () {
    registrar("SALIDA");
});

sincronizar.addEventListener("click", sincronizarRegistros);

window.addEventListener("online", sincronizarRegistros);

window.addEventListener("offline", function () {

    mostrarMensaje(
        "Modo sin conexión.",
        "#ffc107"
    );

});

async function iniciarSistema() {

    try {

        const prueba = "guanachef_prueba";

        localStorage.setItem(prueba, "OK");
        localStorage.removeItem(prueba);

        actualizarPendientes();

        entrada.disabled = false;
        salida.disabled = false;
        sincronizar.disabled = false;

        mostrarMensaje(
            "Modo de prueba local. No usar para asistencia oficial.",
            "#ffc107"
        );

    } catch (error) {

        mostrarMensaje(
            "Almacenamiento local no disponible.",
            "#ff6b6b"
        );

        return;
    }

    if ("serviceWorker" in navigator) {

        try {

            await navigator.serviceWorker.register("./sw.js");

        } catch (error) {

            console.log(
                "Modo offline pendiente de configurar.",
                error
            );

        }

    }
}

iniciarSistema();
