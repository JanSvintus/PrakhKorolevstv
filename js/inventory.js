
export const items = {
    paddedCoat: {
        id: "paddedCoat",
        name: "Стёганый кафтан",
        type: "body",
        damage: 0,
        armor: 1,
        weight: 2,
        description: "Старая, но ещё пригодная одежда."
    },
    rustySword: {
        id: "rustySword",
        name: "Ржавый меч",
        type: "weapon",
        damage: 3,
        armor: 0,
        weight: 3,
        description: "Клинок повидал немало битв."
    },
    woodenShield: {
        id: "woodenShield",
        name: "Деревянный щит",
        type: "offhand",
        damage: 0,
        armor: 2,
        weight: 4,
        description: "Простой щит с железной окантовкой."
    },
    ironHelmet: {
        id: "ironHelmet",
        name: "Железный шлем",
        type: "head",
        damage: 0,
        armor: 2,
        weight: 3,
        description: "Тяжёлый шлем с потёртой поверхностью."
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
