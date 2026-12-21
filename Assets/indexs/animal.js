/**
 * Beasts/Animals formating
 * @typedef {Object} animals - all of the xland animals
 * @typedef {animal}
 *
 * @typedef {Object} animal
 * @property {String} species - name of what it is like "dog"
 * @property {Number} level - what level is this NPC, this also determnites various other things
 * @property {[Number, Number]} maxHp - max hp range [min, max], same format npc.js uses
 * @property {String} description - what is this (this does not change battles)
 *
 * @property {itemDrop[]} itemDrops - list of items that can be droped in this format [itemName, dropChance, min, max]
 *
 * @property {behavior} behavior - How this beast acts or would start combat
 *
 * @property {attacks.attack[]} moveList - list of all moves this beast can preform
 * @property {attacks.attack[]|undefined} alphaMoves - list of extra moves only alphas can do
 * @property {stat[]} stats - base stat ranges
 * @property {equipSlots.slot[]} equipSlots - slots equipment can in
 * @property {gearSelection[]|undefined} spawnGear - gear the this can spawn with
 * @property {tame[]|undefined} tame
 * @property {Boolean|undefined} dangerSense - notice that you are trying to tame it with a dangerous item
 *
 * -----
 * @typedef {Object} behavior - How this beast acts or would start combat
 * @property {"flee"|"ignore"|"attack"|"stalk"|"warn"|"follow"} onSight - how it acts when sees a someone
 * @property {"flee"|"ignore"|"attack"|"stalk"|"warn"|"follow"} onSightWeak - how it acts when sees a someone who is weak (low Hp or has many debuffs or various other things)
 * @property {"flee"|"ignore"|"attack"|"stalk"|"warn"|"follow"} onSightStrong - how it acts when sees a someone who is strong (stonger in stats or has a big team)
 * @property {"flee"|"ignore"|"attack"|"stalk"|"warn"|"follow"} onAnger - how it acts when angered by someone (like getting a bad roll when tameing)
 * @property {"flee"|"ignore"|"attack"|"stalk"|"warn"|"follow"} onAttack - how it acts when it is attacked by someone
 * @property {"flee"|"ignore"|"attack"|"stalk"|"warn"|"follow"} onLowHealth - how it acts when is broght below 1/6 hp
 * @property {"flee"|"ignore"|"attack"|"stalk"|"warn"|"follow"} chased - how it acts when it is successfully being chased
 * @property {"flee"|"ignore"|"attack"|"stalk"|"warn"|"follow"} teamateKilled - how it acts when someone on its team is killed
 *
 * ----
 * @typedef {Object} stat - base stat ranges
 * @property {statTypes.stat} stat - the stat that is effected
 * @property {[Number, Number]} range - stat range [min, max], if this will be 0 don't include the stat
 * @property {Number} alpaMult - the mutiplyer if a alpha
 *
 * ----
 * @typedef {Object} tame - can it be tamed
 * @property {items.item} item - which possible items does it want
 * @property {Number} chance - the chance that each item has to tame
 *
 * ---
 * @typedef {Object} itemDrops
 * @property {inventoryItem} item - the item that is droped
 * @property {Number} dropChance - the change of it being droped, expessed as decinal form of a precentage
 * @property {[Number, Number]} amount - how many of the item is droped [min, max]
 *
 * ---
 * @typedef {Object} gearSelection
 * @property {inventoryItem} item - the item could be equiped
 * @property {Number} chance - the change of it being droped, expessed as decinal form of a precentage
 */
const animals = {
    rat: {
        species: "rat",
        level: 1,
        maxHp: [6, 12],
        description:
            "A small little rat, it does kinda look cute... but do you really wanna be around this mysterious rat who has been god know where",
        itemDrops: [
            { item: makeInventoryItem(items.mysteryMeat), dropChance: 1, amount: [1, 3] },
            { item: makeInventoryItem(items.leather), dropChance: 0.4, amount: [1, 1] },
            { item: makeInventoryItem(items.rod, 23), dropChance: 0.05, amount: [1, 1] }, // ratWand
        ],
        behavior: {
            onSight: "flee",
            onSightWeak: "ignore",
            onSightStrong: "flee",
            onAnger: "attack",
            onAttack: "flee",
            onLowHealth: "flee",
            chased: "attack",
            teamateKilled: "warn",
        },
        moveList: [
            attacks.basicJab,
            // todo add ratMultiply
            // todo add nibble
            // todo add sqweel
        ],
        alphaMoves: [attacks.jumpSlash],
        stats: [
            { stat: statTypes.strength, range: [1, 2], alpaMult: 1.5 },
            { stat: statTypes.defense, range: [1, 1], alpaMult: 2 },
            { stat: statTypes.speed, range: [3, 4], alpaMult: 1.25 },
            { stat: statTypes.endurance, range: [1, 3], alpaMult: 1.5 },
            { stat: statTypes.intelligence, range: [1, 2], alpaMult: 1 },
            { stat: statTypes.stealth, range: [6, 9], alpaMult: 1 },
            { stat: statTypes.courage, range: [1, 3], alpaMult: 3 },
            { stat: statTypes.climbing, range: [3, 4], alpaMult: 1 },
            { stat: statTypes.evasion, range: [2, 4], alpaMult: 1.25 },
            { stat: statTypes.Storage, range: [1, 2], alpaMult: 1 },
        ],
        equipSlots: [equipSlots.head, equipSlots.mainHand, equipSlots.storage],
        tame: [
            {
                item: items.blackBerries,
                chance: 0.4,
            },
            {
                item: items.blueBerries,
                chance: 0.4,
            },
            {
                item: items.orangeBerries, // they like the gross ones
                chance: 0.75,
            },
            {
                item: items.mysteryMeat,
                chance: 0.2,
            },
            {
                item: items.hyruleMushroom,
                chance: 0.5,
            },
        ],
    },
};
