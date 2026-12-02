const API_BASE = "https://portfolio-api-three-black.vercel.app/api/v1";

const tokenExistente = localStorage.getItem("authToken");
if (tokenExistente && tokenExistente !== "undefined" && tokenExistente !== "null") {
    try {
        const partes = tokenExistente.split(".");
        if (partes.length === 3) {
            const payload = JSON.parse(atob(partes[1]));
            if (!payload.exp || payload.exp * 1000 > Date.now()) {
                window.location.replace("home.html");
            } else {
                localStorage.removeItem("authToken");
                localStorage.removeItem("authUser");
            }
        }
    } catch {
        localStorage.removeItem("authToken");
        localStorage.removeItem("authUser");
    }
}


const formLogin = document.getElementById("form-login");
const formRegister = document.getElementById("form-register");
const mensaje = document.getElementById("mensaje");

if (formRegister) {
    formRegister.addEventListener("submit", async (e) => {
        e.preventDefault();
        mensaje.textContent = "Registrando...";

        const user = {
            name: document.getElementById("nombre").value.trim(),
            email: document.getElementById("correo").value.trim(),
            itsonId: document.getElementById("itsonId").value.trim(),
            password: document.getElementById("clave").value
        };

        try {
            const res = await fetch(`${API_BASE}/auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(user)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Error al registrar usuario");

            mensaje.textContent = "Registro exitoso. Redirigiendo...";
            setTimeout(() => {
                window.location.href = "index.html";
            }, 1000);
        } catch (error) {
            mensaje.textContent = error.message;
        }
    });
}

if (formLogin) {
    formLogin.addEventListener("submit", async (e) => {
        e.preventDefault();
        mensaje.textContent = "Iniciando sesión...";

        const credenciales = {
            email: document.getElementById("correo").value.trim(),
            password: document.getElementById("clave").value
        };

        try {
            const res = await fetch(`${API_BASE}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(credenciales)
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Error al iniciar sesión");

            localStorage.setItem("authToken", data.token);
            if (data.user) {
                localStorage.setItem("authUser", JSON.stringify(data.user));
            }

            window.location.href = "home.html";
        } catch (error) {
            mensaje.textContent = error.message;
        }
    });
}