
import { player, settlement, resetCharacter } from "./character.js";
import { items } from "./inventory.js";
import { renderEquipment } from "./equipment.js";
import { locations, visitLocation, getConnectedLocations, canTravelTo } from "./map.js";
import { updateSettlement, helpSettlement, advanceDay } from "./settlement.js";
import { loadGameSave, saveGame } from "./cloud-save.js";

const $ = (id) => document.getElementById(id);

let currentLocation = "village";
let journal = [];
let gameStarted = false;
let travelTimer = null;
let travelInterval = null;
let saveTimer = null;
let saveQueue = Promise.resolve();

function logEvent(text) {
    const entry = `День ${player.day}: ${text}`;
    journal.unshift(entry);
    journal = journal.slice(0, 40);

    const log = $("event-log");
    log.innerHTML = "";

    for (const line of journal) {
        const div = document.createElement("div");
        div.className = "log-entry";
        div.textContent = line;
        log.appendChild(div);
    }

    scheduleSave();
}

function renderPlayer() {
    $("player-name").textContent = player.name;
    $("health").textContent = `${player.health} / ${player.maxHealth}`;
    $("gold").textContent = player.gold;
    $("strength").textContent = player.strength;
    $("agility").textContent = player.agility;
    $("day").textContent = player.day;

    const percent = player.maxHealth > 0
        ? Math.max(0, Math.min(100, player.health / player.maxHealth * 100))
        : 0;

    $("health-bar").style.width = percent + "%";
}

function renderLocation() {
    const location = visitLocation(currentLocation);

    const locationImages = {
        village: "./assets/village.jpg",
        citadel: "./assets/citadel.jpg",
        bay: "./assets/bay.jpg",
        rift: "./assets/rift.jpg"
    };

    $("location-name").textContent = location.name;
    $("location-description").textContent = location.description;
    $("location-action").textContent = location.action;

    const locationArt = $("location-art");

    if (locationArt) {
        locationArt.style.backgroundImage =
    `linear-gradient(0deg, #080506 0%, transparent 55%), url("${locationImages[currentLocation] || locationImages.village}")`;
    }
}

function renderInventory() {
    const container = $("inventory-content");
    container.innerHTML = "";

    if (player.inventory.length === 0) {
        container.textContent = "В сумке ничего нет.";
        return;
    }

    for (const itemId of player.inventory) {
        const item = items[itemId];
        if (!item) continue;

        const row = document.createElement("div");
        row.className = "modal-option";
        row.textContent = `${item.name} — ${item.description}`;
        container.appendChild(row);
    }
}

function renderAll() {
    renderPlayer();
    renderLocation();
    renderWorldMap();
    updateSettlement(settlement);
    renderEquipment(player);
    renderInventory();
}

function getSaveData() {
    return {
        version: 1,
        player: structuredClone(player),
        settlement: structuredClone(settlement),
        currentLocation,
        journal
    };
}


function applySave(data) {
    if (!data || typeof data !== "object") return;

    const removedItems = new Set([
        "rustySword",
        "woodenShield",
        "ironHelmet"
    ]);

    if (data.player) {
        Object.assign(player, data.player);

        if (!player.equipment) player.equipment = {};
        if (!Array.isArray(player.inventory)) player.inventory = [];

        // Удаляем старые предметы из сумки
        player.inventory = player.inventory.filter(
            itemId => items[itemId] && !removedItems.has(itemId)
        );

        // Удаляем старые предметы из экипировки
        for (const [slot, itemId] of Object.entries(player.equipment)) {
            if (!items[itemId] || removedItems.has(itemId)) {
                player.equipment[slot] = null;
            }
        }

        // Кофтан оставляем
        player.equipment.body = "paddedCoat";
    }

    if (data.settlement) {
        Object.assign(settlement, data.settlement);
    }

    if (data.currentLocation && locations[data.currentLocation]) {
        currentLocation = data.currentLocation;
    }

    if (Array.isArray(data.journal)) {
        journal = data.journal.slice(0, 40);
    }
}


function performSave() {
    if (!gameStarted) return Promise.resolve();

    const snapshot = getSaveData();

    saveQueue = saveQueue
        .catch(() => {})
        .then(() => saveGame(snapshot))
        .then((saved) => {
            if (saved) console.log("Игра сохранена.");
        })
        .catch((error) => {
            console.error("Ошибка сохранения:", error);
            logSaveStatus("Ошибка облачного сохранения.");
        });

    return saveQueue;
}

function logSaveStatus(text) {
    const status = $("travel-status");
    status.textContent = text;
    status.classList.remove("hidden");
    setTimeout(() => status.classList.add("hidden"), 3000);
}

function scheduleSave() {
    if (!gameStarted) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(performSave, 700);
}

async function startGame() {
    if (gameStarted) return;

    gameStarted = true;
    $("main-menu").classList.add("hidden");
    $("game-screen").classList.remove("hidden");

    try {
        const data = await loadGameSave();
        if (data) {
            applySave(data);
            logEvent("Летопись восстановлена.");
        } else {
            logEvent("Путешествие начинается.");
        }
    } catch (error) {
        console.error("Ошибка загрузки сохранения:", error);
        logEvent("Не удалось загрузить облачное сохранение.");
    }

    renderAll();
}

function stopTravel() {
    clearTimeout(travelTimer);
    clearInterval(travelInterval);
    travelTimer = null;
    travelInterval = null;
    $("travel-status").classList.add("hidden");
}

function renderWorldMap() {
    const connected = getConnectedLocations(currentLocation);
    document.querySelectorAll("[data-map-location]").forEach(button => {
        const destination = button.dataset.mapLocation;
        const isCurrent = destination === currentLocation;
        const isConnected = connected.includes(destination);
        button.classList.toggle("is-current", isCurrent);
        button.classList.toggle("is-reachable", isConnected);
        button.classList.toggle("is-locked", !isCurrent && !isConnected);
        button.disabled = isCurrent || !isConnected || Boolean(travelTimer);
        const state = button.querySelector(".map-node-state");
        if (state) state.textContent = isCurrent ? "Ты находишься здесь" : isConnected ? "Путь открыт" : "Нет прямого пути";
    });
    const hint = $("map-hint");
    if (hint) hint.textContent = `Сейчас ты находишься: ${visitLocation(currentLocation).name}. Выбери соседнюю локацию.`;
}

function travelTo(destination) {
    if (!gameStarted || travelTimer || !canTravelTo(currentLocation, destination)) return;
    closeModal("world-map-screen");
    let seconds = 3;
    $("travel-status").textContent = `Путь до «${visitLocation(destination).name}»: ${seconds} сек.`;
    $("travel-status").classList.remove("hidden");
    travelInterval = setInterval(() => {
        seconds--;
        $("travel-status").textContent = seconds > 0 ? `Путешествие... ${seconds}` : "Почти на месте...";
    }, 1000);
    travelTimer = setTimeout(() => {
        stopTravel();
        currentLocation = destination;
        renderLocation();
        renderWorldMap();
        logEvent(`Ты прибыл: ${visitLocation(destination).name}.`);
        performSave();
    }, 3000);
}

function openWorldMap() {
    if (!gameStarted || travelTimer) return;
    renderWorldMap();
    openModal("world-map-screen");
}

function explore() {
    if (!gameStarted) return;

    const roll = Math.random();

    if (roll < 0.45) {
        const coins = Math.floor(Math.random() * 4) + 1;
        player.gold += coins;
        logEvent(`Ты нашёл ${coins} золотых монет.`);
    } else if (roll < 0.75) {
        const damage = Math.floor(Math.random() * 3) + 1;
        player.health = Math.max(0, player.health - damage);
        logEvent(`Неудачная вылазка. Получено ${damage} урона.`);
    } else {
        player.strength += 1;
        logEvent("Тяжёлая работа закалила твои мышцы. Сила +1.");
    }

    renderPlayer();
    scheduleSave();
}

function rest() {
    if (!gameStarted) return;

    const restored = Math.min(5, player.maxHealth - player.health);
    player.health += restored;

    logEvent(restored > 0
        ? `Ты отдохнул и восстановил ${restored} здоровья.`
        : "Ты отдыхаешь, но сил больше не прибавилось.");

    renderPlayer();
    scheduleSave();
}

function openModal(id) {
    $(id).classList.remove("hidden");
}

function closeModal(id) {
    $(id).classList.add("hidden");
}

$("equipment-button").addEventListener("click", () => {
    renderEquipment(player);
    openModal("equipment-screen");
});

$("inventory-button").addEventListener("click", () => {
    renderInventory();
    openModal("inventory-screen");
});

$("menu-button").addEventListener("click", () => openModal("menu-screen"));

document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => closeModal(button.dataset.close));
});

document.querySelectorAll(".modal-backdrop").forEach(backdrop => {
    backdrop.addEventListener("click", event => {
        if (event.target === backdrop) backdrop.classList.add("hidden");
    });
});

$("location-action").addEventListener("click", explore);
$("travel-button").addEventListener("click", openWorldMap);
$("close-world-map").addEventListener("click", () => {
    closeModal("world-map-screen");
});

document.querySelectorAll("[data-map-location]").forEach(button => {
    button.addEventListener("click", () => travelTo(button.dataset.mapLocation));
});
$("rest-button").addEventListener("click", rest);

$("help-settlement").addEventListener("click", () => {
    helpSettlement(settlement);
    updateSettlement(settlement);
    logEvent("Ты помог поселению припасами и работой.");
    scheduleSave();
});

$("next-day").addEventListener("click", () => {
    const fed = advanceDay(player, settlement);
    renderAll();

    logEvent(fed
        ? "Наступил новый день. Поселение получило свою долю пищи."
        : "Наступил новый день. В поселении закончилась пища.");

    scheduleSave();
});

$("save-now").addEventListener("click", async () => {
    await performSave();
    logSaveStatus("Сохранение отправлено.");
});

$("return-title").addEventListener("click", () => {
    closeModal("menu-screen");
    $("game-screen").classList.add("hidden");
    $("main-menu").classList.remove("hidden");
});

document.addEventListener("game:changed", () => {
    renderAll();
    scheduleSave();
});

window.addEventListener("game:authenticated", startGame);

window.addEventListener("game:logout", () => {
    stopTravel();
    clearTimeout(saveTimer);
    gameStarted = false;
    $("game-screen").classList.add("hidden");
    $("main-menu").classList.remove("hidden");
    $("menu-screen").classList.add("hidden");
});

window.addEventListener("beforeunload", () => {
    if (gameStarted) performSave();
});

console.log("Игровой модуль загружен.");