
import { player, settlement } from "./character.js";
import { items, addItem } from "./inventory.js";
import {
    equipItem,
    unequipItem,
    renderEquipment
} from "./equipment.js";
import { locations, visitLocation } from "./map.js";
import {
    updateSettlement,
    helpSettlement,
    advanceDay
} from "./settlement.js";

const $ = id => document.getElementById(id);

let currentLocation = "village";
let isTravelling = false;
let gameStarted = false;
let isEnteringGame = false;

let saveTimer = null;
let saveQueue = Promise.resolve();
let travelTimer = null;

const TRAVEL_DURATION = 3000;

let journal = [
    "Вы прибыли в Серую Пристань."
];

function logEvent(message) {
    const entry = `День ${player.day || 1}: ${message}`;

    journal.unshift(entry);
    journal = journal.slice(0, 50);

    renderJournal();
}

function renderJournal() {
    $("event-log").innerHTML = "";

    for (const line of journal) {
        const p = document.createElement("p");
        p.textContent = line;
        $("event-log").appendChild(p);
    }
}

function updatePlayer() {
    $("player-name").textContent = player.name || "Путник";
    $("health").textContent = `${player.health} / ${player.maxHealth}`;
    $("gold").textContent = player.gold;
    $("strength").textContent = player.strength;
    $("agility").textContent = player.agility;
    $("day").textContent = `День ${player.day || 1}`;

    updateSettlement(settlement);
}

function updateLocation() {
    const location = visitLocation(currentLocation);

    if (!location) return;

    $("location-name").textContent = location.name;
    $("location-description").textContent = location.description;

    document.querySelectorAll(".location").forEach(button => {
        button.classList.toggle(
            "current",
            button.dataset.place === currentLocation
        );
    });
}

function openWindow(id) {
    $(id).classList.remove("hidden");
}

function closeWindow(id) {
    $(id).classList.add("hidden");
}

function renderInventory() {
    const content = $("inventory-content");

    if (!player.inventory.length) {
        content.innerHTML = "<p class='muted'>Сумка пуста.</p>";
        return;
    }

    content.innerHTML = player.inventory.map(itemId => {
        const item = items[itemId];

        if (!item) return "";

        return `
            <div class="item-row">
                <div>
                    ${item.name}
                    <small>${item.description}</small>
                </div>
                <span>Вес: ${item.weight}</span>
            </div>
        `;
    }).join("");
}

function refreshWindows() {
    renderEquipment(player);
    renderInventory();
}

function getSaveData() {
    return {
        version: 1,
        player: JSON.parse(JSON.stringify(player)),
        settlement: JSON.parse(JSON.stringify(settlement)),
        currentLocation,
        journal
    };
}

async function performSave() {
    if (!gameStarted) return;

    saveQueue = saveQueue.then(async () => {
        const { saveGame } = await import("./cloud-save.js");
        await saveGame(getSaveData());
    }).catch(error => {
        console.error("[SAVE] Не удалось сохранить игру:", error);
        logSaveStatus("Не удалось сохранить. Проверь соединение.");
    });

    return saveQueue;
}

function logSaveStatus(message) {
    const status = $("travel-status");

    status.textContent = message;
    status.classList.remove("hidden");

    window.clearTimeout(logSaveStatus.timer);

    logSaveStatus.timer = window.setTimeout(() => {
        status.classList.add("hidden");
    }, 3500);
}

function saveCurrentGame() {
    window.clearTimeout(saveTimer);

    saveTimer = window.setTimeout(() => {
        performSave();
    }, 500);
}

async function loadSave() {
    const { loadGameSave } = await import("./cloud-save.js");
    const data = await loadGameSave();

    if (!data || data.version !== 1) {
        return false;
    }

    if (data.player && typeof data.player === "object") {
        Object.assign(player, data.player);

        player.equipment =
            data.player.equipment || player.equipment;

        player.inventory = Array.isArray(data.player.inventory)
            ? data.player.inventory.filter(id => items[id])
            : [];

        for (const slot of Object.keys(player.equipment)) {
            if (
                player.equipment[slot] &&
                !items[player.equipment[slot]]
            ) {
                player.equipment[slot] = null;
            }
        }
    }

    if (data.settlement && typeof data.settlement === "object") {
        Object.assign(settlement, data.settlement);
    }

    currentLocation = locations[data.currentLocation]
        ? data.currentLocation
        : "village";

    journal = Array.isArray(data.journal)
        ? data.journal.slice(0, 50)
        : ["Вы вернулись в Серую Пристань."];

    return true;
}

function startGame() {
    gameStarted = true;

    $("main-menu").classList.add("hidden");
    $("game-screen").classList.remove("hidden");

    updatePlayer();
    updateLocation();
    refreshWindows();
    renderJournal();

    if (!window.autoSaveInterval) {
        window.autoSaveInterval = window.setInterval(() => {
            performSave();
        }, 30000);
    }

    saveCurrentGame();
}

async function enterGame() {
    if (isEnteringGame) return;

    isEnteringGame = true;

    try {
        logSaveStatus("Загружаем хроники...");

        const loaded = await loadSave();

        if (loaded) {
            logEvent("Хроники восстановлены. Путешествие продолжается.");
        } else {
            player.day = player.day || 1;
            logEvent("Новое путешествие начинается у Серой Пристани.");
        }

        startGame();
    } catch (error) {
        console.error("[SAVE] Ошибка загрузки:", error);

        alert(
            "Не удалось загрузить облачное сохранение: " +
            (error.message || error)
        );
    } finally {
        isEnteringGame = false;
    }
}

window.addEventListener("game:authenticated", enterGame);

window.addEventListener("game:logout", () => {
    gameStarted = false;

    window.clearInterval(window.autoSaveInterval);
    window.autoSaveInterval = null;

    window.clearTimeout(saveTimer);
    window.clearTimeout(travelTimer);

    isTravelling = false;
});

/* Открытие окон */

$("equipment-button").addEventListener("click", () => {
    refreshWindows();
    openWindow("equipment-screen");
});

$("inventory-button").addEventListener("click", () => {
    renderInventory();
    openWindow("inventory-screen");
});

$("menu-button").addEventListener("click", () => {
    openWindow("menu-screen");
});

document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => {
        closeWindow(button.dataset.close);
    });
});

document.querySelectorAll(".overlay").forEach(overlay => {
    overlay.addEventListener("click", event => {
        if (event.target === overlay) {
            overlay.classList.add("hidden");
        }
    });
});

/* Экипировка */

$("equipped-items").addEventListener("click", event => {
    const button = event.target.closest("[data-unequip]");

    if (!button) return;

    if (unequipItem(player, button.dataset.unequip)) {
        refreshWindows();
        saveCurrentGame();
    }
});

$("equipment-bag").addEventListener("click", event => {
    const button = event.target.closest("[data-equip]");

    if (!button) return;

    if (equipItem(player, button.dataset.equip)) {
        refreshWindows();
        saveCurrentGame();
    }
});

/* Перемещение */

document.querySelectorAll(".location").forEach(button => {
    button.addEventListener("click", () => {
        if (isTravelling) return;

        const destination = button.dataset.place;

        if (destination === currentLocation) return;

        isTravelling = true;

        $("travel-status").classList.remove("hidden");

        let remaining = Math.ceil(TRAVEL_DURATION / 1000);

        $("travel-status").textContent = `Путь: ${remaining} сек.`;

        const interval = window.setInterval(() => {
            remaining -= 1;

            $("travel-status").textContent =
                remaining > 0
                    ? `Путь: ${remaining} сек.`
                    : "Прибываем...";
        }, 1000);

        travelTimer = window.setTimeout(() => {
            window.clearInterval(interval);

            currentLocation = destination;
            isTravelling = false;

            $("travel-status").classList.add("hidden");

            updateLocation();

            logEvent(
                `Вы прибыли: ${locations[currentLocation].name}.`
            );

            saveCurrentGame();
        }, TRAVEL_DURATION);
    });
});

/* Исследование */

$("location-action").addEventListener("click", () => {
    if (isTravelling) return;

    const messages = {
        village:
            "Вы осматриваете Серую Пристань. За покосившимся частоколом кипит бедная, тревожная жизнь.",

        ruins:
            "Вы обыскиваете развалины. Камни холодны, а следы на пыли кажутся свежими.",

        forest:
            "Вы углубляетесь между чёрных деревьев. Где-то впереди хрустит ветка, но никого не видно.",

        road:
            "Вы осматриваете королевский тракт. На обочине валяются обломки телеги."
    };

    logEvent(messages[currentLocation] || "Вы осматриваете окрестности.");

    if (
        currentLocation === "ruins" &&
        Math.random() < 0.25
    ) {
        addItem(player, "rustySword");

        logEvent("Среди камней найден ржавый меч.");

        refreshWindows();
    }

    saveCurrentGame();
});

/* Поселение */

$("help-settlement").addEventListener("click", () => {
    if (isTravelling) return;

    logEvent(helpSettlement(settlement));

    updateSettlement(settlement);

    saveCurrentGame();
});

/* Смена дня */

$("next-day").addEventListener("click", () => {
    if (isTravelling) return;

    const day = advanceDay(player, settlement);

    updatePlayer();

    logEvent(`Наступил новый день. День ${day}.`);

    saveCurrentGame();
});

/* Сохранение */

$("save-now").addEventListener("click", async () => {
    await performSave();

    logSaveStatus("Хроники сохранены.");

    closeWindow("menu-screen");
});

$("return-title").addEventListener("click", async () => {
    await performSave();

    $("game-screen").classList.add("hidden");
    $("main-menu").classList.remove("hidden");

    closeWindow("menu-screen");
});

/* Начальное состояние */

player.day = player.day || 1;

updatePlayer();
updateLocation();
renderJournal();
