export const locations = {
    village: {
        id: "village",
        name: "Деревня",
        description: "Последний приют среди выжженных полей. За частоколом ещё теплится жизнь, но старые дороги становятся всё опаснее.",
        action: "Исследовать деревню"
    },
    citadel: {
        id: "citadel",
        name: "Цитадель",
        description: "Мрачная крепость прежних королей возвышается над землёй. Её башни почернели, а ворота давно не видели мирных гостей.",
        action: "Осмотреть цитадель"
    },
    bay: {
        id: "bay",
        name: "Бухта",
        description: "Холодная бухта под свинцовым небом. На берегу гниют остовы кораблей, а из тумана доносится колокольный звон.",
        action: "Осмотреть бухту"
    },
    rift: {
        id: "rift",
        name: "Вход в Разлом",
        description: "Земля расколота, и из глубины сочится багровое сияние. Даже ветер здесь звучит так, словно кто-то шепчет из-под мира.",
        action: "Осмотреть Разлом"
    }
};

export const travelRoutes = {
    village: ["citadel", "bay"],
    citadel: ["village", "rift"],
    bay: ["village", "rift"],
    rift: ["citadel", "bay"]
};

export function visitLocation(locationId) {
    return locations[locationId] ?? locations.village;
}

export function getConnectedLocations(locationId) {
    return travelRoutes[locationId] ?? [];
}

export function canTravelTo(from, to) {
    return getConnectedLocations(from).includes(to);
}

export function getNextLocation(currentLocation) {
    return getConnectedLocations(currentLocation)[0] ?? currentLocation;
}