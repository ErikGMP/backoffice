const API_BASE = "https://portfolio-api-three-black.vercel.app/api/v1";

function verificarToken() {
    const token = localStorage.getItem("authToken");
    if (!token || token === "undefined" || token === "null") {
        return null;
    }

    try {
        const partes = token.split(".");
        if (partes.length !== 3) return null;

        const payload = JSON.parse(atob(partes[1]));
        if (payload.exp && payload.exp * 1000 < Date.now()) {
            localStorage.removeItem("authToken");
            localStorage.removeItem("authUser");
            return null;
        }
        return token;
    } catch {
        localStorage.removeItem("authToken");
        localStorage.removeItem("authUser");
        return null;
    }
}

const token = verificarToken();
if (!token) {
    window.location.replace("index.html");
}

const panelProyectos = document.getElementById("panel-proyectos");
const seccionForm = document.getElementById("seccion-form");
const formProyecto = document.getElementById("form-proyecto");
const tituloForm = document.getElementById("titulo-form");
const mensajeHome = document.getElementById("mensaje-home");

const inputId = document.getElementById("proyecto-id");
const inputTitulo = document.getElementById("titulo");
const inputDescripcion = document.getElementById("descripcion");
const inputTecnologias = document.getElementById("tecnologias");
const inputRepositorio = document.getElementById("repositorio");
const inputImagenes = document.getElementById("imagenes");

const btnAgregar = document.getElementById("btn-agregar");
const btnCancelar = document.getElementById("btn-cancelar");
const btnSalir = document.getElementById("btn-salir");

let proyectos = [];

function obtenerHeaders(conJson = false) {
    const headers = { "auth-token": token };
    if (conJson) {
        headers["Content-Type"] = "application/json";
    }
    return headers;
}

function obtenerUserId() {
    try {
        const user = JSON.parse(localStorage.getItem("authUser"));
        if (user && (user.id || user._id)) return user.id || user._id;

        const payload = JSON.parse(atob(token.split(".")[1]));
        return payload.id || payload._id || payload.userId;
    } catch {
        return null;
    }
}

btnSalir.addEventListener("click", () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    window.location.href = "index.html";
});

btnAgregar.addEventListener("click", () => {
    limpiarFormulario();
    seccionForm.classList.toggle("oculto");
});

btnCancelar.addEventListener("click", () => {
    limpiarFormulario();
    seccionForm.classList.add("oculto");
});

function limpiarFormulario() {
    formProyecto.reset();
    inputId.value = "";
    tituloForm.textContent = "Nuevo Proyecto";
}

async function cargarProyectos() {
    mensajeHome.textContent = "Cargando proyectos...";
    try {
        const res = await fetch(`${API_BASE}/projects`, {
            headers: obtenerHeaders()
        });

        if (res.status === 401 || res.status === 403) {
            localStorage.removeItem("authToken");
            localStorage.removeItem("authUser");
            window.location.replace("index.html");
            return;
        }

        if (!res.ok) throw new Error("Error al obtener proyectos");

        proyectos = await res.json();
        mensajeHome.textContent = "";
        renderizarProyectos();
    } catch (error) {
        mensajeHome.textContent = error.message;
    }
}

function renderizarProyectos() {
    panelProyectos.innerHTML = "";

    if (!Array.isArray(proyectos) || proyectos.length === 0) {
        panelProyectos.innerHTML = `<p class="vacio">No hay proyectos registrados todavía.</p>`;
        return;
    }

    proyectos.forEach((p) => {
        const id = p._id || p.id;
        const tecs = Array.isArray(p.technologies) ? p.technologies.join(", ") : "";
        const imgUrl = Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : "";

        const card = document.createElement("article");
        card.className = "tarjeta";
        card.innerHTML = `
            ${imgUrl ? `<img src="${imgUrl}" alt="${p.title}" class="img-proyecto">` : ""}
            <h3>${p.title}</h3>
            <p>${p.description}</p>
            ${tecs ? `<span class="etiqueta-tec">${tecs}</span>` : ""}
            ${p.repository ? `<a href="${p.repository}" target="_blank" class="link-repo">Ver repositorio</a>` : ""}
            <div class="botones-fila">
                <button class="btn btn-actualizar" data-id="${id}">Actualizar</button>
                <button class="btn btn-eliminar" data-id="${id}">Eliminar</button>
            </div>
        `;
        panelProyectos.appendChild(card);
    });
}

formProyecto.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = inputId.value;

    const technologies = inputTecnologias.value
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t !== "");

    const images = inputImagenes.value
        .split(",")
        .map((u) => u.trim())
        .filter((u) => u !== "");

    const datos = {
        title: inputTitulo.value.trim(),
        description: inputDescripcion.value.trim(),
        technologies,
        images
    };

    if (inputRepositorio.value.trim()) {
        datos.repository = inputRepositorio.value.trim();
    }

    const userId = obtenerUserId();
    if (!id && userId) {
        datos.userId = userId;
    }

    const url = id ? `${API_BASE}/projects/${id}` : `${API_BASE}/projects`;
    const method = id ? "PUT" : "POST";

    try {
        const res = await fetch(url, {
            method,
            headers: obtenerHeaders(true),
            body: JSON.stringify(datos)
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Error al guardar proyecto");

        limpiarFormulario();
        seccionForm.classList.add("oculto");
        await cargarProyectos();
    } catch (error) {
        mensajeHome.textContent = error.message;
    }
});

panelProyectos.addEventListener("click", async (e) => {
    const id = e.target.dataset.id;
    if (!id) return;

    if (e.target.classList.contains("btn-eliminar")) {
        try {
            const res = await fetch(`${API_BASE}/projects/${id}`, {
                method: "DELETE",
                headers: obtenerHeaders()
            });

            if (!res.ok) throw new Error("Error al eliminar proyecto");
            await cargarProyectos();
        } catch (error) {
            mensajeHome.textContent = error.message;
        }
    }

    if (e.target.classList.contains("btn-actualizar")) {
        const proyecto = proyectos.find((item) => String(item._id || item.id) === String(id));
        if (!proyecto) return;

        inputId.value = id;
        inputTitulo.value = proyecto.title || "";
        inputDescripcion.value = proyecto.description || "";
        inputTecnologias.value = Array.isArray(proyecto.technologies) ? proyecto.technologies.join(", ") : "";
        inputRepositorio.value = proyecto.repository || "";
        inputImagenes.value = Array.isArray(proyecto.images) ? proyecto.images.join(", ") : "";

        tituloForm.textContent = "Actualizar Proyecto";
        seccionForm.classList.remove("oculto");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }
});

cargarProyectos();