/*
Battle logic. The display side lives in battle-display.js.

Everyone (team and enemies) acts in speed order, highest first.
Each turn: regain EP, effects count down, then pick an attack (Guard is a special attack) or (enemies) do a random move.
Action surging pays EP for one more attack in the same turn.

Rules that are not decided yet use stand-ins from battleRules, so they are easy to change later.
*/

/**
 * Numbers for the rules that are still stand-ins
 * @property {Number} hitTarget - an attack hits when d20 + modifers >= hitTarget + target evasion
 * @property {Number} epRegen - EP regained at the start of each of your turns
 * @property {Number} guardMult - damage multiplier while guarding
 * @property {Number} enemyTurnDelay - ms an enemy waits before acting, so you can see what happens
 * @property {Number} surgeCost - EP for the first action surge when the main hand has no actionSurge (item.js default)
 */
const battleRules = {
    hitTarget: 5,
    epRegen: 1,
    guardMult: 0.5,
    enemyTurnDelay: 700,
    surgeCost: 3,
};

/**
 * @typedef {Object} combatant - anyone fighting in the battle
 * @property {String} id - "team-0" or "enemy-2", matches data-combatant in the html
 * @property {String} name
 * @property {"team"|"enemy"} side
 * @property {gameState.persons.person|undefined} person - only for the team
 * @property {animals.animal|undefined} animal - only for enemies
 * @property {{hp: Number, maxhp: Number, ep: Number, maxep: Number}} values - for the team this IS person.values, so damage stays after the battle
 * @property {Object|undefined} stats - enemies only, rolled from the animal stat ranges (the team uses getTotalStats)
 * @property {activeEffect[]} activeEffects - for the team this IS person.activeEffects
 * @property {String} icon - item- class for the enemy art
 * @property {Boolean} defeated
 *
 * ----
 * @typedef {Object} activeEffect
 * @property {statusEffects.effect} effect
 * @property {String} key - the statusEffects key
 * @property {Number} stacks
 * @property {Number} turns - turns left, counts down at the start of the holder's turn
 */
let battle = {
    active: false,
    over: false,
    busy: false, // an enemy is acting, so ignore clicks
    combatants: [],
    turnQueue: [], // who still has to act this round
    current: undefined, // whose turn it is
    round: 0,
    log: [],
    pendingAction: undefined, // { attackKey, hand } waiting for a target to be clicked
    surgeCosts: [], // EP paid for each action surge this turn, so one can be taken back
    extraAttacks: 0, // attacks left over from surging
};

// Starting and ending ------------------------------------------------------------------------------------------------

/**
 * Just for testing: makes sure there is a team, heals it, then fights some rats
 */
function startTestBattle() {
    if (gameState.activeTeam.length === 0) testingFunction();

    for (let i = 0; i < gameState.activeTeam.length; i++) {
        const person = gameState.persons[gameState.activeTeam[i]];
        person.values.hp = person.values.maxhp;
        person.values.ep = person.values.maxep;
        person.activeEffects = [];
    }

    startBattle(["rat", "rat", "rat"]);
}

/**
 * @param {String[]} enemyKeys - animals keys like "rat", repeat a key for more of them
 */
function startBattle(enemyKeys) {
    // activeTeam is in card order, so team-0 is the first card
    const team = gameState.activeTeam.map((id) => gameState.persons[id]);
    if (team.length === 0) return console.warn("Can't start a battle with no team");

    battle = {
        active: true,
        over: false,
        busy: false,
        combatants: [],
        turnQueue: [],
        current: undefined,
        round: 0,
        log: [],
        pendingAction: undefined,
        surgeCosts: [],
        extraAttacks: 0,
    };

    for (let i = 0; i < team.length; i++) {
        const person = team[i];
        battle.combatants.push({
            id: `team-${i}`,
            name: person.personData.name,
            side: "team",
            person: person,
            values: person.values,
            activeEffects: person.activeEffects,
            defeated: person.values.hp <= 0,
        });
    }

    // Count each kind so duplicates get numbers ("Rat 1", "Rat 2")
    let enemyCounts = {};
    for (let i = 0; i < enemyKeys.length; i++) {
        enemyCounts[enemyKeys[i]] = (enemyCounts[enemyKeys[i]] ?? 0) + 1;
    }

    let enemyNumbers = {};
    for (let i = 0; i < enemyKeys.length; i++) {
        const key = enemyKeys[i];
        const animal = animals[key];
        if (!animal) {
            console.warn("Unknown animal", key);
            continue;
        }

        let name = animal.species.charAt(0).toUpperCase() + animal.species.slice(1);
        if (enemyCounts[key] > 1) {
            enemyNumbers[key] = (enemyNumbers[key] ?? 0) + 1;
            name = `${name} ${enemyNumbers[key]}`;
        }

        // Roll every stat in its range
        let stats = {};
        for (let x = 0; x < animal.stats.length; x++) {
            const animalStat = animal.stats[x];
            stats[getStatKey(animalStat.stat)] = randomInt(
                animalStat.range[0],
                animalStat.range[1],
            );
        }

        const maxhp = randomInt(animal.maxHp[0], animal.maxHp[1]);
        const maxep = stats.endurance ?? 1;

        // Use enemy art if it exists, otherwise the item art (rats only have item-rat for now)
        let icon = `item-${key}`;
        if (itemIcons.find((itemIcon) => itemIcon.cssClass === `item-enemy-${key}`)) {
            icon = `item-enemy-${key}`;
        }

        battle.combatants.push({
            id: `enemy-${i}`,
            name: name,
            side: "enemy",
            animal: animal,
            values: { hp: maxhp, maxhp: maxhp, ep: maxep, maxep: maxep },
            stats: stats,
            activeEffects: [],
            icon: icon,
            defeated: false,
        });
    }

    if (hasClass(".battle-screen", "hide")) toggleScreen("battle");

    buildBattleScreen();
    addBattleLog(`A battle starts against ${getSide("enemy").length} enemies!`);
    // finishTurn first, in case the team is already all knocked out
    finishTurn();
}

/** Clean up when leaving the battle screen */
function endBattle() {
    const team = getSide("team");

    // Guarding only means something during a battle
    for (let i = 0; i < team.length; i++) {
        removeEffect(team[i], "guarding");
    }

    battle.active = false;
    battle.pendingAction = undefined;
}

// Turns --------------------------------------------------------------------------------------------------------------

/** Everyone still standing, fastest first (the team wins ties) */
function getTurnOrder() {
    let order = [];
    // work out each speed once, getTotalStats is too slow to call on every sort comparison
    let speeds = new Map();
    for (let i = 0; i < battle.combatants.length; i++) {
        const combatant = battle.combatants[i];
        if (combatant.defeated) continue;

        order.push(combatant);
        speeds.set(combatant, getCombatStats(combatant).speed);
    }

    order.sort((a, b) => {
        const speedDifference = speeds.get(b) - speeds.get(a);
        if (speedDifference !== 0) return speedDifference;

        if (a.side === b.side) return 0;
        if (a.side === "team") return -1;
        return 1;
    });

    return order;
}

async function nextTurn() {
    if (battle.over || !battle.active) return;

    // find the next person who can still act, starting a new round when the queue runs out
    let next;
    while (!next) {
        if (battle.turnQueue.length === 0) {
            battle.round += 1;
            battle.turnQueue = getTurnOrder();
        }

        const candidate = battle.turnQueue.shift();
        if (!candidate.defeated) next = candidate;
    }

    battle.current = next;
    battle.pendingAction = undefined;
    battle.surgeCosts = [];
    battle.extraAttacks = 0;

    // Start of turn: regain EP and count down effects
    next.values.ep = Math.min(next.values.maxep, next.values.ep + battleRules.epRegen);

    for (let i = next.activeEffects.length - 1; i >= 0; i--) {
        next.activeEffects[i].turns -= 1;
        if (next.activeEffects[i].turns <= 0) next.activeEffects.splice(i, 1);
    }

    if (next.side === "team") {
        renderBattle();
        return;
    }

    battle.busy = true;
    renderBattle();

    // the battle could be left or restarted while waiting, so remember which one this is
    const thisBattle = battle;
    await new Promise((resolve) => setTimeout(resolve, battleRules.enemyTurnDelay));
    if (battle !== thisBattle || !battle.active) return;

    enemyTurn(next);
    battle.busy = false;
    finishTurn();
}

/** Check if someone won, otherwise go to the next turn */
function finishTurn() {
    const enemiesLeft = getSide("enemy").filter((enemy) => !enemy.defeated);
    const teamLeft = getSide("team").filter((member) => !member.defeated);

    if (enemiesLeft.length === 0) {
        battle.over = true;
        addBattleLog("You won the battle!");
        giveDrops(teamLeft[0]);
    } else if (teamLeft.length === 0) {
        battle.over = true;
        addBattleLog("Your team was defeated...");
    }

    if (battle.over) {
        battle.current = undefined;
        battle.turnQueue = [];
        renderBattle();
        return;
    }

    nextTurn();
}

/** Enemies pick a random move they can afford and hit a random team member */
function enemyTurn(enemy) {
    const moveList = enemy.animal.moveList;
    let affordable = [];
    for (let i = 0; i < moveList.length; i++) {
        if ((moveList[i].epCost ?? 0) <= enemy.values.ep) affordable.push(moveList[i]);
    }

    if (affordable.length === 0) {
        addBattleLog(`${enemy.name} is too tired to attack`);
        return;
    }

    const targets = getSide("team").filter((member) => !member.defeated);
    const target = targets[randomInt(0, targets.length - 1)];
    const attack = affordable[randomInt(0, affordable.length - 1)];

    useAttack(enemy, attack, target, "mainHand");
}

// Player actions -----------------------------------------------------------------------------------------------------

/**
 * Clicking an attack. Self targeting attacks happen right away, the rest wait for a target click.
 *
 * @param {combatant} member
 * @param {String} attackKey - attacks key
 * @param {"mainHand"|"offHand"|"special"} hand
 */
function chooseAttack(member, attackKey, hand) {
    if (!canAct(member)) return;

    const attack = attacks[attackKey];
    if ((attack.epCost ?? 0) > member.values.ep) {
        playSound(sounds.basic_sounds.error.smallInvalid);
        spawnTextBox([event.clientX, event.clientY], "Not enough EP", 1500);
        return;
    }

    // Clicking the same attack again cancels it
    const pending = battle.pendingAction;
    if (pending && pending.attackKey === attackKey && pending.hand === hand) {
        cancelTargeting();
        return;
    }

    if (attack.targetSelf) {
        useAttack(member, attack, member, hand);
        finishAction(member);
        return;
    }

    playSound(sounds.basic_sounds.select.select);
    battle.pendingAction = { attackKey, hand };
    renderBattle();
}

/** Clicking an enemy while an attack is waiting for a target */
function chooseTarget(target) {
    const pending = battle.pendingAction;
    if (!pending || !canAct(battle.current)) return;
    if (target.defeated || target.side !== "enemy") return;

    battle.pendingAction = undefined;
    const attacker = battle.current;
    useAttack(attacker, attacks[pending.attackKey], target, pending.hand);
    finishAction(attacker);
}

function cancelTargeting() {
    if (!battle.pendingAction) return;
    battle.pendingAction = undefined;
    playSound(sounds.basic_sounds.error.canceled);
    renderBattle();
}

/** After a team member attacks: keep their turn if a surge is ready, otherwise move on */
function finishAction(member) {
    const enemiesLeft = getSide("enemy").filter((enemy) => !enemy.defeated);

    if (battle.extraAttacks > 0 && !member.defeated && enemiesLeft.length > 0) {
        battle.extraAttacks -= 1;
        renderBattle();
        return;
    }

    // the turn can end with surges left (battle won or knocked out), those never happened so pay them back
    const refund = refundUnusedSurges(member);
    if (refund > 0) addBattleLog(`${member.name} got ${refund}EP back from unused surges`);

    finishTurn();
}

/** The Pass button: end the turn now, paying back surges that were not used */
function passTurn(member) {
    if (!canAct(member)) return;

    const refund = refundUnusedSurges(member);
    let refundText = "";
    if (refund > 0) refundText = ` and got ${refund}EP back from unused surges`;

    playSound(sounds.basic_sounds.select.select);
    addBattleLog(`${member.name} passed${refundText}`);
    finishTurn();
}

/**
 * Gives back the EP of every surge whose extra attack never happened
 *
 * @param {combatant} member
 * @returns {Number} EP given back
 */
function refundUnusedSurges(member) {
    let refund = 0;
    // unused surges are always the last ones, since the attacks use them up in order
    while (battle.extraAttacks > 0 && battle.surgeCosts.length > 0) {
        refund += battle.surgeCosts.pop();
        battle.extraAttacks -= 1;
    }

    member.values.ep += refund;
    return refund;
}

/** The Surge button: pay EP now for one more attack this turn */
function chooseSurge(member) {
    if (!canAct(member)) return;

    const cost = getSurgeCost(member);
    if (cost > member.values.ep) {
        playSound(sounds.basic_sounds.error.smallInvalid);
        spawnTextBox([event.clientX, event.clientY], "Not enough EP", 1500);
        return;
    }

    member.values.ep -= cost;
    battle.surgeCosts.push(cost);
    battle.extraAttacks += 1;

    playSound(sounds.basic_sounds.select.select);
    renderBattle();
}

/** Right clicking the Surge button: take back the last surge that has not been used and refund its EP */
function undoSurge(member) {
    if (!canAct(member)) return;

    // a surge whose attack already happened can't be taken back
    if (battle.extraAttacks === 0 || battle.surgeCosts.length === 0) {
        playSound(sounds.basic_sounds.error.smallInvalid);
        spawnTextBox([event.clientX, event.clientY], "No surge to take back", 1500);
        return;
    }

    const refund = battle.surgeCosts.pop();
    member.values.ep += refund;
    battle.extraAttacks -= 1;

    playSound(sounds.basic_sounds.error.canceled);
    renderBattle();
}

/**
 * EP for this member's next action surge.
 * The first costs the main hand's actionSurge, then each one adds the last two costs together (2, 3, 5, 8) like attacks.js says.
 *
 * @param {combatant} member
 * @returns {Number}
 */
function getSurgeCost(member) {
    // todo bloodLust makes surges free, but nothing gives it yet and it might need to be used up
    if (getEffect(member, "bloodLust")) return 0;

    let cost = getTotalStats(member.person).slots.mainHand?.actionSurge;
    if (!(cost > 0)) cost = battleRules.surgeCost;

    // surges only add up during your own turn
    let surgesUsed = 0;
    if (battle.current === member) surgesUsed = battle.surgeCosts.length;

    // starting the "one before" at cost - 1 makes 2 grow into 3, 5, 8
    let previousCost = cost - 1;
    for (let i = 0; i < surgesUsed; i++) {
        const nextCost = cost + previousCost;
        previousCost = cost;
        cost = nextCost;
    }

    return cost;
}

/** Can this team member do something right now? Shows why not if they can't */
function canAct(member) {
    if (battle.over || battle.busy || !battle.active) return false;

    if (battle.current !== member) {
        playSound(sounds.basic_sounds.error.smallInvalid);
        spawnTextBox([event.clientX, event.clientY], `It's not ${member.name}'s turn`, 1500);
        return false;
    }

    return true;
}

/**
 * Every attack a team member can use with a hand
 *
 * @param {combatant} member
 * @param {"mainHand"|"offHand"|"special"} hand
 * @returns {String[]} attacks keys
 */
function getAttackList(member, hand) {
    const person = member.person;
    const attackKeys = Object.keys(attacks);
    let list = [];

    if (hand === "special") {
        // everyone can guard, then special moves from the person, their abilities and their gear
        let specialAttacks = [attacks.guard, ...(person.personData.speicalMove ?? [])];

        const abilities = person.personData.ability ?? [];
        for (let i = 0; i < abilities.length; i++) {
            if (abilities[i].specialAttack) specialAttacks.push(abilities[i].specialAttack);
        }

        const slots = getTotalStats(person).slots;
        const slotKeys = Object.keys(slots);
        for (let i = 0; i < slotKeys.length; i++) {
            const itemSpecial = slots[slotKeys[i]].speicalAttack;
            // some are still placeholder functions (like the Rat Wand), skip those
            if (Array.isArray(itemSpecial)) specialAttacks.push(...itemSpecial);
        }

        for (let i = 0; i < specialAttacks.length; i++) {
            const key = attackKeys.find((attackKey) => attacks[attackKey] === specialAttacks[i]);
            if (key && !list.includes(key)) list.push(key);
        }
        return list;
    }

    // An empty hand falls back on the slot's weapon type (unarmed is gloves)
    const weapon = getTotalStats(person).slots[hand];
    const weaponType = weapon?.weaponType ?? equipSlots[hand].weaponType;
    const weaponTypeKey = Object.keys(weaponTypes).find((key) => weaponTypes[key] === weaponType);
    const weaponLevel = person.personData.statsWeapon[weaponTypeKey] ?? 0;

    for (let i = 0; i < attackKeys.length; i++) {
        const attack = attacks[attackKeys[i]];
        if (!attack.attackFor || !attack.attackFor.includes(weaponType)) continue;
        // todo check attack.requirements once those functions exist
        if ((attack.level ?? 0) > weaponLevel) continue;

        list.push(attackKeys[i]);
    }

    return list;
}

// Attacking ----------------------------------------------------------------------------------------------------------

/**
 * Everything needed to work out an attack's numbers, shared by useAttack and the attack inspector
 *
 * @param {combatant} attacker
 * @param {attacks.attack} attack
 * @param {"mainHand"|"offHand"|"special"} hand
 */
function getAttackNumbers(attacker, attack, hand) {
    const stats = getCombatStats(attacker);

    // The weapon in that hand (enemies and special attacks have none)
    let weapon = {};
    if (attacker.side === "team" && hand !== "special") {
        weapon = getTotalStats(attacker.person).slots[hand] ?? {};
    }

    let weaponType = weapon.weaponType;
    if (!weaponType && hand !== "special") weaponType = equipSlots[hand].weaponType; // unarmed
    if (!weaponType && attack.attackFor) weaponType = attack.attackFor[0];

    // rollFor beats the weapon type's stat
    let rollStat = attack.rollFor ?? weaponType?.attackBonus ?? statTypes.strength;
    const rollStatKey = getStatKey(rollStat);
    const modifer = getModifer(rollStatKey, stats[rollStatKey] ?? 0);

    // Base damage is the weapon's attack
    // todo unarmed and enemies use the raw roll stat as base damage until they get real numbers
    let baseDamage = weapon.attack ?? 0;
    if (baseDamage <= 0) baseDamage = stats[rollStatKey] ?? 1;

    let damageType = weapon.damageType ?? weaponType?.damageType;
    if (attack.damageType) damageType = attack.damageType[0];

    const damageTypeMult = damageType?.damageMult ?? 1;
    const atk = (baseDamage * (attack.damageMult ?? 1) + (attack.damage ?? 0)) * damageTypeMult;

    return {
        atk: atk,
        modifer: modifer,
        accuracy: modifer + (weapon.accuracy ?? 0) + (attack.accuracy ?? 0),
        crit: (weapon.crit ?? 0) + (attack.crit ?? 0),
        hits: attack.hits ?? 1,
        damageType: damageType,
        weaponType: weaponType,
    };
}

/**
 * Does the attack, logs what happened and gives effects
 *
 * @param {combatant} attacker
 * @param {attacks.attack} attack
 * @param {combatant} target
 * @param {"mainHand"|"offHand"|"special"} hand
 */
function useAttack(attacker, attack, target, hand) {
    attacker.values.ep -= attack.epCost ?? 0;

    // Self attacks (like Guard) only give effects
    if (attack.targetSelf) {
        addBattleLog(`${attacker.name} used ${attack.name}`);
        giveAttackEffects(attacker, attacker, attack, true);
        renderBattle();
        return;
    }

    const numbers = getAttackNumbers(attacker, attack, hand);
    const evasion = getCombatStats(target).evasion ?? 0;
    const defense = getCombatStats(target).defense ?? 0;

    // armorDamageMult ignores a part of the defense, armorDamage ignores a flat amount
    const armor = Math.max(
        0,
        defense * (1 - (attack.armorDamageMult ?? 0)) - (attack.armorDamage ?? 0),
    );

    let hitCount = 0;
    let totalDamage = 0;

    // Every hit gets its own rolls
    for (let i = 0; i < numbers.hits; i++) {
        if (target.defeated) break;

        // todo the accuracy roll is not decided yet, this is a stand-in
        const accuracyRoll = rollD20() + numbers.accuracy;
        if (accuracyRoll < battleRules.hitTarget + evasion) {
            // endAfterMiss attacks stop at the first miss
            if (attack.endAfterMiss) break;
            continue;
        }

        // attack damage formula from attacks.js: atk * ((roll * 0.03) + 0.7)
        const roll = rollD20() + numbers.modifer + numbers.crit;
        let damage = numbers.atk * (roll * 0.03 + 0.7) - armor;

        if (getEffect(target, "guarding")) damage *= battleRules.guardMult;

        // A hit always does at least 1
        damage = Math.max(1, Math.round(damage));

        hitCount += 1;
        totalDamage += damage;
        dealDamage(target, damage);
    }

    // Log what happened
    let hitText = "";
    if (numbers.hits > 1) hitText = ` (${hitCount}/${numbers.hits} hits)`;

    if (hitCount === 0) {
        addBattleLog(`${attacker.name} used ${attack.name} on ${target.name} => missed`);
    } else {
        addBattleLog(
            `${attacker.name} used ${attack.name} on ${target.name} => dealt ${totalDamage}HP${hitText}`,
        );
    }

    if (target.defeated) addBattleLog(`${target.name} was defeated!`);

    giveAttackEffects(attacker, target, attack, hitCount > 0);

    if (attack.selfDamage) {
        dealDamage(attacker, attack.selfDamage);
        addBattleLog(`${attacker.name} took ${attack.selfDamage}HP from recoil`);
        if (attacker.defeated) addBattleLog(`${attacker.name} was defeated!`);
    }

    // The weapon used wears down
    if (attacker.side === "team" && hand !== "special") {
        const weaponItem = attacker.person.equiped[hand];
        if (weaponItem)
            weaponItem.timesUsed = (weaponItem.timesUsed ?? 0) + (attack.durablity ?? 1);
    }

    renderBattle();
}

function dealDamage(target, damage) {
    target.values.hp = Math.max(0, target.values.hp - damage);
    if (target.values.hp <= 0) target.defeated = true;
}

/**
 * @param {Boolean} landed - effects on the target only happen when the attack hit
 */
function giveAttackEffects(attacker, target, attack, landed) {
    const effects = attack.effect ?? [];

    for (let i = 0; i < effects.length; i++) {
        const effect = effects[i];

        let receiver = target;
        if (effect.onSelf) receiver = attacker;
        if (receiver === target && !landed) continue;
        if (receiver.defeated) continue;

        if (Math.random() >= (effect.effectChance ?? 1)) continue;

        addEffect(receiver, effect.effectGiven, effect.effectTime ?? 1);
        addBattleLog(`${receiver.name} got ${effect.effectGiven.name}`);
    }
}

// Effects ------------------------------------------------------------------------------------------------------------

/** Adds a stack, or a new effect if they don't have it yet */
function addEffect(holder, effect, turns) {
    const key = Object.keys(statusEffects).find((effectKey) => statusEffects[effectKey] === effect);
    if (!key) return console.warn("Unknown effect", effect);

    const existing = getEffect(holder, key);
    if (existing) {
        existing.stacks += 1;
        existing.turns = Math.max(existing.turns, turns);
        return;
    }

    holder.activeEffects.push({ effect, key, stacks: 1, turns });
}

function getEffect(holder, key) {
    return holder.activeEffects.find((activeEffect) => activeEffect.key === key);
}

function removeEffect(holder, key) {
    const index = holder.activeEffects.findIndex((activeEffect) => activeEffect.key === key);
    if (index !== -1) holder.activeEffects.splice(index, 1);
}

// After the battle ---------------------------------------------------------------------------------------------------

/** Every defeated enemy rolls its item drops, they go to whoever is still standing */
function giveDrops(receiver) {
    if (!receiver) return;

    const enemies = getSide("enemy");
    let dropCounts = {};

    for (let i = 0; i < enemies.length; i++) {
        const itemDrops = enemies[i].animal.itemDrops ?? [];

        for (let x = 0; x < itemDrops.length; x++) {
            const itemDrop = itemDrops[x];
            if (Math.random() >= itemDrop.dropChance) continue;

            const amount = randomInt(itemDrop.amount[0], itemDrop.amount[1]);
            for (let z = 0; z < amount; z++) {
                // copy so every drop is its own item
                addItemToInventory(structuredClone(itemDrop.item), receiver.person.inventory);
            }

            const itemName = getItemData(itemDrop.item).name;
            dropCounts[itemName] = (dropCounts[itemName] ?? 0) + amount;
        }
    }

    const dropNames = Object.keys(dropCounts);
    if (dropNames.length === 0) return;

    let dropText = [];
    for (let i = 0; i < dropNames.length; i++) {
        dropText.push(`${dropCounts[dropNames[i]]} ${dropNames[i]}`);
    }
    addBattleLog(`${receiver.name} picked up ${dropText.join(", ")}`);
}

// Helpers ------------------------------------------------------------------------------------------------------------

/** Team stats come from getTotalStats (base + gear), enemies use their rolled stats */
function getCombatStats(combatant) {
    let stats;
    if (combatant.side === "team") {
        stats = getTotalStats(combatant.person).sum;
    } else {
        stats = combatant.stats;
    }

    return { speed: 0, defense: 0, evasion: 0, ...stats };
}

/** statTypes.strength -> "strength" */
function getStatKey(stat) {
    return Object.keys(statTypes).find((key) => statTypes[key] === stat);
}

/** The roll modifer from statTypes: (stat - baselevel) / levelPerBonus, rounded down */
function getModifer(statKey, amount) {
    const statType = statTypes[statKey];
    if (!statType) return 0;

    return Math.floor((amount - statType.baselevel) / statType.levelPerBonus);
}

function getSide(side) {
    return battle.combatants.filter((combatant) => combatant.side === side);
}

function getCombatant(id) {
    return battle.combatants.find((combatant) => combatant.id === id);
}

function rollD20() {
    return randomInt(1, 20);
}

/** Random whole number from min to max, both included */
function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function addBattleLog(text) {
    battle.log.push(text);
    renderBattleLog();
}
