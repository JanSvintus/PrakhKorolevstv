
export function updateSettlement(settlement) {
    const fields = {
        population: "population",
        food: "food",
        wood: "wood",
        morale: "morale"
    };

    for (const [key, id] of Object.entries(fields)) {
        const element = document.getElementById(id);
        if (element) element.textContent = settlement[key];
    }
}

export function helpSettlement(settlement) {
    settlement.food += 1;
    settlement.wood += 1;
    settlement.morale = Math.min(100, settlement.morale + 2);
}

export function advanceDay(player, settlement) {
    player.day += 1;

    if (settlement.food > 0) {
        settlement.food -= 1;
        settlement.morale = Math.min(100, settlement.morale + 1);
    } else {
        player.health = Math.max(0, player.health - 3);
        settlement.morale = Math.max(0, settlement.morale - 5);
    }

    return settlement.food > 0;
}
