/*
Everything the battle screen shows. The rules live in battle.js.

The cards are built once when a battle starts (buildBattleScreen),
then renderBattle updates the numbers and classes after every action.
Every element about a fighter has data-combatant="team-0" / "enemy-2",
so hovering one can highlight all of them (card, stage art and timeline).
*/

const handNames = { mainHand: "Main hand", offHand: "Off hand", special: "Special" };

// Building -----------------------------------------------------------------------------------------------------------

function buildBattleScreen() {
    const enemyToolbar = document.querySelector("#enemy-battle-toolbar");
    const stage = document.querySelector("#battle-stage");
    clearDiv(enemyToolbar);
    clearDiv(stage);

    const enemies = getSide("enemy");
    for (let i = 0; i < enemies.length; i++) {
        const enemy = enemies[i];

        const card = document.querySelector("#enemy-data-template").content.firstElementChild.cloneNode(true);
        card.dataset.combatant = enemy.id;
        findSlot(card, "name").textContent = enemy.name;
        modifyClass(card.querySelector("item-icon"), enemy.icon, "add");
        enemyToolbar.appendChild(card);

        const stageIcon = makeElement("item-icon", `${enemy.icon} fit-svg-H`);
        stageIcon.dataset.combatant = enemy.id;
        stage.appendChild(stageIcon);
    }

    const team = getSide("team");
    const cards = document.querySelectorAll("#player-battle-toolbar > .battle-selection");
    for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        clearDiv(card);
        delete card.dataset.combatant;

        const member = team[i];
        if (!member) continue;

        card.append(document.querySelector("#battle-selection-template").content.cloneNode(true));
        card.dataset.combatant = member.id;
        card.dataset.panel = "attack";
        findSlot(card, "name").textContent = member.name.toUpperCase();
    }

    renderBattle();
}

/**
 * Rebuilds a team member's attack list, keeping open sections open
 *
 * @param {HTMLElement} card - .battle-selection
 * @param {combatant} member
 */
function buildAttackOptions(card, member) {
    const options = card.querySelector(".attack-options");

    // Remember which sections were open, main hand starts open
    let openHands = ["mainHand"];
    if (options.children.length > 0) {
        openHands = Array.from(options.querySelectorAll("details[open]")).map((details) => details.dataset.slot);
    }
    clearDiv(options);

    const hands = Object.keys(handNames);
    for (let i = 0; i < hands.length; i++) {
        const hand = hands[i];
        const section = document.querySelector("#attack-section-template").content.firstElementChild.cloneNode(true);
        section.dataset.slot = hand;
        section.open = openHands.includes(hand);
        findSlot(section, "hand").textContent = handNames[hand];

        // Icon of the held weapon, empty hands and special attacks have none
        const itemGroup = section.querySelector("summary > item-group");
        const heldItem = member.person.equiped[hand];
        if (hand !== "special" && heldItem) {
            createItemIcon(getIcon(heldItem), itemGroup);
        } else {
            itemGroup.remove();
        }

        const attackKeys = getAttackList(member, hand);
        if (attackKeys.length === 0) {
            section.appendChild(makeElement("div", "", "No attacks"));
        }

        for (let x = 0; x < attackKeys.length; x++) {
            const attack = attacks[attackKeys[x]];
            const epCost = attack.epCost ?? 0;
            const row = document.querySelector("#attack-row-template").content.firstElementChild.cloneNode(true);
            row.dataset.attack = attackKeys[x];
            row.dataset.hand = hand;

            const costElement = findSlot(row, "cost");
            costElement.textContent = `EP:${epCost}`;
            if (epCost > member.values.ep) modifyClass(costElement, "bad", "add");

            findSlot(row, "name").textContent = attack.name;

            // the attack waiting for a target
            const pending = battle.pendingAction;
            if (battle.current === member && pending?.attackKey === attackKeys[x] && pending.hand === hand) {
                modifyClass(row, "selected", "add");
            }

            section.appendChild(row);
        }

        options.appendChild(section);
    }
}

/**
 * Switch what a team member's options area shows
 *
 * @param {HTMLElement} card - .battle-selection
 * @param {"attack"|"items"} panel
 */
function setBattlePanel(card, panel) {
    const member = getCombatant(card.dataset.combatant);
    card.dataset.panel = panel;

    const attackOptions = card.querySelector(".attack-options");
    const inventory = card.querySelector(".battle-inventory");

    // Rebuilt when shown, so equipping something from the inventory shows up
    if (panel === "items") {
        modifyClass(attackOptions, "hide", "add");
        modifyClass(inventory, "hide", "remove");
        fillInventory(inventory, member.person.inventory, member.person);
    } else {
        modifyClass(inventory, "hide", "add");
        modifyClass(attackOptions, "hide", "remove");
        buildAttackOptions(card, member);
    }

    modifyClass(card.querySelectorAll("[data-nav]"), "selected", "remove");
    modifyClass(card.querySelector(`[data-nav="${panel}"]`), "selected", "add");
}

// Updating -----------------------------------------------------------------------------------------------------------

/** Updates every number, highlight and the timeline */
function renderBattle() {
    const screen = document.querySelector(".battle-screen");
    if (battle.pendingAction) {
        modifyClass(screen, "targeting", "add");
    } else {
        modifyClass(screen, "targeting", "remove");
    }

    if (battle.busy) {
        modifyClass(screen, "battle-busy", "add");
    } else {
        modifyClass(screen, "battle-busy", "remove");
    }

    // only the current combatant gets the acting outline, added in the loop below
    modifyClass(screen.querySelectorAll(".acting"), "acting", "remove");

    for (let i = 0; i < battle.combatants.length; i++) {
        const combatant = battle.combatants[i];
        const elements = screen.querySelectorAll(`[data-combatant="${combatant.id}"]`);

        // removed too, since team cards are reused by the next battle
        if (combatant.defeated) {
            modifyClass(elements, "defeated", "add");
        } else {
            modifyClass(elements, "defeated", "remove");
        }

        if (battle.current === combatant) modifyClass(elements, "acting", "add");

        // the card is the one with the hp and ep in it
        const card = screen.querySelector(
            `.enemy-data[data-combatant="${combatant.id}"], .battle-selection[data-combatant="${combatant.id}"]`,
        );
        if (!card) continue;

        fillBattleValue(findSlot(card, "hp"), combatant.values.hp, combatant.values.maxhp);
        fillBattleValue(findSlot(card, "ep"), combatant.values.ep, combatant.values.maxep);
        fillEffectIcons(findSlot(card, "effects"), combatant.activeEffects);

        if (combatant.side !== "team") continue;

        if (card.dataset.panel === "attack") buildAttackOptions(card, combatant);

        const surgeCost = getSurgeCost(combatant);
        const surgeCostElement = findSlot(card, "surgeCost");
        surgeCostElement.textContent = `EP:${surgeCost}`;
        if (surgeCost > combatant.values.ep) {
            modifyClass(surgeCostElement, "bad", "add");
        } else {
            modifyClass(surgeCostElement, "bad", "remove");
        }
    }

    renderTimeline();
}

/** "Hp: 2/12" colored the same way as the status screen */
function fillBattleValue(element, current, max) {
    findSlot(element, "current").textContent = current;
    findSlot(element, "max").textContent = max;

    modifyClass(element, "good-text mid-text bad-text", "remove");
    if (current >= max) {
        modifyClass(element, "good-text", "add");
    } else if (current <= max * 0.1) {
        modifyClass(element, "bad-text", "add");
    } else if (current <= max * 0.5) {
        modifyClass(element, "mid-text", "add");
    }
}

/** Effect icons with a hover text, data-short is shown until the effect has art */
function fillEffectIcons(container, activeEffects) {
    clearDiv(container);

    for (let i = 0; i < activeEffects.length; i++) {
        const activeEffect = activeEffects[i];
        const icon = makeElement("item-icon", `item-effect-${activeEffect.key} battle-effect`);
        icon.dataset.short = activeEffect.effect.name.slice(0, 2);

        let stackWord = "stacks";
        if (activeEffect.stacks === 1) stackWord = "stack";
        const text = `${activeEffect.stacks} ${stackWord} of ${activeEffect.effect.name} for ${activeEffect.turns} ${getTurnWord(activeEffect.turns)}`;
        icon.addEventListener("mouseenter", () => spawnRepeatingTextBox(icon, text));

        container.appendChild(icon);
    }
}

/** Who acts next: one turn for everyone still standing, starting with whoever is acting now */
function renderTimeline() {
    const timeline = document.querySelector("#turn-timeline");
    clearDiv(timeline);
    if (battle.over || !battle.current) return;

    const upcoming = [battle.current];
    // each surge (or any other extra turn) shows as another turn right after this one
    for (let i = 0; i < battle.extraAttacks; i++) {
        upcoming.push(battle.current);
    }

    for (let i = 0; i < battle.turnQueue.length; i++) {
        if (!battle.turnQueue[i].defeated) upcoming.push(battle.turnQueue[i]);
    }

    // whoever already went this round goes again next round, in speed order
    const roundOrder = getTurnOrder();
    for (let i = 0; i < roundOrder.length; i++) {
        if (!upcoming.includes(roundOrder[i])) upcoming.push(roundOrder[i]);
    }

    for (let i = 0; i < upcoming.length; i++) {
        const combatant = upcoming[i];
        const turn = makeElement("item-group", "turn center-text fit-svg-H");
        turn.dataset.combatant = combatant.id;

        if (combatant.side === "enemy") {
            modifyClass(turn, "blue-bubble", "add");
            turn.appendChild(makeElement("item-icon", combatant.icon));
        } else {
            // the team has no art yet, so show the start of their name
            modifyClass(turn, "green-bubble header-text", "add");
            turn.textContent = combatant.name.slice(0, 2);
        }

        // the cells right after the current turn are its surge turns
        let tooltip = combatant.name;
        if (i > 0 && i <= battle.extraAttacks) {
            modifyClass(turn, "extra-turn", "add");
            tooltip = `${combatant.name} (extra turn)`;
        }

        turn.addEventListener("mouseenter", () => spawnRepeatingTextBox(turn, tooltip));
        timeline.appendChild(turn);
    }
}

function renderBattleLog() {
    const latest = battle.log[battle.log.length - 1] ?? "";
    document.querySelector("#battle-log > span").textContent = latest;

    const logWindow = document.querySelector("#battle-log-window");
    if (!logWindow) return;

    const list = logWindow.querySelector(".battle-window-body");
    clearDiv(list);
    for (let i = 0; i < battle.log.length; i++) {
        list.appendChild(makeElement("div", "battle-log-line", battle.log[i]));
    }
    list.scrollTop = list.scrollHeight;
}

// Windows ------------------------------------------------------------------------------------------------------------

/**
 * A draggable window like the item inspector
 *
 * @param {String} title
 * @returns {{windowEl: HTMLElement, body: HTMLElement}}
 */
function openBattleWindow(title) {
    const windowEl = document.querySelector("#battle-window-template").content.firstElementChild.cloneNode(true);
    windowEl.querySelector(".drag-bar > option").onclick = () => windowEl.remove();
    findSlot(windowEl, "title").textContent = title;

    document.body.appendChild(windowEl);
    makeDraggable(windowEl, windowEl.querySelector(".drag-bar"));
    darkenOthers(".grab", windowEl);
    windowEl.onmousedown = (event) => darkenOthers(".grab", event.currentTarget);

    return { windowEl, body: windowEl.querySelector(".battle-window-body") };
}

/** "Label: value" line in a battle window */
function addInfoRow(body, label, value, valueClass) {
    const row = makeElement("div", "battle-info-row", `${label}: `);
    row.appendChild(makeElement("span", valueClass ?? "mid-text header-text", value));
    body.appendChild(row);
    return row;
}

function openBattleLog() {
    const existing = document.querySelector("#battle-log-window");
    if (existing) {
        darkenOthers(".grab", existing);
        return;
    }

    const { windowEl } = openBattleWindow("Battle Log");
    windowEl.id = "battle-log-window";
    renderBattleLog();
}

/** Inspect a team member or enemy */
function inspectCombatant(combatant) {
    const { body } = openBattleWindow(combatant.name);

    if (combatant.animal?.description) {
        body.appendChild(makeElement("p", "micro-text", combatant.animal.description));
    }

    addInfoRow(body, "HP", `${combatant.values.hp}/${combatant.values.maxhp}`, "bad-text header-text");
    addInfoRow(body, "EP", `${combatant.values.ep}/${combatant.values.maxep}`);

    // Stats (team stats include their gear)
    body.appendChild(makeElement("span", "header-text small-text", "Stats:"));
    const table = makeElement("table", "border-table border-super-thin battle-stat-table");
    const stats = getCombatStats(combatant);
    const statKeys = Object.keys(stats);
    for (let i = 0; i < statKeys.length; i++) {
        if (typeof stats[statKeys[i]] !== "number" || stats[statKeys[i]] === 0) continue;

        const row = makeElement("tr");
        row.append(makeElement("td", "", toReadable(statKeys[i])), makeElement("td", "", stats[statKeys[i]]));
        table.appendChild(row);
    }
    body.appendChild(table);

    if (combatant.side === "team") {
        body.appendChild(makeElement("span", "header-text small-text", "Equipment:"));
        const equipedSlots = Object.keys(combatant.person.equiped);
        if (equipedSlots.length === 0) body.appendChild(makeElement("div", "", "Nothing"));

        for (let i = 0; i < equipedSlots.length; i++) {
            const item = combatant.person.equiped[equipedSlots[i]];
            const row = addInfoRow(body, equipSlots[equipedSlots[i]]?.name ?? equipedSlots[i], getItemData(item).name);
            modifyClass(row, "pointer very-hover-light", "add");
            row.onclick = () => inspectItem(getItemData(item));
        }
    } else {
        const moveNames = combatant.animal.moveList.map((attack) => attack.name);
        addInfoRow(body, "Moves", moveNames.join(", "));
    }

    body.appendChild(makeElement("span", "header-text small-text", "Effects:"));
    if (combatant.activeEffects.length === 0) body.appendChild(makeElement("div", "", "None"));
    for (let i = 0; i < combatant.activeEffects.length; i++) {
        const activeEffect = combatant.activeEffects[i];
        addInfoRow(
            body,
            activeEffect.effect.name,
            `${activeEffect.stacks}x for ${activeEffect.turns} ${getTurnWord(activeEffect.turns)}`,
        );
    }
}

/** Inspect an attack with the member's current loadout */
function inspectAttack(member, attackKey, hand) {
    const attack = attacks[attackKey];
    const numbers = getAttackNumbers(member, attack, hand);
    const { body } = openBattleWindow(attack.name);

    if (attack.description) body.appendChild(makeElement("p", "micro-text", attack.description));

    let weaponName = "Unarmed";
    const heldItem = member.person.equiped[hand];
    if (hand === "special") {
        weaponName = "None";
    } else if (heldItem) {
        weaponName = getItemData(heldItem).name;
    }

    addInfoRow(body, "EP cost", attack.epCost ?? 0);
    addInfoRow(body, "Weapon", weaponName);
    if (numbers.weaponType) addInfoRow(body, "Weapon type", numbers.weaponType.name);

    if (attack.targetSelf) {
        addInfoRow(body, "Target", "Self");
    } else {
        // Damage per hit from the worst to the best roll, before the target's armor
        const lowRoll = 1 + numbers.modifer + numbers.crit;
        const highRoll = 20 + numbers.modifer + numbers.crit;
        const lowDamage = Math.max(1, Math.round(numbers.atk * (lowRoll * 0.03 + 0.7)));
        const highDamage = Math.max(1, Math.round(numbers.atk * (highRoll * 0.03 + 0.7)));

        addInfoRow(body, "Damage per hit", `${lowDamage}-${highDamage}`, "bad-text header-text");
        addInfoRow(body, "Hits", numbers.hits);

        if (numbers.damageType) {
            const damageRow = addInfoRow(body, "Damage type", numbers.damageType.name);
            setDataColor(damageRow.querySelector("span"), `var(${numbers.damageType.CssColor})`);
        }

        addInfoRow(body, "Accuracy bonus", formatBonus(numbers.accuracy));
        addInfoRow(body, "Crit bonus", formatBonus(numbers.crit));
        addInfoRow(body, "Roll modifer", formatBonus(numbers.modifer));
        if (attack.armorDamage || attack.armorDamageMult) {
            addInfoRow(body, "Armor ignored", `${round((attack.armorDamageMult ?? 0) * 100, 1)}% + ${attack.armorDamage ?? 0}`);
        }
    }

    addInfoRow(body, "Speed", attack.speed ?? 3);
    if (attack.selfDamage) addInfoRow(body, "Self damage", attack.selfDamage, "bad-text header-text");
    if (hand !== "special") addInfoRow(body, "Durability used", attack.durablity ?? 1);

    const effects = attack.effect ?? [];
    if (effects.length > 0) {
        const effectList = makeElement("div", "inspector-effectlist tiny-text");
        effectList.appendChild(makeElement("span", "header-text small-text", "Effects:"));
        for (let i = 0; i < effects.length; i++) {
            const effectBox = makeEffect(effects[i]);
            if (effects[i].onSelf) effectBox.append(" (on self)");
            effectList.appendChild(effectBox);
        }
        body.appendChild(effectList);
    }
}

/** 2 -> "+2", -1 -> "-1" */
function formatBonus(number) {
    if (number >= 0) return `+${number}`;
    return `${number}`;
}

// Clicking and hovering ----------------------------------------------------------------------------------------------

document.addEventListener("DOMContentLoaded", () => {
    const screen = document.querySelector(".battle-screen");

    screen.addEventListener("click", (event) => {
        if (!battle.active) return;

        const card = event.target.closest(".battle-selection");
        const member = getCombatant(card?.dataset.combatant);

        // Attack / Items / Surge / Pass / Inspect
        const navButton = event.target.closest("[data-nav]");
        if (navButton && member) {
            const nav = navButton.dataset.nav;
            if (nav === "surge") {
                chooseSurge(member);
            } else if (nav === "pass") {
                passTurn(member);
            } else if (nav === "inspect") {
                inspectCombatant(member);
            } else {
                setBattlePanel(card, nav);
            }
            return;
        }

        const attackRow = event.target.closest("[data-attack]");
        if (attackRow && member) {
            chooseAttack(member, attackRow.dataset.attack, attackRow.dataset.hand);
            return;
        }

        // Picking a target on the stage or the enemy toolbar
        const target = event.target.closest('[data-combatant^="enemy"]');
        if (target && battle.pendingAction) chooseTarget(getCombatant(target.dataset.combatant));
    });

    screen.addEventListener("contextmenu", (event) => {
        if (!battle.active) return;

        const card = event.target.closest(".battle-selection");
        const member = getCombatant(card?.dataset.combatant);

        const attackRow = event.target.closest("[data-attack]");
        if (attackRow && member) {
            event.preventDefault();
            inspectAttack(member, attackRow.dataset.attack, attackRow.dataset.hand);
            return;
        }

        if (event.target.closest('[data-nav="surge"]') && member) {
            event.preventDefault();
            undoSurge(member);
            return;
        }

        // The inventory has its own right click menu
        if (event.target.closest(".battle-inventory")) return;

        if (battle.pendingAction) {
            event.preventDefault();
            cancelTargeting();
            return;
        }

        const enemy = event.target.closest('[data-combatant^="enemy"]');
        if (enemy) {
            event.preventDefault();
            inspectCombatant(getCombatant(enemy.dataset.combatant));
        }
    });

    // Hovering a fighter anywhere highlights them everywhere
    let hoveredId;
    function setHovered(id) {
        if (id === hoveredId) return;
        if (hoveredId) modifyClass(screen.querySelectorAll(`[data-combatant="${hoveredId}"]`), "hovered", "remove");
        hoveredId = id;
        if (hoveredId) modifyClass(screen.querySelectorAll(`[data-combatant="${hoveredId}"]`), "hovered", "add");
    }

    screen.addEventListener("mouseover", (event) => {
        const element = event.target.closest("[data-combatant]");
        if (element) {
            setHovered(element.dataset.combatant);
        } else {
            setHovered(undefined);
        }
    });
    screen.addEventListener("mouseleave", () => setHovered(undefined));

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") cancelTargeting();
    });
});
