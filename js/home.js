const API_BASE = "https://portfolio-api-three-black.vercel.app/api/v1";

// verificar token al entrar
const token = localStorage.getItem("authToken");
if (!token || token === "undefined" || token === "null") {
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

// cerrar sesion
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

// GET /projects
async function obtenerProyectos() {
    mensajeHome.textContent = "Cargando proyectos...";
    try {
        const res = await fetch(`${API_BASE}/projects`, {
            method: "GET",
            headers: {
                "auth-token": token
            }
        });

        if (res.status === 401 || res.status === 403) {
            localStorage.removeItem("authToken");
            localStorage.removeItem("authUser");
            window.location.replace("index.html");
            return;
        }

        if (!res.ok) throw new Error("Error al obtener proyectos");

        const proyectos = await res.json();
        mensajeHome.textContent = "";
        renderizarProyectos(proyectos);
    } catch (error) {
        mensajeHome.textContent = error.message;
    }
}

function renderizarProyectos(proyectos) {
    panelProyectos.innerHTML = "";

    if (!Array.isArray(proyectos) || proyectos.length === 0) {
        panelProyectos.innerHTML = `<p class="vacio">No hay proyectos registrados todavia.</p>`;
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

// GET /projects/:projectId
async function obtenerProyectoPorId(projectId) {
    const res = await fetch(`${API_BASE}/projects/${projectId}`, {
        method: "GET",
        headers: {
            "auth-token": token
        }
    });

    if (!res.ok) throw new Error("No se pudo cargar el proyecto");
    return res.json();
}

// POST /projects y PUT /projects/:projectId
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
    const metodo = id ? "PUT" : "POST";

    try {
        const res = await fetch(url, {
            method: metodo,
            headers: {
                "Content-Type": "application/json",
                "auth-token": token
            },
            body: JSON.stringify(datos)
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Error al guardar el proyecto");

        limpiarFormulario();
        seccionForm.classList.add("oculto");
        await obtenerProyectos();
    } catch (error) {
        mensajeHome.textContent = error.message;
    }
});

// DELETE /projects/:projectId y boton actualizar
panelProyectos.addEventListener("click", async (e) => {
    const id = e.target.dataset.id;
    if (!id) return;

    if (e.target.classList.contains("btn-eliminar")) {
        try {
            const res = await fetch(`${API_BASE}/projects/${id}`, {
                method: "DELETE",
                headers: {
                    "auth-token": token
                }
            });

            if (!res.ok) throw new Error("Error al eliminar el proyecto");
            await obtenerProyectos();
        } catch (error) {
            mensajeHome.textContent = error.message;
        }
    }

    if (e.target.classList.contains("btn-actualizar")) {
        try {
            mensajeHome.textContent = "Cargando datos...";
            const proyecto = await obtenerProyectoPorId(id);
            mensajeHome.textContent = "";

            inputId.value = proyecto._id || proyecto.id || id;
            inputTitulo.value = proyecto.title || "";
            inputDescripcion.value = proyecto.description || "";
            inputTecnologias.value = Array.isArray(proyecto.technologies) ? proyecto.technologies.join(", ") : "";
            inputRepositorio.value = proyecto.repository || "";
            inputImagenes.value = Array.isArray(proyecto.images) ? proyecto.images.join(", ") : "";

            tituloForm.textContent = "Actualizar Proyecto";
            seccionForm.classList.remove("oculto");
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (error) {
            mensajeHome.textContent = error.message;
        }
    }
});

obtenerProyectos();