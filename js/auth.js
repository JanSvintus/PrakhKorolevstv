
import { supabase } from "./cloud-save.js";

const $ = (id) => document.getElementById(id);

const enterButton = $("game-enter");
const authScreen = $("auth-screen");
const authForm = $("auth-form");
const authTitle = $("auth-title");
const authNameField = $("auth-name-field");
const authName = $("auth-name");
const authEmail = $("auth-email");
const authPassword = $("auth-password");
const authSubmit = $("auth-submit");
const authSwitch = $("auth-switch");
const authClose = $("auth-close");
const authResend = $("auth-resend");
const authMessage = $("auth-message");
const authUser = $("auth-user");
const authLogout = $("auth-logout");

let isRegistering = false;
let lastEmail = "";

function message(text, isError = false) {
    authMessage.textContent = text;
    authMessage.style.color = isError ? "#ff6675" : "#d58b91";
}

function openAuth() {
    authScreen.classList.remove("hidden");
    message("");
}

function closeAuth() {
    authScreen.classList.add("hidden");
}

function setMode(registering) {
    isRegistering = registering;

    authTitle.textContent = registering ? "Создать аккаунт" : "Войти в аккаунт";
    authSubmit.textContent = registering ? "Зарегистрироваться" : "Войти";
    authSwitch.textContent = registering ? "У меня уже есть аккаунт" : "Создать аккаунт";

    authNameField.classList.toggle("hidden", !registering);
    authName.required = registering;
    authResend.classList.add("hidden");

    message("");
}

function enterGame() {
    closeAuth();
    window.dispatchEvent(new CustomEvent("game:authenticated"));
}

enterButton.addEventListener("click", async () => {
    enterButton.disabled = true;

    try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        if (data.session) {
            enterGame();
        } else {
            openAuth();
        }
    } catch (error) {
        console.error(error);
        openAuth();
        message("Не удалось проверить аккаунт: " + error.message, true);
    } finally {
        enterButton.disabled = false;
    }
});

authClose.addEventListener("click", closeAuth);

authScreen.addEventListener("click", (event) => {
    if (event.target === authScreen) closeAuth();
});

authSwitch.addEventListener("click", () => setMode(!isRegistering));

authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = authEmail.value.trim();
    const password = authPassword.value;
    const name = authName.value.trim();

    lastEmail = email;

    if (password.length < 6) {
        message("Пароль должен содержать минимум 6 символов.", true);
        return;
    }

    if (isRegistering && !name) {
        message("Введи имя персонажа.", true);
        return;
    }

    authSubmit.disabled = true;
    authSubmit.textContent = "Подожди...";

    try {
        if (isRegistering) {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: { display_name: name },
                    emailRedirectTo: window.location.href
                }
            });

            if (error) throw error;

            if (data.session) {
                enterGame();
            } else {
                message("Письмо подтверждения отправлено на " + email);
            }
        } else {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            if (data.session) enterGame();
        }
    } catch (error) {
        console.error("Ошибка авторизации:", error);

        if (error.message?.toLowerCase().includes("email not confirmed")) {
            message("Сначала подтверди почту. Можно отправить письмо повторно.", true);
            authResend.classList.remove("hidden");
        } else {
            message(error.message || "Произошла ошибка.", true);
        }
    } finally {
        authSubmit.disabled = false;
        authSubmit.textContent = isRegistering ? "Зарегистрироваться" : "Войти";
    }
});

authResend.addEventListener("click", async () => {
    const email = authEmail.value.trim() || lastEmail;

    if (!email) {
        message("Сначала введи электронную почту.", true);
        return;
    }

    authResend.disabled = true;

    try {
        const { error } = await supabase.auth.resend({
            type: "signup",
            email,
            options: { emailRedirectTo: window.location.href }
        });

        if (error) throw error;
        message("Письмо отправлено повторно.");
    } catch (error) {
        message(error.message, true);
    } finally {
        authResend.disabled = false;
    }
});

authLogout.addEventListener("click", async () => {
    authLogout.disabled = true;

    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;

        closeAuth();
        window.dispatchEvent(new CustomEvent("game:logout"));
    } catch (error) {
        message("Не удалось выйти: " + error.message, true);
    } finally {
        authLogout.disabled = false;
    }
});

supabase.auth.onAuthStateChange((_event, session) => {
    authUser.textContent = session?.user?.email
        ? "Аккаунт: " + session.user.email
        : "Аккаунт не подключён";
});

setMode(false);
console.log("Авторизация загружена.");
