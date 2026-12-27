
export const locations = {
    village: {
        name: "Серая Пристань",
        description: "Небольшое поселение у старого тракта. Частокол покосился, а жители с подозрением смотрят на чужаков."
    },

    ruins: {
        name: "Старые руины",
        description: "Разрушенная дозорная башня. Среди камней могут скрываться старые вещи."
    },

    forest: {
        name: "Мёртвый лес",
        description: "Скрученные деревья, мёртвая тишина и кости под корнями."
    },

    road: {
        name: "Королевский тракт",
        description: "Когда-то здесь проходили торговые караваны. Теперь дорога почти заброшена."
    }
};

export function visitLocation(locationId) {
    return locations[locationId] || null;
}
