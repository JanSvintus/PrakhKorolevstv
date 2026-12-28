
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://ytxgljyvynkvlfsnmfka.supabase.co";
const SUPABASE_KEY = "sb_publishable_viIM7S1C2QuSTitLSltavg_ps1HFdLP";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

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
const authOpen = document.getElementById("auth-open");
const authClose = document.getElementById("auth-close");
const authUser = document.getElementById("auth-user");
const authLogout = document.getElementById("auth-logout");

let isRegisterMode = true;

// Создаём кнопку повторной отправки письма
const resendButton = document.createElement("button");
resendButton.type = "button";
resendButton.textContent = "Отправить письмо подтверждения повторно";
resendButton.style.display = "none";
resendButton.style.marginTop = "12px";
resendButton.style.width = "100%";

authForm.appendChild(resendButton);

function showMessage(message, isError = false) {
    authMessage.textContent = message;
    authMessage.style.color = isError ? "#e18b7d" : "#c5a66b";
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

    resendButton.style.display = registerMode ? "none" : "block";

    showMessage("");
}

function openAuth() {
    authScreen.classList.remove("hidden");
    showMessage("");
}

function closeAuth() {
    authScreen.classList.add("hidden");
}

authOpen.addEventListener("click", openAuth);
authClose.addEventListener("click", closeAuth);

authScreen.addEventListener("click", event => {
    if (event.target === authScreen) closeAuth();
});

authSwitch.addEventListener("click", () => {
    setMode(!isRegisterMode);
});

async function resendConfirmation() {
    const email = authEmail.value.trim();

    if (!email) {
        showMessage("Сначала введи адрес электронной почты.", true);
        return;
    }

    resendButton.disabled = true;
    showMessage("Отправляем новое письмо...");

    try {
        const { error } = await supabase.auth.resend({
            type: "signup",
            email,
            options: {
                emailRedirectTo:
                    window.location.origin + window.location.pathname
            }
        });

        if (error) throw error;

        showMessage("Новое письмо отправлено. Проверь входящие и папку «Спам».");
    } catch (error) {
        showMessage(error.message || "Не удалось отправить письмо.", true);
    } finally {
        resendButton.disabled = false;
    }
}

resendButton.addEventListener("click", resendConfirmation);

authForm.addEventListener("submit", async event => {
    event.preventDefault();

    const email = authEmail.value.trim();
    const password = authPassword.value;
    const name = authName.value.trim();

    authSubmit.disabled = true;
    showMessage("Обращаемся к хроникам...");

    try {
        if (isRegisterMode) {
            if (name.length < 3) {
                throw new Error("Имя должно содержать минимум 3 символа.");
            }

            if (password.length < 8) {
                throw new Error("Пароль должен содержать минимум 8 символов.");
            }

            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        display_name: name
                    },
                    emailRedirectTo:
                        window.location.origin + window.location.pathname
                }
            });

            if (error) throw error;

            if (data.session) {
                showMessage("Аккаунт создан. Добро пожаловать!");
                closeAuth();
            } else {
                showMessage("Письмо с подтверждением отправлено на " + email);
                setMode(false);
            }
        } else {
            const { error } = await supabase.auth.signInWithPassword({
                email,
                password
            });

            if (error) {
                if (
                    error.message.toLowerCase().includes("email not confirmed")
                ) {
                    resendButton.style.display = "block";
                    showMessage(
                        "Почта ещё не подтверждена. Можешь запросить новое письмо.",
                        true
                    );
                    return;
                }

                throw error;
            }

            showMessage("Вход выполнен!");
            closeAuth();
        }
    } catch (error) {
        showMessage(error.message || "Не удалось выполнить действие.", true);
    } finally {
        authSubmit.disabled = false;
    }
});

authLogout.addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
        showMessage(error.message, true);
        return;
    }

    showMessage("Вы вышли из аккаунта.");
});

function updateAccount(session) {
    if (session?.user) {
        const name =
            session.user.user_metadata?.display_name ||
            session.user.email;

        authUser.textContent = "Путник: " + name;
        authUser.classList.remove("hidden");
        authLogout.classList.remove("hidden");
        authOpen.textContent = "Мой аккаунт";
    } else {
        authUser.textContent = "";
        authUser.classList.add("hidden");
        authLogout.classList.add("hidden");
        authOpen.textContent = "Аккаунт";
    }
}

supabase.auth.onAuthStateChange((_event, session) => {
    updateAccount(session);
});

async function checkSession() {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
        console.error("Ошибка проверки аккаунта:", error);
        return;
    }

    updateAccount(data.session);
}

setMode(true);
checkSession();
