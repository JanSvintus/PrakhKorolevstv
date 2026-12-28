
import { items, removeItem } from "./inventory.js";

export function equipItem(player, itemId) {
    const item = items[itemId];

    if (!item || !player.inventory.includes(itemId)) {
        return false;
    }

    const oldItem = player.equipment[item.slot];

    if (oldItem) {
        player.inventory.push(oldItem);
    }

    removeItem(player, itemId);
    player.equipment[item.slot] = itemId;

    return true;
}

export function unequipItem(player, slot) {
    const itemId = player.equipment[slot];

    if (!itemId) return false;

    player.inventory.push(itemId);
    player.equipment[slot] = null;

    return true;
}

export function getEquipmentStats(player) {
    const stats = {
        damage: 0,
        armor: 0,
        weight: 0
    };

    for (const itemId of Object.values(player.equipment)) {
        const item = itemId ? items[itemId] : null;

        if (!item) continue;

        stats.damage += item.damage || 0;
        stats.armor += item.armor || 0;
        stats.weight += item.weight || 0;
    }

    return stats;
}

export function renderEquipment(player) {
    const equipped = document.getElementById("equipped-items");
    const slots = document.getElementById("equipped-list");
    const bag = document.getElementById("equipment-bag");

    const slotNames = {
        head: "Голова",
        cloak: "Плащ",
        weapon: "Оружие",
        body: "Тело",
        offhand: "Вторая рука",
        accessory: "Аксессуар"
    };

    let equippedHTML = "";
    let slotsHTML = "";

    for (const [slot, itemId] of Object.entries(player.equipment)) {
        const item = itemId ? items[itemId] : null;

        slotsHTML += `
            <div class="item-row">
                <div>
                    ${slotNames[slot]}
                    <small>${item ? item.name : "Пусто"}</small>
                </div>
            </div>
        `;

        if (item) {
            equippedHTML += `
                <div class="item-row">
                    <div>
                        ${item.name}
                        <small>${slotNames[slot]} · Защита ${item.armor}</small>
                    </div>
                    <button data-unequip="${slot}">Снять</button>
                </div>
            `;
        }
    }

    equipped.innerHTML = equippedHTML || "<p>Ничего не надето.</p>";
    slots.innerHTML = slotsHTML;

    let bagHTML = "";

    for (const itemId of player.inventory) {
        const item = items[itemId];

        if (!item) continue;

        bagHTML += `
            <div class="item-row">
                <div>
                    ${item.name}
                    <small>${item.description}</small>
                </div>
                <button data-equip="${itemId}">Надеть</button>
            </div>
        `;
    }

    bag.innerHTML = bagHTML || "<p>Сумка пуста.</p>";

    const stats = getEquipmentStats(player);

    document.getElementById("damage").textContent = stats.damage;
    document.getElementById("armor").textContent = stats.armor;
    document.getElementById("weight").textContent = stats.weight;
}
