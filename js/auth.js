
import { supabase } from "./cloud-save.js";

const $ = id => document.getElementById(id);

const authScreen = $("auth-screen");
const authForm = $("auth-form");
const authTitle = $("auth-title");
const authMessage = $("auth-message");
const authName = $("auth-name");
const authEmail = $("auth-email");
const authPassword = $("auth-password");
const authNameField = $("auth-name-field");
const authSubmit = $("auth-submit");
const authSwitch = $("auth-switch");
const authResend = $("auth-resend");

let isRegisterMode = false;
let isSubmitting = false;

function showMessage(message, isError = false) {
    authMessage.textContent = message;
    authMessage.style.color = isError ? "#d58b7d" : "#c5a66b";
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

    authPassword.autocomplete = registerMode
        ? "new-password"
        : "current-password";

    authSwitch.textContent = registerMode
        ? "Уже есть аккаунт? Войти"
        : "Нет аккаунта? Зарегистрироваться";

    authResend.classList.add("hidden");
    showMessage("");
}

function openAuth() {
    authScreen.classList.remove("hidden");
    authEmail.focus();
    setMode(false);
}

function closeAuth() {
    authScreen.classList.add("hidden");
}

$("game-enter").addEventListener("click", async () => {
    try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        if (data.session) {
            window.dispatchEvent(
                new CustomEvent("game:authenticated", {
                    detail: { session: data.session }
                })
            );
        } else {
            openAuth();
        }
    } catch (error) {
        openAuth();
        showMessage(
            "Не удалось проверить аккаунт: " + error.message,
            true
        );
    }
});

$("auth-close").addEventListener("click", closeAuth);

authScreen.addEventListener("click", event => {
    if (event.target === authScreen) {
        closeAuth();
    }
});

authSwitch.addEventListener("click", () => {
    setMode(!isRegisterMode);
});

authResend.addEventListener("click", async () => {
    const email = authEmail.value.trim();

    if (!email) {
        showMessage("Сначала введи адрес электронной почты.", true);
        return;
    }

    authResend.disabled = true;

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

        showMessage("Письмо отправлено повторно. Проверь почту и папку «Спам».");
    } catch (error) {
        showMessage(error.message, true);
    } finally {
        authResend.disabled = false;
    }
});

authForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (isSubmitting) return;

    isSubmitting = true;
    authSubmit.disabled = true;

    const email = authEmail.value.trim();
    const password = authPassword.value;
    const name = authName.value.trim();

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
                closeAuth();

                window.dispatchEvent(
                    new CustomEvent("game:authenticated", {
                        detail: { session: data.session }
                    })
                );
            } else {
                setMode(false);

                showMessage(
                    "Письмо подтверждения отправлено на " +
                    email +
                    ". Подтверди почту, затем войди."
                );
            }
        } else {
            const { data, error } =
                await supabase.auth.signInWithPassword({
                    email,
                    password
                });

            if (error) {
                if (
                    error.message.toLowerCase().includes("email not confirmed")
                ) {
                    authResend.classList.remove("hidden");

                    throw new Error(
                        "Почта ещё не подтверждена. Можно отправить письмо повторно."
                    );
                }

                throw error;
            }

            closeAuth();

            window.dispatchEvent(
                new CustomEvent("game:authenticated", {
                    detail: { session: data.session }
                })
            );
        }
    } catch (error) {
        showMessage(error.message || "Не удалось выполнить действие.", true);
    } finally {
        isSubmitting = false;
        authSubmit.disabled = false;
    }
});

$("auth-logout").addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
        showMessage(error.message, true);
        return;
    }

    $("game-screen").classList.add("hidden");
    $("main-menu").classList.remove("hidden");

    window.dispatchEvent(new Event("game:logout"));
});

supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_IN" && session) {
        $("auth-user").textContent =
            session.user.user_metadata?.display_name ||
            session.user.email ||
            "Путник";
    }
});

setMode(false);
