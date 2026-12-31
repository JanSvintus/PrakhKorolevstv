
import { items, removeItem, addItem } from "./inventory.js";

const slotNames = {
    head: "Голова",
    cloak: "Плащ",
    weapon: "Оружие",
    body: "Тело",
    offhand: "Вторая рука",
    accessory: "Аксессуар"
};

export function equipItem(player, itemId) {
    const item = items[itemId];
    if (!item || !player.inventory.includes(itemId)) return false;

    const slot = item.type;
    const oldItem = player.equipment[slot];

    if (oldItem) addItem(player, oldItem);

    removeItem(player, itemId);
    player.equipment[slot] = itemId;
    return true;
}

export function unequipItem(player, slot) {
    const itemId = player.equipment[slot];
    if (!itemId) return false;

    addItem(player, itemId);
    player.equipment[slot] = null;
    return true;
}

export function getEquipmentStats(player) {
    const result = { damage: 0, armor: 0, weight: 0 };

    for (const itemId of Object.values(player.equipment)) {
        const item = items[itemId];
        if (!item) continue;

        result.damage += item.damage;
        result.armor += item.armor;
        result.weight += item.weight;
    }

    return result;
}

export function renderEquipment(player) {
    const equipped = document.getElementById("equipped-items");
    const list = document.getElementById("equipped-list");
    const bag = document.getElementById("equipment-bag");

    if (!equipped || !list || !bag) return;

    equipped.innerHTML = "";
    list.innerHTML = "";
    bag.innerHTML = "";

    for (const [slot, slotName] of Object.entries(slotNames)) {
        const itemId = player.equipment[slot];
        const item = items[itemId];

        const row = document.createElement("div");
        row.className = "stat-line";

        const name = item ? item.name : "Пусто";
        row.innerHTML = `<span>${slotName}: ${name}</span>`;

        if (item) {
            const button = document.createElement("button");
            button.className = "wide-button";
            button.textContent = "Снять";
            button.addEventListener("click", () => {
                unequipItem(player, slot);
                renderEquipment(player);
                document.dispatchEvent(new Event("game:changed"));
            });
            row.appendChild(button);
        }

        equipped.appendChild(row);
    }

    for (const itemId of player.inventory) {
        const item = items[itemId];
        if (!item) continue;

        const row = document.createElement("div");
        row.className = "modal-option";
        row.textContent = `${item.name} — ${item.description}`;

        const button = document.createElement("button");
        button.className = "wide-button";
        button.textContent = "Надеть";
        button.addEventListener("click", () => {
            equipItem(player, itemId);
            renderEquipment(player);
            document.dispatchEvent(new Event("game:changed"));
        });

        row.appendChild(button);
        bag.appendChild(row);
    }

    const stats = getEquipmentStats(player);
    document.getElementById("damage").textContent = stats.damage;
    document.getElementById("armor").textContent = stats.armor;
    document.getElementById("weight").textContent = stats.weight;
}
