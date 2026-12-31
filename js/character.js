
export const player = {
    name: "Путник",
    health: 24,
    maxHealth: 24,
    gold: 12,
    strength: 5,
    agility: 5,
    day: 1,
    equipment: {
        head: null,
        cloak: null,
        weapon: null,
        body: "paddedCoat",
        offhand: null,
        accessory: null
    },
    inventory: ["rustySword", "woodenShield", "ironHelmet"]
};

export const settlement = {
    population: 18,
    food: 8,
    wood: 3,
    morale: 65
};

export function resetCharacter() {
    Object.assign(player, {
        name: "Путник",
        health: 24,
        maxHealth: 24,
        gold: 12,
        strength: 5,
        agility: 5,
        day: 1,
        equipment: {
            head: null,
            cloak: null,
            weapon: null,
            body: "paddedCoat",
            offhand: null,
            accessory: null
        },
        inventory: ["rustySword", "woodenShield", "ironHelmet"]
    });

    Object.assign(settlement, {
        population: 18,
        food: 8,
        wood: 3,
        morale: 65
    });
}
