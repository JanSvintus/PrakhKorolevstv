
import { player, settlement } from "./character.js";

import { items } from "./inventory.js";

import {
    equipItem,
    unequipItem,
    renderEquipment
} from "./equipment.js";

import {
    locations,
    visitLocation
} from "./map.js";

import {
    updateSettlement,
    helpSettlement,
    advanceDay
} from "./settlement.js";

let currentLocation = "village";
let isTravelling = false;

const TRAVEL_DURATION = 3000;

let mapRoot = null;
let playerMarker = null;
let travelTimer = null;

function logEvent(message) {
    const log = document.getElementById("event-log");
    const entry = document.createElement("p");

    entry.textContent = "День " + (player.day || 1) + ": " + message;

    log.prepend(entry);
}

function updatePlayer() {
    document.getElementById("health").textContent =
        player.health + " / " + player.maxHealth;

    document.getElementById("gold").textContent = player.gold;
    document.getElementById("strength").textContent = player.strength;
    document.getElementById("agility").textContent = player.agility;

    document.getElementById("day").textContent =
        "День " + (player.day || 1);

    updateSettlement(settlement);
}

function openWindow(id) {
    document.getElementById(id).classList.remove("hidden");
}

function closeWindow(id) {
    document.getElementById(id).classList.add("hidden");
}

function refreshEquipment() {
    renderEquipment(player);
}

function renderInventory() {
    const content = document.getElementById("inventory-content");

    if (player.inventory.length === 0) {
        content.innerHTML = "<p>Сумка пуста.</p>";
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

// Поиск контейнера карты.
function findMapRoot() {
    const buttons = [...document.querySelectorAll(".location")];

    if (buttons.length === 0) return null;

    let element = buttons[0].parentElement;

    while (element) {
        if (buttons.every(button => element.contains(button))) {
            return element;
        }

        element = element.parentElement;
    }

    return null;
}

// Координаты центра локации.
function getLocationPosition(button) {
    if (!button || !mapRoot) return null;

    const buttonRect = button.getBoundingClientRect();
    const rootRect = mapRoot.getBoundingClientRect();

    return {
        x: buttonRect.left - rootRect.left +
            buttonRect.width / 2 + mapRoot.scrollLeft,

        y: buttonRect.top - rootRect.top +
            buttonRect.height / 2 + mapRoot.scrollTop
    };
}

// Создание фишки игрока и таймера.
function createPlayerMarker() {
    mapRoot = findMapRoot();

    if (!mapRoot) {
        console.error("Не удалось найти контейнер карты.");
        return;
    }

    mapRoot.style.position = "relative";

    playerMarker = document.createElement("div");
    playerMarker.id = "player-marker";

    playerMarker.style.cssText = `
        position: absolute;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #e6bd62;
        border: 3px solid #fff0b0;
        box-shadow: 0 0 12px #e6bd62;
        transform: translate(-50%, -50%);
        z-index: 100;
        pointer-events: none;
    `;

    travelTimer = document.createElement("div");
    travelTimer.id = "travel-timer";

    travelTimer.style.cssText = `
        position: absolute;
        transform: translate(-50%, -180%);
        color: #ffe6a0;
        background: rgba(20, 15, 10, 0.95);
        border: 1px solid #b89551;
        border-radius: 5px;
        padding: 4px 8px;
        font-size: 13px;
        font-weight: bold;
        white-space: nowrap;
        z-index: 101;
        pointer-events: none;
        display: none;
    `;

    mapRoot.appendChild(playerMarker);
    mapRoot.appendChild(travelTimer);

    const startButton = document.querySelector(
        `.location[data-place="${currentLocation}"]`
    );

    moveMarkerTo(getLocationPosition(startButton));
}

function moveMarkerTo(position) {
    if (!position || !playerMarker || !travelTimer) return;

    playerMarker.style.left = position.x + "px";
    playerMarker.style.top = position.y + "px";

    travelTimer.style.left = position.x + "px";
    travelTimer.style.top = position.y + "px";
}

// Путешествие между локациями.
function travelTo(button) {
    if (isTravelling) return;

    const targetLocation = button.dataset.place;

    if (targetLocation === currentLocation) return;

    const startButton = document.querySelector(
        `.location[data-place="${currentLocation}"]`
    );

    if (!startButton || !playerMarker) return;

    const start = getLocationPosition(startButton);
    const target = getLocationPosition(button);

    if (!start || !target) return;

    isTravelling = true;

    document.querySelectorAll(".location").forEach(locationButton => {
        locationButton.style.cursor = "wait";
    });

    travelTimer.style.display = "block";

    logEvent("Вы отправились в путь: " + locations[targetLocation].name + ".");

    const startTime = performance.now();

    function animate(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / TRAVEL_DURATION, 1);

        const smoothProgress =
            progress * progress * (3 - 2 * progress);

        const x = start.x + (target.x - start.x) * smoothProgress;
        const y = start.y + (target.y - start.y) * smoothProgress;

        moveMarkerTo({ x, y });

        const secondsLeft = Math.max(
            0,
            (TRAVEL_DURATION - elapsed) / 1000
        );

        travelTimer.textContent =
            "Путешествие: " + secondsLeft.toFixed(1) + " сек.";

        if (progress < 1) {
            requestAnimationFrame(animate);
        } else {
            finishTravel(targetLocation);
        }
    }

    requestAnimationFrame(animate);
}

// Прибытие.
function finishTravel(locationId) {
    const place = visitLocation(locationId);

    if (!place) {
        isTravelling = false;
        travelTimer.style.display = "none";
        return;
    }

    currentLocation = locationId;

    document.getElementById("location-name").textContent =
        place.name;

    document.getElementById("location-description").textContent =
        place.description;

    travelTimer.style.display = "none";

    document.querySelectorAll(".location").forEach(button => {
        button.style.cursor = "";
    });

    isTravelling = false;

    logEvent("Вы прибыли в место: " + place.name + ".");
}

// Начало игры.
function startGame() {
    document.getElementById("main-menu").classList.add("hidden");
    document.getElementById("game-screen").classList.remove("hidden");

    updatePlayer();
    refreshEquipment();

    if (!playerMarker) {
        createPlayerMarker();
    }

    logEvent("Вы начали странствие у Серой Пристани.");
}

document.getElementById("new-game").addEventListener("click", startGame);

// Об игре — переход в энциклопедию.
document.getElementById("show-info").addEventListener("click", () => {
    window.location.href = "wiki.html";
});

// Возвращение в главное меню.
document.getElementById("menu-button").addEventListener("click", () => {
    if (isTravelling) return;

    document.getElementById("game-screen").classList.add("hidden");
    document.getElementById("main-menu").classList.remove("hidden");
});

// Снаряжение.
document.getElementById("equipment-button").addEventListener("click", () => {
    if (isTravelling) return;

    refreshEquipment();
    openWindow("equipment-screen");
});

// Инвентарь.
document.getElementById("inventory-button").addEventListener("click", () => {
    if (isTravelling) return;

    renderInventory();
    openWindow("inventory-screen");
});

// Закрытие окон.
document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => {
        closeWindow(button.dataset.close);
    });
});

// Надевание и снятие предметов.
document.getElementById("equipment-screen").addEventListener("click", event => {
    const equipButton = event.target.closest("[data-equip]");
    const unequipButton = event.target.closest("[data-unequip]");

    if (equipButton) {
        const success = equipItem(player, equipButton.dataset.equip);

        if (success) {
            logEvent("Экипирован новый предмет.");
        }

        refreshEquipment();
    }

    if (unequipButton) {
        const success = unequipItem(player, unequipButton.dataset.unequip);

        if (success) {
            logEvent("Предмет снят и помещён в сумку.");
        }

        refreshEquipment();
    }
});

// Выбор локации.
document.querySelectorAll(".location").forEach(button => {
    button.addEventListener("click", () => {
        travelTo(button);
    });
});

// Исследование локации.
document.getElementById("location-action").addEventListener("click", () => {
    if (isTravelling) return;

    logEvent(
        "Вы осматриваете окрестности: " +
        locations[currentLocation].name + "."
    );
});

// Помощь поселению.
document.getElementById("help-settlement").addEventListener("click", () => {
    if (isTravelling) return;

    const message = helpSettlement(settlement);

    updateSettlement(settlement);
    logEvent(message);
});

// Завершение дня.
document.getElementById("next-day").addEventListener("click", () => {
    if (isTravelling) return;

    const day = advanceDay(player, settlement);

    updatePlayer();
    logEvent("Наступил новый день. День " + day + ".");
});

// Начальное состояние.
player.day = 1;
updatePlayer();
