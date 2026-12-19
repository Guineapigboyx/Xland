/**
 * @typedef {Object} basePepole - the persons stat
 * @property {person}
 *
 * @typedef {Object} person - the persons stat
 * @property {String} id - key of the object
 * @property {string} name - name of the person
 * @property {Number} hp - How much max HP they have
 * @property {stat[]} stats - the base stats of the person
 * @property {Object} statsWeapon - Holds all the levels for each weapon type
 * @property {statusEffects.effect[]|undefined} ability - This is a status effect that this person always has active.
 * @property {attacks.attack[]|undefined} speicalMove - Array of special moves they have
 * @property {npcs.npc} npcData - mainly for the personality and background of the character
 * @property {equiped[]} equiped - the items they currently have equiped
 *
 * ----
 * @typedef {Object} equiped
 * @property {equipSlots.slot} slot - the slot
 * @property {iventoryItem} item - item
 * @property {Boolean|undefined} blocked - Can the player equip something in this slot.
 *
 * ----
 * @typedef {Object} stat - base stat ranges
 * @property {statTypes.stat} stat - the stat that is effected
 * @property {[Number, Number]} amount - stat amount, if this will be 0 don't include the stat
 *
 */
const basePepole = {
    koopa: {
        id: "koopa",
        name: "Koopa",
        hp: 100,
        stats: [
            { stat: statTypes.strength, amount: 3 },
            { stat: statTypes.defense, amount: 3 },
            { stat: statTypes.speed, amount: 2 },
            { stat: statTypes.endurance, amount: 5 },
            { stat: statTypes.intelligence, amount: 3 },
            { stat: statTypes.charisma, amount: 2 },
            { stat: statTypes.crafting, amount: 3 },
            { stat: statTypes.stealth, amount: 1 },
            { stat: statTypes.courage, amount: 1 },
            { stat: statTypes.Storage, amount: 4 },
        ],
        statsWeapon: {
            pickaxe: 1,
            hammer: 0,
            axe: 1,
            guardingHammer: 0,
            drill: 0,
            shield: 1,
            knife: 1,
            sword: 1,
            guardingSword: 0,
            slapstick: 1,
            gloves: 0,
            gunFast: 0,
            gunSlow: 0,
            bow: 1,
            spear: 1,
            club: 0,
            whip: 0,
            boatWeapon: 1,
        },
        ability: [statusEffects.shellDefence],
        //todo npcData: npcs.koopa
        equiped: [
            {
                // koopas underwear
                slot: equipSlots.pants,
                item: {
                    item: "pants",
                    craftedItemID: 1,
                },
            },
            {
                // koopas shell
                slot: equipSlots.body,
                item: {
                    item: "shirt",
                    craftedItemID: 2,
                    blocked: true,
                },
            },
        ],
    },
    locario: {
        id: "locario",
        name: "Locario",
        hp: 70,
        stats: [
            { stat: statTypes.strength, amount: 10 },
            { stat: statTypes.defense, amount: 1 },
            { stat: statTypes.speed, amount: 3 },
            { stat: statTypes.endurance, amount: 7 },
            { stat: statTypes.intelligence, amount: 2 },
            { stat: statTypes.charisma, amount: 1 },
            { stat: statTypes.crafting, amount: 1 },
            { stat: statTypes.courage, amount: 4 },
            { stat: statTypes.evasion, amount: 2 },
        ],
        statsWeapon: {
            pickaxe: 1,
            hammer: 2,
            axe: 1,
            guardingHammer: 0,
            drill: 0,
            shield: 0,
            knife: 1,
            sword: 0,
            guardingSword: 0,
            slapstick: 0,
            gloves: 2,
            gunFast: 0,
            gunSlow: 0,
            bow: 0,
            spear: 1,
            club: 2,
            whip: 0,
            boatWeapon: 0,
        },
        ability: [statusEffects.angerIssues],
        //todo speicalMove: attacks.mineingSmash
        //todo npcData: npcs.locario
        equiped: [
            {
                // locarios pants
                slot: equipSlots.pants,
                item: {
                    item: "pants",
                    craftedItemID: 3,
                },
            },
        ],
    },
    luigi: {
        id: "luigi",
        name: "Luigi",
        hp: 115,
        stats: [
            { stat: statTypes.strength, amount: 1 },
            { stat: statTypes.defense, amount: 2 },
            { stat: statTypes.speed, amount: 4 },
            { stat: statTypes.endurance, amount: 5 },
            { stat: statTypes.intelligence, amount: 5 },
            { stat: statTypes.charisma, amount: 6 },
            { stat: statTypes.crafting, amount: 2 },
            { stat: statTypes.stealth, amount: 4 },
            { stat: statTypes.cooking, amount: 2 },
        ],
        statsWeapon: {
            pickaxe: 0,
            hammer: 0,
            axe: 0,
            guardingHammer: 0,
            drill: 0,
            shield: 1,
            knife: 1,
            sword: 1,
            guardingSword: 0,
            slapstick: 0,
            gloves: 0,
            gunFast: 2,
            gunSlow: 1,
            bow: 1,
            spear: 2,
            club: 0,
            whip: 0,
            boatWeapon: 1,
        },
        ability: [statusEffects.spontaneousFear],
        //todo npcData: npcs.luigi
        equiped: [
            {
                // plumbers overalls
                slot: equipSlots.pants,
                item: {
                    item: "pants",
                    craftedItemID: 4,
                },
            },
            {
                // luigis shirt
                slot: equipSlots.body,
                item: {
                    item: "shirt",
                    craftedItemID: 7,
                },
            },
            {
                // plumbers shoes
                slot: equipSlots.feet,
                item: {
                    item: "boots",
                    craftedItemID: 5,
                },
            },
        ],
    },
    mario: {
        id: "mario",
        name: "Mario",
        hp: 225,
        stats: [
            { stat: statTypes.strength, amount: 2 },
            { stat: statTypes.defense, amount: 8 },
            { stat: statTypes.speed, amount: 1 },
            { stat: statTypes.endurance, amount: 5 },
            { stat: statTypes.intelligence, amount: 6 },
            { stat: statTypes.charisma, amount: 2 },
            { stat: statTypes.crafting, amount: 1 },
            { stat: statTypes.courage, amount: 4 },
            { stat: statTypes.evasion, amount: 2 },
        ],
        statsWeapon: {
            pickaxe: 2,
            hammer: 2,
            axe: 2,
            guardingHammer: 1,
            drill: 0,
            shield: 0,
            knife: 1,
            sword: 0,
            guardingSword: 0,
            slapstick: 0,
            gloves: 1,
            gunFast: 0,
            gunSlow: 0,
            bow: 0,
            spear: 0,
            club: 2,
            whip: 0,
            boatWeapon: 0,
        },
        ability: [statusEffects.bellyArmor],
        //todo speicalMove: attacks.stomp
        //todo npcData: npcs.mario
        equiped: [
            {
                // plumbers overalls
                slot: equipSlots.pants,
                item: {
                    item: "pants",
                    craftedItemID: 4,
                },
            },
            {
                // marios shirt
                slot: equipSlots.body,
                item: {
                    item: "shirt",
                    craftedItemID: 6,
                },
            },
            {
                // plumbers shoes
                slot: equipSlots.feet,
                item: {
                    item: "boots",
                    craftedItemID: 5,
                },
            },
        ],
    },
    monferno: {
        id: "monferno",
        name: "Monferno",
        hp: 80,
        stats: [
            { stat: statTypes.strength, amount: 5 },
            { stat: statTypes.defense, amount: 2 },
            { stat: statTypes.speed, amount: 4 },
            { stat: statTypes.endurance, amount: 5 },
            { stat: statTypes.intelligence, amount: 6 },
            { stat: statTypes.charisma, amount: 2 },
            { stat: statTypes.crafting, amount: 1 },
            { stat: statTypes.courage, amount: 1 },
            { stat: statTypes.evasion, amount: 4 },
        ],
        statsWeapon: {
            pickaxe: 1,
            hammer: 1,
            axe: 1,
            guardingHammer: 0,
            drill: 1,
            shield: 0,
            knife: 1,
            sword: 0,
            guardingSword: 0,
            slapstick: 2,
            gloves: 2,
            gunFast: 0,
            gunSlow: 1,
            bow: 1,
            spear: 3,
            club: 1,
            whip: 1,
            boatWeapon: 1,
        },
        ability: [statusEffects.fireAspect],
        //todo speicalMove: attacks.flameingTailWhip
        //todo npcData: npcs.monferno
        equiped: [
            {
                // ripped pants
                slot: equipSlots.pants,
                item: {
                    item: "pants",
                    craftedItemID: 3,
                },
            },
        ],
    },
    kirby: {
        id: "kirby",
        name: "Lirby",
        hp: 50,
        stats: [
            { stat: statTypes.strength, amount: 1 },
            { stat: statTypes.defense, amount: 1 },
            { stat: statTypes.speed, amount: 1 },
            { stat: statTypes.endurance, amount: 22 },
            { stat: statTypes.intelligence, amount: 1 },
            { stat: statTypes.charisma, amount: 1 },
            { stat: statTypes.crafting, amount: 0 },
            { stat: statTypes.stealth, amount: 5 },
        ],
        statsWeapon: {
            pickaxe: 0,
            hammer: 0,
            axe: 0,
            guardingHammer: 0,
            drill: 0,
            shield: 0,
            knife: 0,
            sword: 0,
            guardingSword: 0,
            slapstick: 1,
            gloves: 1,
            gunFast: 0,
            gunSlow: 0,
            bow: 0,
            spear: 0,
            club: 0,
            whip: 0,
            boatWeapon: 0,
        },
        ability: [statusEffects.fireAspect],
        //todo speicalMove: attacks.mimic
        //todo npcData: npcs.kirby
    },
    link: {
        id: "link",
        name: "Link",
        hp: 150,
        stats: [
            { stat: statTypes.strength, amount: 8 },
            { stat: statTypes.defense, amount: 6 },
            { stat: statTypes.speed, amount: 2 },
            { stat: statTypes.endurance, amount: 4 },
            { stat: statTypes.intelligence, amount: 4 },
            { stat: statTypes.charisma, amount: 1 },
            { stat: statTypes.crafting, amount: 3 },
            { stat: statTypes.courage, amount: 3 },
            { stat: statTypes.Storage, amount: 4 },
        ],
        statsWeapon: {
            pickaxe: 1,
            hammer: 1,
            axe: 1,
            guardingHammer: 0,
            drill: 0,
            shield: 2,
            knife: 2,
            sword: 3,
            guardingSword: 1,
            slapstick: 0,
            gloves: 0,
            gunFast: 0,
            gunSlow: 0,
            bow: 2,
            spear: 1,
            club: 1,
            whip: 1,
            boatWeapon: 2,
        },
        //todo speicalMove: attacks.freeSwing
        //todo npcData: npcs.link
        equiped: [
            {
                // basic underwear
                slot: equipSlots.pants,
                item: {
                    item: "pants",
                    craftedItemID: 8,
                },
            },
            {
                // basic tunic
                slot: equipSlots.body,
                item: {
                    item: "shirt",
                    craftedItemID: 9,
                },
            },
        ],
    },
    sonic: {
        id: "sonic",
        name: "Sonic",
        hp: 80,
        stats: [
            { stat: statTypes.strength, amount: 2 },
            { stat: statTypes.defense, amount: 1 },
            { stat: statTypes.speed, amount: 7 },
            { stat: statTypes.endurance, amount: 12 },
            { stat: statTypes.intelligence, amount: 1 },
            { stat: statTypes.charisma, amount: 1 },
            { stat: statTypes.crafting, amount: 1 },
            { stat: statTypes.courage, amount: 6 },
            { stat: statTypes.evasion, amount: 6 },
        ],
        statsWeapon: {
            pickaxe: 0,
            hammer: 0,
            axe: 0,
            guardingHammer: 0,
            drill: 2,
            shield: 0,
            knife: 2,
            sword: 0,
            guardingSword: 0,
            slapstick: 1,
            gloves: 3,
            gunFast: 2,
            gunSlow: 0,
            bow: 0,
            spear: 2,
            club: 0,
            whip: 0,
            boatWeapon: 0,
        },
        //todo speicalMove: attacks.freeSwing
        //todo npcData: npcs.sonic
    },
    toonLink: {
        id: "toonLink",
        name: "Toon Link",
        hp: 120,
        stats: [
            { stat: statTypes.strength, amount: 2 },
            { stat: statTypes.defense, amount: 4 },
            { stat: statTypes.speed, amount: 1 },
            { stat: statTypes.endurance, amount: 2 },
            { stat: statTypes.intelligence, amount: 14 },
            { stat: statTypes.charisma, amount: 5 },
            { stat: statTypes.crafting, amount: 8 },
            { stat: statTypes.Storage, amount: 4 },
        ],
        statsWeapon: {
            pickaxe: 2,
            hammer: 2,
            axe: 2,
            guardingHammer: 2,
            drill: 2,
            shield: 2,
            knife: 2,
            sword: 3,
            guardingSword: 3,
            slapstick: 2,
            gloves: 0,
            gunFast: 2,
            gunSlow: 2,
            bow: 2,
            spear: 2,
            club: 2,
            whip: 2,
            boatWeapon: 2,
        },
        //todo speicalMove: attacks.freeSwing
        //todo npcData: npcs.toonLink
        equiped: [
            {
                // basic underwear
                slot: equipSlots.pants,
                item: {
                    item: "pants",
                    craftedItemID: 8,
                },
            },
            {
                // basic tunic
                slot: equipSlots.body,
                item: {
                    item: "shirt",
                    craftedItemID: 9,
                },
            },
        ],
    },
};
