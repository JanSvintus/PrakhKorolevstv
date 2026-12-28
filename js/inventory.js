
export const items = {
    paddedCoat: {
        id: "paddedCoat",
        name: "Стёганый кафтан",
        slot: "body",
        damage: 0,
        armor: 1,
        weight: 2,
        description: "Старая стёганая одежда. Единственная защита путника."
    },

    rustySword: {
        id: "rustySword",
        name: "Ржавый меч",
        slot: "weapon",
        damage: 4,
        armor: 0,
        weight: 3,
        description: "Старый меч с потемневшим лезвием."
    },

    woodenShield: {
        id: "woodenShield",
        name: "Деревянный щит",
        slot: "offhand",
        damage: 0,
        armor: 2,
        weight: 3,
        description: "Грубый щит из потемневших досок."
    },

    ironHelmet: {
        id: "ironHelmet",
        name: "Железный шлем",
        slot: "head",
        damage: 0,
        armor: 3,
        weight: 4,
        description: "Старый шлем с вмятиной на лбу."
    }
};

export function addItem(player, itemId) {
    if (!items[itemId]) return false;

    player.inventory.push(itemId);
    return true;
}

export function removeItem(player, itemId) {
    const index = player.inventory.indexOf(itemId);

    if (index === -1) return false;

    player.inventory.splice(index, 1);
    return true;
}

