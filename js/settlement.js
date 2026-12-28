
export function updateSettlement(settlement) {
    document.getElementById("population").textContent = settlement.population;
    document.getElementById("food").textContent = settlement.food;
    document.getElementById("wood").textContent = settlement.wood;
    document.getElementById("morale").textContent = settlement.morale + "%";
}

export function helpSettlement(settlement) {
    settlement.food += 1;
    settlement.wood += 1;

    return "Вы помогли жителям. Получено 1 еды и 1 древесины.";
}

export function advanceDay(player, settlement) {
    player.day = (player.day || 1) + 1;

    if (settlement.food > 0) {
        settlement.food -= 1;
    } else {
        player.health = Math.max(1, player.health - 3);
        settlement.morale = Math.max(0, settlement.morale - 5);
    }

    return player.day;
}
