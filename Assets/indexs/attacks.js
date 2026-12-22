/*
Xland battle mechanics

It is turn based so each person on your team will do their attack(s) then the enmmies would do theirs.

--- EP
A big diffrence with xland combat from a lot of other systems is EP(endurance points). Every thing (that can do combat) has EP.
Ep says how many moves and strength of moves one can do. Most moves drain some amount of EP so you can only do so many attacks before you run out

By default you can only do 1 attack per turn but you can do a action surge draining a small aditonal amount of ep to do another attack in the same turn.
(The cost of action surges are exponental so the first one may be 2 but the next one is 3 then the next is 5 then next one is 8)

Also every round you will restore a small amount of EP per turn (by defualt 1 but it can be raised with item or effects)
There are also some ways to get free action surges like from passive effects or the bloodlust status effect.

--- Attack rolls
Another Big diffrence with xland combat is attack roles. instead of rolls like DND that are {dice roll + weapon damage}.
Xland instead has a base damage for each weapon that then uses the dice roll as a multiper for that damage.
This multipler can range from -0.27 to 0.3 (so a 20 is 0.3 while a 1 is a -0.27). This also applies per hit so muti hits each get their own roll.

attack damage formela [atk * ((roll * 0.03) + 0.7)]
atk = base damage
roll = resualt of d20 roll plus any modifers like the crit stat

There also is a seprate roll called the accuracy roll for if your attack it hit or miss. 
So its possible for a move to hit but it gets minium damage.
previously this was done with a D8 but this might change.

---
Tho for the most part battles are like DND just without bonus actions or spell slots.
*/

/**
 * Data for all of the attacks in xland
 *
 * @typedef {object} attacks - all the xland attacks
 * @property {attack}
 *
 * @typedef {Object} attack - the id of the attack like "verticalSlash"
 * @property {string} name - name of the attack
 * @property {string} description - decription of the attack
 * @property {weaponTypes.weaponType[]|undefined} attackFor - the weapon type this attack is for, if undefined its not connected to a weapon
 * @property {Number} epCost - amount of enduance it costs to use the attack
 * @property {"large"|"small"|undefined} weaponSize - if 2 handed or 1 handed or both can use this
 * @property {0|1|2|3|4|5|6|7|undefined} level - This is weapon type level not person level (put 0 if you always have it) haveing 1 level in a weapon means you proficiency but no other levels
 * @property {boolean|undefined} targetSelf - if you need to pick a target to use this move (by defualt true)
 * @property {boolean|undefined} reactionUsageType - what must happen for this attack to appear as a reaction
 *
 * @property {Number|undefined} damage - amount of damage it deals (if damageMult is present this is a bounus)
 * @property {Number|undefined} damageMult - multipler of the base damage that is added to the attack
 * @property {Number|undefined} armorDamage - how much defense is ignored when hitting with this attack
 * @property {Number|undefined} armorDamageMult - presentage of the armor ignored by this attack
 *
 * @property {Number|undefined} hits - amount of hit this attack does
 * @property {Boolean|undefined} endAfterMiss - keep hitting the target until you miss (costs epCost per hit)
 * @property {Number|undefined} targets - how many targets are you able to hit with this move (must be equal or lower than hits)
 *
 * @property {1|2|3|4|5|undefined} speed - how fast the attack is (default is 3)
 * @property {Number|undefined} accuracy - how much accuracy is removed or added
 * @property {Number|undefined} crit - how much crit chance is removed or added
 *
 * @property {Number|undefined} selfDamage - how much damage is delt to the user
 * @property {Number|undefined} durablity - how much durablity is lost when useing the move (by default it uses 1)
 *
 * @property {statTypes.statType|undefined} rollFor - what stat are you rolling with for this attack
 *
 * @property {small|mid|large|huge} aoiSize - size of this attack if it is a aoi
 * @property {damageType[]|undefined} damageType - array of every element this attack has
 * @property {effect[]|undefined} effect - array of every satus effect that is given by this weapon
 *
 * @property {Function|undefined} requirements - function to check if the user meets the special requirements to use this move
 * @property {boolean|undefined} noConsume - don't consume ammo
 *
 * @property {Function|undefined} speicalFunction - special function for the attack (use only if you have to)
 * @property {triggers[]|undefined} attackUsageType - only run speicalFunction if this UsageType happens also
 *
 * @property {sounds.sound|soundData|undefined} sound - the sound that plays when you hit something with this attack
 * for attacks you target your self (or are aoi) do it as soon as your turn ends
 *
 * ----
 * @typedef {Object} effect
 * @property {statusEffects.effect} effectGiven - the effect given
 * @property {Number} effectChance - chance of getting the effect
 * @property {Number} effectTime - how long the effect lasts in turns/hours
 * @property {boolean} duringAttack - does this effect happen right before the attack roll or after
 * @property {Boolean|undefined} onSelf - if the effect is given to your self or a target
 */
const attacks = {
    // basic attacks
    basicJab: {
        name: "Basic jab",
        attackFor: [
            weaponTypes.guardingSword,
            weaponTypes.sword,
            weaponTypes.knife,
            weaponTypes.drill,
            weaponTypes.spear,
        ],
        weaponSize: "small",
        epCost: 1,
        level: 0,
        sound: { sound: sounds.combat.attacks.lightBlunt, variance: [0.05, 0.05] },
    },
    heavySlash: {
        name: "Heavy swing",
        attackFor: [
            weaponTypes.guardingSword,
            weaponTypes.sword,
            weaponTypes.knife,
            weaponTypes.pickaxe,
            weaponTypes.club,
            weaponTypes.guardingHammer,
            weaponTypes.hammer,
            weaponTypes.slapstick,
            weaponTypes.whip,
            weaponTypes.largeObject,
            weaponTypes.bluntObject,
        ],
        weaponSize: "large",
        epCost: 2,
        level: 0,
        // prettier-ignore
        sound: [
            { sound: sounds.combat.attacks.lightSwing, pitch:0.8 },
            { sound: sounds.combat.attacks.lightSwing, delay:10, offset:10, pitch:1.1, volume:0.8, },
        ],
    },
    heavyJab: {
        name: "Heavy jab",
        attackFor: [weaponTypes.drill, weaponTypes.spear, weaponTypes.gloves, weaponTypes.shield],
        weaponSize: "large",
        epCost: 1,
        level: 0,
        effect: [
            {
                effectGiven: statusEffects.tired,
                effectChance: 0.5,
                effectTime: 1,
                duringAttack: false,
                onSelf: true,
            },
        ],
        sound: { sound: sounds.combat.attacks.lightBlunt, variance: [0.05, 0.05] },
    },
    basicSwing: {
        name: "Basic swing",
        attackFor: [
            weaponTypes.club,
            weaponTypes.slapstick,
            weaponTypes.hammer,
            weaponTypes.pickaxe,
            weaponTypes.whip,
            weaponTypes.bluntObject,
        ],
        weaponSize: "small",
        epCost: 1,
        level: 0,
        sound: { sound: sounds.combat.attacks.lightSwing, variance: [0.05, 0.05] },
    },
    shootGun: {
        name: "shoot",
        attackFor: [weaponTypes.boatWeapon, weaponTypes.gunFast, weaponTypes.gunSlow],
        level: 0,
        epCost: 0,
        sound: { sound: sounds.combat.attacks.gunshot, variance: [0.05, 0.05] },
    },
    shootBow: {
        name: "shoot",
        attackFor: [weaponTypes.bow],
        epCost: 1,
        level: 0,
        sound: { sound: sounds.combat.attacks.arrow, variance: [0.05, 0.05] },
    },
    // shields ---------------------------------------------------
    guard: {
        name: "Guard",
        targetSelf: true,
        level: 0,
        effect: [
            {
                effectGiven: statusEffects.guarding,
                effectChance: 1,
                effectTime: 1,
                duringAttack: true,
                onSelf: true,
            },
        ],
        // todo guardingWith var not set
        speicalFunction: () => {
            console.warn("guardingWith var not set");
        },
        sound: { sound: sounds.interations.menu.equip },
    },
    shieldBash: {
        name: "Shield bash",
        attackFor: [weaponTypes.shield],
        epCost: 1,
        level: 1,
        damageMult: 0.4,
        damageType: [damageTypes.pushing],
        rollFor: statTypes.strength,
        sound: { sound: sounds.combat.attacks.bash, variance: [0.05, 0.05] },
    },
    shieldJump: {
        name: "Shield jump",
        attackFor: [weaponTypes.shield],
        epCost: 3,
        level: 2,
        selfDamage: 12,
        targetSelf: true,
        effect: [
            {
                effectGiven: statusEffects.bluntPowerUp,
                effectChance: 1,
                effectTime: 1,
                onSelf: true,
            },
            {
                effectGiven: statusEffects.sharpPowerUp,
                effectChance: 1,
                effectTime: 1,
                onSelf: true,
            },
            {
                effectGiven: statusEffects.noDefend, // stops you from shield jumping while alreday jumped
                effectChance: 1,
                effectTime: 1,
                onSelf: true,
            },
            {
                effectGiven: statusEffects.bloodLust,
                effectChance: 1,
                effectTime: 1,
                onSelf: true,
            },
        ],
        rollFor: statTypes.strength,
        sound: { sound: sounds.interations.jump, variance: [0.05, 0.05] },
    },
    sturdyGuard: {
        name: "Sturdy guard",
        attackFor: [weaponTypes.shield, weaponTypes.guardingHammer, weaponTypes.guardingSword],
        targetSelf: true,
        level: 3,
        epCost: 1,
        effect: [
            {
                effectGiven: statusEffects.guarding,
                effectChance: 1,
                effectTime: 1,
                duringAttack: true,
                onSelf: true,
            },
            {
                effectGiven: statusEffects.pushResitance,
                effectChance: 1,
                effectTime: 1,
                duringAttack: true,
                onSelf: true,
            },
        ],
        // todo guardingWith var not set
        speicalFunction: () => {
            console.warn("guardingWith var not set");
        },
        sound: [
            { sound: sounds.combat.attacks.grip, variance: [0.05, 0.05] },
            { sound: sounds.interations.menu.equip, delay: 300 },
        ],
    },
    protect: {
        name: "Protect",
        attackFor: [weaponTypes.shield, weaponTypes.guardingHammer, weaponTypes.guardingSword],
        level: 4,
        epCost: 1,
        effect: [
            {
                effectGiven: statusEffects.guarding,
                effectChance: 1,
                effectTime: 1,
                duringAttack: true,
                onSelf: true,
            },
            {
                effectGiven: statusEffects.guarding,
                effectChance: 1,
                effectTime: 1,
                duringAttack: true,
            },
        ],
        // todo guardingWith var not set
        speicalFunction: () => {
            console.warn("guardingWith var not set");
        },
        sound: [
            { sound: sounds.combat.attacks.grip, variance: [0.05, 0.05] },
            { sound: sounds.interations.menu.equip, delay: 300 },
        ],
    },
    parry: {
        name: "Parry",
        attackFor: [weaponTypes.shield],
        targetSelf: true,
        epCost: 2,
        level: 5,
        damageMult: 0.4,
        // todo parry function missing
        speicalFunction: () => {
            console.warn("parry function missing");
        },
        attackUsageType: triggers.afterRoll,
        rollFor: statTypes.intelligence,
        sound: [
            { sound: sounds.combat.attacks.grip, variance: [0.05, 0.05] },
            { sound: sounds.interations.menu.equip, delay: 300 },
        ],
    },
    counter: {
        name: "counter",
        attackFor: [weaponTypes.shield, weaponTypes.guardingSword],
        level: 6,
        epCost: 3,
        effect: [
            {
                effectGiven: statusEffects.counterReady,
                effectChance: 1,
                effectTime: 1,
                duringAttack: true,
                onSelf: true,
            },
        ],
        rollFor: statTypes.intelligence,
        // todo counter function
        speicalFunction: () => {
            console.warn("guardingWith var not set", "attackWith var not set");
        },
        sound: [
            { sound: sounds.combat.attacks.grip, variance: [0.05, 0.05] },
            { sound: sounds.interations.menu.equip, delay: 300 },
        ],
    },
    counterParry: {
        name: "counter Parry",
        attackFor: [weaponTypes.shield],
        level: 7,
        epCost: 4,
        effect: [
            {
                effectGiven: statusEffects.counterReady,
                effectChance: 1,
                effectTime: 1,
                duringAttack: true,
                onSelf: true,
            },
        ],
        rollFor: statTypes.intelligence,
        // todo counter parry function
        speicalFunction: () => {
            console.warn(
                "guardingWith var not set",
                "attackWith var not set",
                "parry function missing",
            );
        },
        sound: [
            { sound: sounds.combat.attacks.grip, variance: [0.05, 0.05] },
            { sound: sounds.interations.menu.equip, delay: 300 },
        ],
    },

    // ranged shared ---------------------------------------------------
    aim: {
        name: "Steady aim",
        attackFor: [weaponTypes.gunFast, weaponTypes.gunSlow, weaponTypes.bow],
        level: 1,
        epCost: 2,
        durablity: 0,
        targetSelf: true,
        effect: [
            {
                effectGiven: statusEffects.sharpShoot,
                effectChance: 0.65,
                effectTime: 1,
                onSelf: true,
            },
        ],
        sound: { sound: sounds.combat.attacks.steadyAim, variance: [0.05, 0.05] },
    },
    legShot: {
        name: "leg Shot",
        attackFor: [weaponTypes.gunSlow, weaponTypes.gunFast, weaponTypes.bow],
        damageMult: 0.7,
        epCost: 3,
        level: 3,
        effect: [
            {
                effectGiven: statusEffects.prone,
                effectChance: 0.8,
                effectTime: 2,
            },
            {
                effectGiven: statusEffects.brokenLeg,
                effectChance: 0.2,
                effectTime: 5,
            },
        ],
        sound: { sound: sounds.combat.attacks.gunshot, variance: [0.05, 0.05] },
    },
    headShot: {
        name: "Head Shot",
        attackFor: [weaponTypes.gunSlow, weaponTypes.gunFast, weaponTypes.bow],
        damageMult: 1.5,
        epCost: 5,
        level: 5,
        accuracy: -2,
        sound: { sound: sounds.combat.attacks.gunshot, variance: [0.05, 0.05] },
    },

    // gun fast ---------------------------------------------------
    // lv 1 steady aim
    threeShot: {
        name: "3x shot",
        attackFor: [weaponTypes.gunFast],
        level: 2,
        hits: 3,
        epCost: 1,
        damageMult: 0.4,
        sound: { sound: sounds.combat.attacks.gunshot, variance: [0.12, 0.12] },
    },
    // lv 3 leg shot
    fiveShot: {
        name: "5x Shot",
        attackFor: [weaponTypes.gunFast],
        level: 4,
        hits: 5,
        epCost: 2,
        damageMult: 0.32,
        sound: { sound: sounds.combat.attacks.gunshot, variance: [0.2, 0.2] },
    },
    // lv 5 head shot
    mutiShot: {
        name: "Muti shot",
        attackFor: [weaponTypes.gunFast],
        level: 6,
        epCost: 4,
        targets: 3,
        hits: 3,
        damageMult: 0.5,
        sound: { sound: sounds.combat.attacks.gunshot, variance: [0.12, 0.12] },
    },
    eightShot: {
        name: "8x Shot",
        attackFor: [weaponTypes.gunFast],
        level: 7,
        epCost: 3,
        hits: 8,
        accuracy: -1,
        damageMult: 0.2,
        sound: { sound: sounds.combat.attacks.gunshot, variance: [0.25, 0.25] },
    },

    // gun slow ---------------------------------------------------
    // lv 1 steady aim
    piercingShot: {
        name: "Piercing Shot",
        attackFor: [weaponTypes.gunSlow],
        level: 2,
        epCost: 2,
        armorDamageMult: 0.3,
        sound: { sound: sounds.combat.attacks.gunshot, pitch: 1.2, variance: [0.05, 0.05] },
    },
    // lv 3 leg shot
    largeTwoShot: {
        name: "2x Shot",
        attackFor: [weaponTypes.gunSlow],
        level: 4,
        hits: 2,
        targets: 2,
        epCost: 2,
        damageMult: 0.7,
        sound: { sound: sounds.combat.attacks.gunshot, variance: [0.12, 0.12] },
    },
    // lv 5 head shot
    gunPrecisionShot: {
        name: "Precision Shot",
        attackFor: [weaponTypes.gunSlow],
        epCost: 3,
        level: 6,
        accuracy: 3,
        sound: { sound: sounds.combat.attacks.gunshot, variance: [0.05, 0.05] },
    },
    largeThreeShot: {
        name: "3x Shot",
        attackFor: [weaponTypes.gunSlow],
        epCost: 3,
        level: 7,
        hits: 3,
        damageMult: 0.65,
        accuracy: -1,
        sound: { sound: sounds.combat.attacks.gunshot, variance: [0.12, 0.12] },
    },
    // bow ---------------------------------------------------
    // lv 1 steady aim
    volly: {
        name: "Volly",
        attackFor: [weaponTypes.bow],
        level: 2,
        epCost: 2,
        accuracy: -2,
        aoiSize: "small",
        sound: { sound: sounds.combat.attacks.mutiArrow, variance: [0.12, 0.12] },
    },
    bowThreeShot: {
        name: "muti Shot",
        attackFor: [weaponTypes.bow],
        epCost: 3,
        level: 3,
        hits: 3,
        damageMult: 0.37,
        accuracy: 2,
        sound: { sound: sounds.combat.attacks.arrow, variance: [0.12, 0.12] },
    },
    largeVolly: {
        name: "Large volly",
        attackFor: [weaponTypes.bow],
        level: 4,
        epCost: 4,
        accuracy: -1,
        aoiSize: "mid",
        sound: [
            { sound: sounds.combat.attacks.mutiArrow, variance: [0.2, 0.2] },
            { sound: sounds.combat.attacks.mutiArrow, delay: 400, variance: [0.2, 0.2] },
        ],
    },
    bowPrecisionShot: {
        name: "Precision Arrow",
        attackFor: [weaponTypes.bow],
        epCost: 3,
        level: 5,
        accuracy: 3,
        sound: { sound: sounds.combat.attacks.superArrow, variance: [0.05, 0.05] },
    },
    debilitatingShot: {
        name: "Debilitating Shot",
        attackFor: [weaponTypes.bow],
        level: 6,
        epCost: 3,
        accuracy: -1,
        effect: [
            {
                effectGiven: statusEffects.prone,
                effectChance: 0.8,
                effectTime: 1,
            },
            {
                effectGiven: statusEffects.prone,
                effectChance: 0.5,
                effectTime: 3,
            },
            {
                effectGiven: statusEffects.paralysis,
                effectChance: 0.2,
                effectTime: 1,
            },
        ],
        sound: { sound: sounds.combat.attacks.superArrow, variance: [0.05, 0.05] },
    },
    hugeVolly: {
        name: "huge volly",
        attackFor: [weaponTypes.bow],
        level: 7,
        epCost: 6,
        accuracy: -2,
        aoiSize: "large",
        sound: { sound: sounds.combat.attacks.superVolly, variance: [0.1, 0.2] },
    },
    // slapsticks ---------------------------------------------------
    rapaSmack: {
        name: "Rapa smack",
        attackFor: [weaponTypes.slapstick],
        level: 1,
        epCost: 2,
        hits: 3,
        damageMult: 0.4,
        sound: { sound: sounds.combat.attacks.lightBlunt, variance: [0.12, 0.12] },
    },
    dashSmack: {
        name: "Dash smack",
        attackFor: [weaponTypes.slapstick],
        level: 2,
        epCost: 2,
        speed: 4,
        sound: [
            { sound: sounds.combat.attacks.run, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.lightBlunt, delay: 250, variance: [0.05, 0.05] },
        ],
    },
    powerSmash: {
        name: "Power smack",
        attackFor: [weaponTypes.slapstick],
        level: 3,
        epCost: 3,
        damageMult: 1.3,
        sound: [
            { sound: sounds.combat.attacks.spin, offset: 110, pitch: 0.9, variance: [0.1, 0.1] },
            { sound: sounds.combat.attacks.spin, delay: 200, offset: 140, variance: [0.1, 0.1] },
            { sound: sounds.combat.attacks.heavyBlunt, delay: 500, variance: [0.05, 0.05] },
        ],
    },
    spin: {
        name: "Spin",
        attackFor: [weaponTypes.slapstick],
        level: 4,
        epCost: 1,
        damageMult: 0.5,
        endAfterMiss: true,
        sound: { sound: sounds.combat.attacks.lightBlunt, variance: [0.2, 0.2] },
    },
    quintupleSmack: {
        name: "Quintuple smack",
        attackFor: [weaponTypes.slapstick],
        level: 5,
        epCost: 3,
        hits: 5,
        damageMult: 0.35,
        accuracy: -1,
        sound: { sound: sounds.combat.attacks.lightBlunt, variance: [0.2, 0.2] },
    },
    stunSmash: {
        name: "Stuning smash",
        attackFor: [weaponTypes.slapstick],
        level: 6,
        epCost: 3,
        damageMult: 0.8,
        endAfterMiss: true,
        effect: [
            {
                effectGiven: statusEffects.stuned,
                effectChance: 0.7,
                effectTime: 3,
            },
        ],
        sound: [
            { sound: sounds.combat.attacks.spin, offset: 110, variance: [0.1, 0.1] },
            {
                sound: sounds.combat.attacks.heavyBlunt,
                delay: 300,
                pitch: 0.8,
                variance: [0.5, 0.2],
            },
        ],
    },
    octoSmack: {
        name: "Octo smack",
        attackFor: [weaponTypes.slapstick],
        level: 7,
        epCost: 4,
        hits: 8,
        damageMult: 0.29,
        accuracy: -1,
        sound: { sound: sounds.combat.attacks.lightBlunt, variance: [0.25, 0.25] },
    },
    // drill ---------------------------------------------------
    bore: {
        name: "Bore",
        attackFor: [weaponTypes.drill],
        level: 1,
        epCost: 3,
        hits: 5,
        damageMult: 0.15,
        sound: [
            { sound: sounds.combat.attacks.motorRev, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 300, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.05, 0.05] },
        ],
    },
    proneBore: {
        name: "Downwards bore",
        attackFor: [weaponTypes.drill],
        level: 1,
        epCost: 3,
        hits: 5,
        // todo function for checking if someone is prone
        requirements: () => {
            console.warn("check for is prone missing");
        },
        rollFor: statTypes.strength,
        sound: [
            { sound: sounds.combat.attacks.motorRev, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 300, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.05, 0.05] },
        ],
    },
    dashDrill: {
        name: "Dash Drill",
        attackFor: [weaponTypes.drill],
        level: 2,
        epCost: 2,
        speed: 3,
        sound: [
            { sound: sounds.combat.attacks.run, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.motorRev, delay: 250, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 300, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.05, 0.05] },
        ],
    },
    shred: {
        name: "Shred",
        attackFor: [weaponTypes.drill],
        level: 3,
        epCost: 2,
        damageMult: 0.5,
        armorDamageMult: 0.5,
        sound: [
            { sound: sounds.combat.attacks.motorRev, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 300, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.05, 0.05] },
        ],
    },
    drillGuard: {
        name: "Drill Guard",
        attackFor: [weaponTypes.drill],
        level: 4,
        epCost: 1,
        effect: [
            {
                effectGiven: statusEffects.counterReady,
                effectChance: 1,
                effectTime: 1,
                duringAttack: true,
                onSelf: true,
            },
        ],
        rollFor: statTypes.speed,
        // todo counter function and seting the weapon automatticly to the drill
        speicalFunction: () => {
            console.warn("guardingWith var not set", "attackWith not set to drill");
        },
        sound: [
            { sound: sounds.combat.attacks.drillIdle, variance: [0.05, 0.05] },
            { sound: sounds.interations.menu.equip, delay: 300 },
        ],
    },
    shredGuard: {
        name: "Shred Guard",
        attackFor: [weaponTypes.drill],
        level: 5,
        epCost: 4,
        effect: [
            {
                effectGiven: statusEffects.noDefend,
                effectChance: 1,
                effectTime: 2,
            },
            {
                effectGiven: statusEffects.armorCrunch,
                effectChance: 1,
                effectTime: 2,
            },
            {
                effectGiven: statusEffects.armorCrunch,
                effectChance: 0.5,
                effectTime: 2,
            },
        ],
        rollFor: statTypes.intelligence,
        sound: [
            { sound: sounds.combat.attacks.superMotorRev, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 400, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.05, 0.05] },
        ],
    },
    overBore: {
        name: "Over Bore",
        attackFor: [weaponTypes.drill],
        level: 6,
        epCost: 1,
        damageMult: 0.4,
        endAfterMiss: true,
        effect: [
            {
                effectGiven: statusEffects.armorCrunch,
                effectChance: 0.333,
                effectTime: 2,
            },
        ],
        durablity: 2,
        // prettier-ignore
        sound: [
            { sound: sounds.combat.attacks.superMotorRev, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 500, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.1, 0.1] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.25, 0.025] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.025, 0.025] },
        ],
    },
    pierceArmor: {
        name: "pierce armor",
        attackFor: [weaponTypes.drill],
        level: 7,
        epCost: 4,
        armorDamageMult: 0.8,
        sound: [
            { sound: sounds.combat.attacks.motorRev, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.stab, delay: 400, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.crunch, pitch: 0.5, delay: 200, variance: [0.05, 0.05] },
        ],
    },
    // Sword ---------------------------------------------------
    verticalSlash: {
        name: "Vertical Slash",
        attackFor: [weaponTypes.sword, weaponTypes.knife],
        level: 1,
        epCost: 2,
        damageMult: 1.15,
        sound: { sound: sounds.combat.attacks.lightSwing, variance: [0.05, 0.05] },
    },
    horizontalSlash: {
        name: "Horizontal Slash",
        attackFor: [weaponTypes.sword, weaponTypes.knife],
        level: 1,
        epCost: 2,
        accuracy: 1,
        sound: { sound: sounds.combat.attacks.lightSwing, variance: [0.05, 0.05] },
    },
    spinSlash: {
        name: "Spin Slash",
        attackFor: [weaponTypes.sword],
        level: 2,
        epCost: 4,
        aoiSize: "small",
        accuracy: 1,
        durablity: 2,
        sound: [
            { sound: sounds.combat.attacks.spin, variance: [0.22, 0.22] },
            { sound: sounds.combat.attacks.heavySwing, delay: 400, variance: [0.12, 0.12] },
        ],
    },
    jumpSlash: {
        name: "Jump Slash",
        attackFor: [weaponTypes.sword],
        level: 3,
        epCost: 4,
        accuracy: 1,
        damageMult: 1.2,
        sound: [
            { sound: sounds.interations.jump, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.lightSwing, delay: 200, variance: [0.05, 0.05] },
        ],
    },
    groundSmash: {
        name: "Ground Slash",
        attackFor: [weaponTypes.sword],
        level: 4,
        epCost: 4,
        damageMult: 1.5,
        selfDamage: 6,
        durablity: 6,
        effect: [
            {
                effectGiven: statusEffects.tired,
                effectChance: 0.3,
                effectTime: 2,
                onSelf: true,
            },
        ],
        sound: [
            { sound: sounds.combat.attacks.heavySwing, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.heavyBlunt, delay: 200, variance: [0.05, 0.05] },
        ],
    },
    dashslash: {
        name: "Dash Slash",
        attackFor: [weaponTypes.sword],
        level: 5,
        epCost: 2,
        speed: 4,
        sound: [
            { sound: sounds.combat.attacks.run, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.lightSwing, delay: 250, variance: [0.05, 0.05] },
        ],
    },
    doubleVerticalSlash: {
        name: "Double Vertical Slash",
        attackFor: [weaponTypes.sword],
        level: 6,
        epCost: 3,
        damageMult: 0.9,
        hits: 2,
        targets: 2,
        sound: { sound: sounds.combat.attacks.lightSwing, variance: [0.12, 0.12] },
    },
    doubleHorizontalSlash: {
        name: "Double Horizontal Slash",
        attackFor: [weaponTypes.sword],
        level: 6,
        epCost: 3,
        damageMult: 0.8,
        accuracy: 1,
        hits: 2,
        targets: 2,
        sound: { sound: sounds.combat.attacks.lightSwing, variance: [0.12, 0.12] },
    },
    meteorSlash: {
        name: "Meteor Slash",
        attackFor: [weaponTypes.sword],
        level: 7,
        epCost: 6,
        damageMult: 2.3,
        selfDamage: 20,
        durablity: 11,
        accuracy: 2,
        effect: [
            {
                effectGiven: statusEffects.brokenArm,
                effectChance: 0.5,
                effectTime: 5,
            },
            {
                effectGiven: statusEffects.brokenArm,
                effectChance: 0.5,
                effectTime: 5,
                onSelf: true,
            },
        ],
        sound: [
            { sound: sounds.combat.attacks.heavySwing, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.superHeavyBlunt, delay: 300, variance: [0.05, 0.05] },
        ],
    },
    // Knife ---------------------------------------------------
    // lv 1 horizontalSlash and verticalSlash
    knifeDashSlash: {
        name: "Dash Slash",
        attackFor: [weaponTypes.sword],
        level: 2,
        epCost: 2,
        speed: 5,
        sound: [
            { sound: sounds.combat.attacks.run, variance: [0.05, 0.05] },
            { sound: sounds.combat.attacks.stab, delay: 250, variance: [0.05, 0.05] },
        ],
    },
};
