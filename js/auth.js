```javascript
const authScreen = document.getElementById("auth-screen");
const authForm = document.getElementById("auth-form");
const authTitle = document.getElementById("auth-title");
const authMessage = document.getElementById("auth-message");
const authName = document.getElementById("auth-name");
const authEmail = document.getElementById("auth-email");
const authPassword = document.getElementById("auth-password");
const authNameField = document.getElementById("auth-name-field");
const authSubmit = document.getElementById("auth-submit");
const authSwitch = document.getElementById("auth-switch");
const authOpen = document.getElementById("game-enter");
const authClose = document.getElementById("auth-close");
const authUser = document.getElementById("auth-user");
const authLogout = document.getElementById("auth-logout");

let isRegisterMode = true;
let supabasePromise = null;

function withTimeout(promise, milliseconds, message) {
    let timeoutId;
    const timeout = new Promise((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error(message)), milliseconds);
    });
    return Promise.race([promise, timeout])
        .finally(() => clearTimeout(timeoutId));
}

function getSupabase() {
    if (!supabasePromise) {
        console.log("[AUTH] Загрузка cloud-save.js");

        supabasePromise = import("./cloud-save.js")
            .then(module => {
                if (!module.supabase) {
                    throw new Error("Supabase не найден в cloud-save.js");
                }
                console.log("[AUTH] Supabase загружен");
                return module.supabase;
            })
            .catch(error => {
                console.error("[AUTH] Ошибка импорта:", error);
                supabasePromise = null;
                throw error;
            });
    }

    return supabasePromise;
}

function showMessage(message, isError = false) {
    authMessage.textContent = message;
    authMessage.style.color = isError ? "#e18b7d" : "#c5a66b";
}

function announceAuthenticated(session) {
    if (!session?.user) return;

    window.dispatchEvent(new CustomEvent("game:authenticated", {
        detail: { user: session.user }
    }));
}

function setMode(registerMode) {
    isRegisterMode = registerMode;
    authTitle.textContent = registerMode
        ? "Создание аккаунта"
        : "Возвращение путника";
    authSubmit.textContent = registerMode
        ? "Зарегистрироваться"
        : "Войти";
    authNameField.classList.toggle("hidden", !registerMode);
    authSwitch.textContent = registerMode
        ? "Уже есть аккаунт? Войти"
        : "Нет аккаунта? Зарегистрироваться";
    authPassword.autocomplete = registerMode
        ? "new-password"
        : "current-password";
    showMessage("");
}

function openAuth() {
    authScreen.classList.remove("hidden");
    showMessage("");
}

function closeAuth() {
    authScreen.classList.add("hidden");
}

authOpen.addEventListener("click", async () => {
    openAuth();

    try {
        const supabase = await withTimeout(
            getSupabase(),
            15000,
            "Не удалось загрузить службу аккаунтов."
        );

        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (data.session?.user) {
            closeAuth();
            announceAuthenticated(data.session);
        }
    } catch (error) {
        showMessage("Ошибка службы аккаунтов: " + error.message, true);
    }
});

authClose.addEventListener("click", closeAuth);

authScreen.addEventListener("click", event => {
    if (event.target === authScreen) closeAuth();
});

authSwitch.addEventListener("click", () => {
    setMode(!isRegisterMode);
});

const resendButton = document.createElement("button");
resendButton.type = "button";
resendButton.textContent = "Отправить письмо подтверждения повторно";
resendButton.style.display = "none";
resendButton.style.width = "100%";
resendButton.style.marginTop = "12px";
authForm.appendChild(resendButton);

resendButton.addEventListener("click", async () => {
    const email = authEmail.value.trim();

    if (!email) {
        showMessage("Сначала введи адрес электронной почты.", true);
        return;
    }

    resendButton.disabled = true;
    showMessage("Отправляем новое письмо...");

    try {
        const supabase = await getSupabase();
        const { error } = await supabase.auth.resend({
            type: "signup",
            email,
            options: {
                emailRedirectTo:
                    window.location.origin + window.location.pathname
            }
        });

        if (error) throw error;

        showMessage("Новое письмо отправлено. Проверь почту и папку «Спам».");
    } catch (error) {
        showMessage(error.message || "Не удалось отправить письмо.", true);
    } finally {
        resendButton.disabled = false;
    }
});

authForm.addEventListener("submit", async event => {
    event.preventDefault();

    const email = authEmail.value.trim();
    const password = authPassword.value;
    const name = authName.value.trim();

    authSubmit.disabled = true;
    showMessage("Обращаемся к хроникам...");

    try {
        const supabase = await withTimeout(
            getSupabase(),
            15000,
            "Не удалось загрузить службу аккаунтов."
        );

        if (isRegisterMode) {
            if (name.length < 3) {
                throw new Error("Имя должно содержать минимум 3 символа.");
            }

            if (password.length < 8) {
                throw new Error("Пароль должен содержать минимум 8 символов.");
            }

            const { data, error } = await withTimeout(
                supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: { display_name: name },
                        emailRedirectTo:
                            window.location.origin + window.location.pathname
                    }
                }),
                20000,
                "Регистрация не получила ответ от сервера."
            );

            if (error) throw error;

            if (data.session) {
                closeAuth();
            } else {
                setMode(false);
                showMessage("Письмо с подтверждением отправлено на " + email);
                resendButton.style.display = "block";
            }
        } else {
            const { data, error } = await withTimeout(
                supabase.auth.signInWithPassword({ email, password }),
                20000,
                "Вход не получил ответ от сервера."
            );

            if (error) {
                if (error.message.toLowerCase().includes("email not confirmed")) {
                    resendButton.style.display = "block";
                    showMessage("Почта ещё не подтверждена.", true);
                    return;
                }
                throw error;
            }

            closeAuth();
            announceAuthenticated(data.session);
        }
    } catch (error) {
        showMessage(error.message || "Не удалось выполнить действие.", true);
    } finally {
        authSubmit.disabled = false;
    }
});

authLogout.addEventListener("click", async () => {
    try {
        const supabase = await getSupabase();
        const { error } = await supabase.auth.signOut();

        if (error) throw error;

        document.getElementById("game-screen").classList.add("hidden");
        document.getElementById("main-menu").classList.remove("hidden");
        showMessage("Вы вышли из аккаунта.");
    } catch (error) {
        showMessage(error.message, true);
    }
});

function updateAccount(session) {
    if (session?.user) {
        const name =
            session.user.user_metadata?.display_name || session.user.email;

        authUser.textContent = "Путник: " + name;
        authUser.classList.remove("hidden");
        authLogout.classList.remove("hidden");
    } else {
        authUser.textContent = "";
        authUser.classList.add("hidden");
        authLogout.classList.add("hidden");
    }
}

async function initializeAuth() {
    try {
        const supabase = await getSupabase();

        supabase.auth.onAuthStateChange((event, session) => {
            updateAccount(session);

            if (event === "SIGNED_IN" && session?.user) {
                announceAuthenticated(session);
            }
        });

        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        updateAccount(data.session);
    } catch (error) {
        console.error("Не удалось инициализировать авторизацию:", error);
    }
}

setMode(true);
initializeAuth();
```
