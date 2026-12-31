
export const locations = {
    village: {
        id: "village",
        name: "Деревня",
        description: "Небольшое поселение на краю старого королевства. Люди пытаются выжить среди руин прошлого.",
        action: "Исследовать"
    },
    forest: {
        id: "forest",
        name: "Мрачный лес",
        description: "Старые деревья закрывают небо. Между стволами иногда мелькают странные силуэты.",
        action: "Осмотреть лес"
    },
    ruins: {
        id: "ruins",
        name: "Старые руины",
        description: "Разрушенные стены напоминают о королевстве, погибшем задолго до твоего рождения.",
        action: "Осмотреть руины"
    },
    road: {
        id: "road",
        name: "Старая дорога",
        description: "Заброшенный тракт ведёт через пустоши. Путники здесь редко встречают друг друга.",
        action: "Осмотреть дорогу"
    }
};

export const travelOrder = ["village", "forest", "ruins", "road"];

export function visitLocation(locationId) {
    return locations[locationId] ?? locations.village;
}

export function getNextLocation(currentLocation) {
    const index = travelOrder.indexOf(currentLocation);
    return travelOrder[(index + 1) % travelOrder.length];
}
