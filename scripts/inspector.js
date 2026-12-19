/**
 * Item inspector. The layout lives in <template id="inspector-template"> in index.html,
 * this file only fills it in.
 */

const materialStats = ["density", "toughness", "hardness", "flexiblity", "sharpness"];
const weaponStats = ["attack", "defense", "accuracy", "crit", "actionSurge", "range", "speed"];
const placementNames = { 1: "small", 2: "normal", 3: "large", 4: "huge", 5: "colossal" };

/**
 * Opens a new inspector window
 *
 * @param {items.item} itemData - from getCraftedItem() or getInspectData()
 */
function inspectItem(itemData) {
    if (typeof itemData !== "object" || !itemData) {
        return console.warn("No item data to inspect", itemData);
    }

    // Duplicate the template
    const template = document.querySelector("#inspector-template");
    const inspector = template.content.firstElementChild.cloneNode(true);

    if (itemData.item) {
        inspector.dataset.inslot = itemData.item;
    } else {
        inspector.dataset.inslot = "";
    }
    inspector.querySelector(".drag-bar > option").onclick = () => inspector.remove();

    // Icon, name and description
    const iconData = getIcon(itemData);
    if (iconData) createItemIcon(iconData, inspector.querySelector(".inspector-name > item-group"));

    const nameElement = findSlot(inspector, "name");
    nameElement.textContent = itemData.name;

    const rarity = itemData.rarity;
    if (rarity) setDataColor(nameElement, `var(${rarity.CssColor})`);

    if (itemData.description) {
        findSlot(inspector, "description").textContent = itemData.description;
    }

    // Every section removes itself when the item has nothing to show in it
    fillBasicData(findSlot(inspector, "other"), itemData);
    fillMaterialData(findSlot(inspector, "material"), itemData.materialData);
    fillWeaponData(findSlot(inspector, "weapon"), itemData.weaponData);
    fillSocketData(findSlot(inspector, "socket"), itemData.socketData);
    fillEquipData(findSlot(inspector, "equip"), itemData);
    // Some food items in item.js keep foodData inside materialData
    fillFoodData(findSlot(inspector, "food"), itemData.foodData ?? itemData.materialData?.foodData);
    fillPlacementData(findSlot(inspector, "place"), itemData);
    fillComponents(findSlot(inspector, "components"), itemData.components);

    document.body.appendChild(inspector);
    makeDraggable(inspector, inspector.querySelector(".drag-bar"));

    // Put the new inspector on the top
    darkenOthers(".grab", inspector);
    inspector.onmousedown = (event) => darkenOthers(".grab", event.currentTarget);
}

// Sections ------------------------------------------------------------------------------------------------------------

function fillBasicData(section, itemData) {
    if (typeof itemData.weight === "number") {
        // get weight category
        const weightCategory = weightNames.find((x) => itemData.weight <= x.max);
        const weightName = findSlot(section, "weight name");

        findSlot(section, "weight").querySelector("span").textContent = round(itemData.weight, 2);
        weightName.textContent = weightCategory.name;
        setDataColor(weightName, weightCategory.color);
    } else {
        findSlot(section, "weight").remove();
        findSlot(section, "weight name").remove();
    }

    if (itemData.dye) {
        const dyeElement = findSlot(section, "dye");
        dyeElement.textContent = `Dyed with ${itemData.dye.name}`;
        dyeElement.classList.remove("hide");
    }

    const maxDurability = itemData.weaponData?.durablity;
    if (typeof maxDurability === "number") {
        // todo add remaining durblity to inspector
        findSlot(section, "current").textContent = round(itemData.durablity ?? maxDurability, 2);
        findSlot(section, "max").textContent = round(maxDurability, 2);
        findSlot(section, "durability name").textContent = durablityNames.find(
            (x) => maxDurability <= x.max,
        ).name;
    } else {
        findSlot(section, "durability").remove();
    }
}

function fillMaterialData(section, data) {
    // If there is no material data remove it
    if (!data) return section.remove();

    fillStatRow(findSlot(section, "amounts"), materialStats, data);
    fillLine(findSlot(section, "materialType"), data.materialType);
    fillDamageType(findSlot(section, "damageType"), data.damageType);

    const effects = data.effects ?? data.effect ?? [];
    fillEffectList(section.querySelector(".inspector-effectlist"), effects.map(makeEffect));
}

function fillWeaponData(section, data) {
    // If there is no weapon data remove it
    if (!data) return section.remove();

    fillLine(findSlot(section, "weaponType"), data.weaponType?.name);
    fillDamageType(findSlot(section, "damageType"), data.damageType);

    // Most plain materials only have a weaponType, so they don't get an empty table
    if (weaponStats.some((stat) => data[stat] !== undefined)) {
        fillStatRow(findSlot(section, "amounts"), weaponStats, data);
    } else {
        section.querySelector("table").remove();
    }

    // onHit and effects are shown in the same list
    const effectEntries = (data.effects ?? data.effect ?? []).map(makeEffect);
    if (data.onHitName) {
        const onHitEntry = makeElement("div", "border-super-thin", "On hit: ");
        onHitEntry.appendChild(makeHighlight(data.onHitName));
        effectEntries.unshift(onHitEntry);
    }
    fillEffectList(section.querySelector(".inspector-effectlist"), effectEntries);
}

function fillSocketData(section, socketData) {
    // If there is no socket data remove it
    if (!socketData) return section.remove();

    // item.js writes statChange as one object
    let statChanges = socketData.statChange ?? [];
    if (!Array.isArray(statChanges)) statChanges = [statChanges];

    // filter(Boolean) so a typo'd trigger (undefined) can't crash the whole inspector
    let activation;
    if (socketData.socketUsageType) {
        activation = socketData.socketUsageType.filter(Boolean).map(toReadable).join(", ");
    }

    let duration;
    if (socketData.socketTime !== undefined) {
        duration = `${socketData.socketTime} ${getTurnWord(socketData.socketTime)}`;
    }

    // Rows with an undefined value are skipped by fillRows, so only "true" gets a word
    let cancelable;
    if (socketData.cancelable) cancelable = "yes";

    let costsEp;
    if (socketData.actionCost) costsEp = "yes";

    const rows = [
        ["Prefix", socketData.prefix],
        ["Activates on", activation],
        ["Only in", socketData.where],
        ["Uses", socketData.socketUses],
        ["Duration", duration],
        ["Cancelable", cancelable],
        ["Damage type", socketData.damageType?.name, socketData.damageType?.CssColor],
        ["Attack bonus", socketData.attack],
        ["Accuracy bonus", socketData.accuracy],
        ["Defense bonus", socketData.defense],
        ["Instant action", socketData.instantAction],
        ["Action costs EP", costsEp],
    ];

    for (let i = 0; i < statChanges.length; i++) {
        const statName = statChanges[i].stat?.name ?? "???";
        rows.push([`${statName} change`, statChanges[i].amount]);
    }

    fillRows(section, rows);

    // Unlike other effects, a socket has no condition or chance to show, so the only
    // thing that tells them apart is who gets the effect
    const socketEffects = socketData.effects ?? socketData.effect ?? [];
    const effectEntries = socketEffects.map(makeEffect);

    for (let i = 0; i < socketEffects.length; i++) {
        if (socketEffects[i].onSelf) {
            effectEntries[i].append(" to self");
        } else {
            effectEntries[i].append(" to target");
        }
    }

    addEffectList(section, "Socket Effects:", effectEntries);
}

function fillEquipData(section, itemData) {
    const rows = [];
    if (itemData.equipSlot) rows.push(["Slot", itemData.equipSlot.name]);
    if (itemData.storageCapacity) rows.push(["Storage capacity", itemData.storageCapacity]);
    fillRows(section, rows);
}

function fillFoodData(section, data) {
    if (!data) return section.remove();

    // todo these look backwards, a negative change is green and a positive one is red
    let hpColor = "--bad";
    if (data.hpChange < 0) hpColor = "--good";

    let epColor = "--bad";
    if (data.epAmount < 0) epColor = "--good";

    const rows = [
        ["Food type", data.foodType?.name, data.foodType?.CssColor],
        ["Max uses", data.maxUses ?? 1],
        ["HP change", data.hpChange, hpColor],
        ["EP change", data.epAmount, epColor],
        ["Prefix", data.prefix?.name],
    ];

    fillRows(section, rows);

    const effects = data.effects ?? data.effect ?? [];
    addEffectList(section, "Food Effects:", effects.map(makeEffect));
}

function fillPlacementData(section, itemData) {
    const rows = [];
    if (itemData.placementSize) rows.push(["Size", placementNames[itemData.placementSize]]);
    if (itemData.preferWater) rows.push(["Prefers water", "yes"]);
    fillRows(section, rows);
}

function fillComponents(section, components) {
    if (!components?.craftedModules?.length) return section.remove();

    const craftedModules = components.craftedModules;

    for (let i = 0; i < craftedModules.length; i++) {
        const { module, part, materials } = craftedModules[i];

        const componentBox = makeElement("div", "inspector-component");
        componentBox.appendChild(
            makeElement("summary", "header-text pointer", `${part.partName} => ${module.name}`),
        );

        // Materials are stored once per unit used, so count the repeats
        const materialCounts = new Map();
        for (let x = 0; x < materials.length; x++) {
            // Hand written templates can be a plain string
            let entry = materials[x];
            if (typeof entry === "string") entry = { item: entry };

            const countKey = `${entry.item}:${entry.craftedItemID}`;
            if (!materialCounts.has(countKey)) materialCounts.set(countKey, { entry, count: 0 });
            materialCounts.get(countKey).count++;
        }

        const countedMaterials = Array.from(materialCounts.values());
        for (let x = 0; x < countedMaterials.length; x++) {
            const { entry, count } = countedMaterials[x];

            const materialRow = makeElement("div", "inspector-material");
            const icons = document.createElement("item-group");

            // Templates can name an item that doesn't exist, it still gets a row
            let materialData;
            if (items[entry.item]) materialData = getInspectData(entry);

            const iconData = materialData && getIcon(materialData);
            if (iconData) createItemIcon(iconData, icons);

            const materialName = materialData?.name ?? entry.item;
            materialRow.append(icons, makeElement("span", "", `${count}x ${materialName}`));
            componentBox.appendChild(materialRow);
        }

        section.querySelector(".divide").before(componentBox);
    }
}

// Helpers -------------------------------------------------------------------------------------------------------------

/** Finds the element with that data-slot inside the inspector or one of its sections */
function findSlot(parent, slotName) {
    return parent.querySelector(`[data-slot="${slotName}"]`);
}

/**
 * Colors come from item data (rarity, damage type...), so the script only says which
 * color to use and style.css does the coloring.
 *
 * @param {HTMLElement} element
 * @param {String} cssColor - a css color, like "var(--basic-color)"
 */
function setDataColor(element, cssColor) {
    element.classList.add("data-color");
    element.style.setProperty("--data-color", cssColor);
}

/** Fill the <span> of a "Label:<span></span>" line, or remove the line */
function fillLine(element, value) {
    if (value === undefined) return element.remove();
    element.querySelector("span").textContent = value;
}

function fillDamageType(element, damageType) {
    if (!damageType) return element.remove();
    setDataColor(element, `var(${damageType.CssColor})`);
    element.querySelector("span").textContent = damageType.name;
}

/** Adds one <td> per stat to a table row */
function fillStatRow(row, stats, data) {
    for (let i = 0; i < stats.length; i++) {
        const stat = stats[i];
        let value = data[stat];

        if (value !== undefined && stat === "range") {
            // Range is stored as a number but shown as a name, clamped so an odd value can't fall off the list
            const rangeIndex = Math.min(Math.max(Math.round(value), 0), rangeNames.length - 1);
            value = rangeNames[rangeIndex];
        } else if (typeof value === "number") {
            value = round(value, 2);
        }

        // "-" keeps the columns lined up with the header when a stat is missing
        const cell = makeElement("td", "", value ?? "-");
        cell.title = stat;
        row.appendChild(cell);
    }
}

/** "Label: value" lines for the simple sections, removes the section if there are none */
function fillRows(section, rows) {
    const usedRows = rows.filter(([, value]) => value !== undefined);
    if (usedRows.length === 0) return section.remove();

    for (let i = 0; i < usedRows.length; i++) {
        const [label, value, color] = usedRows[i];

        const line = makeElement("div", "", `${label}: `);
        const valueSpan = makeElement("span", "", value);
        if (color) setDataColor(valueSpan, `var(${color})`);

        line.appendChild(valueSpan);
        section.querySelector(".divide").before(line);
    }
}

/** "Give Effect X for N turns when Y" */
function makeEffect(effect) {
    const effectBox = makeElement("div", "border-super-thin", "Give Effect ");
    effectBox.appendChild(makeHighlight(effect.effectGiven?.name ?? "???"));

    const time = effect.effectTime;
    if (time !== undefined) {
        effectBox.append(" for ", makeHighlight(time), ` ${getTurnWord(time)}`);
    }

    // filter(Boolean) is there so a typo'd trigger (undefined) in the data can't
    // crash the whole inspector
    const conditions = (effect.effectCondition ?? []).filter(Boolean).map(toReadable);
    if (conditions.length) {
        const uniqueConditions = Array.from(new Set(conditions));
        effectBox.append(" when ", makeHighlight(uniqueConditions.join(", ")));
    }

    if (effect.effectChance !== undefined) {
        const chanceText = `${round(effect.effectChance * 100, 1)}%`;
        effectBox.append(" with ", makeHighlight(chanceText), " chance");
    }

    return effectBox;
}

/** "dealDamage" -> "deal damage" */
function toReadable(camelCaseText) {
    return camelCaseText.replace(/([A-Z])/g, " $1").toLowerCase();
}

function getTurnWord(count) {
    if (count === 1) return "turn";
    return "turns";
}

/**
 * Adds a titled list of effects to the bottom of a section. Sections without an
 * effect list in the template (food, socket) use this.
 *
 * @param {HTMLElement[]} entries - already made with makeEffect()
 */
function addEffectList(section, title, entries) {
    if (entries.length === 0) return;

    const effectList = makeElement("div", "inspector-effectlist tiny-text");
    effectList.appendChild(makeElement("span", "header-text small-text", title));
    effectList.append(...entries);
    section.querySelector(".divide").before(effectList);
}

/** Puts the entries under the list's header, or removes the whole list */
function fillEffectList(list, entries) {
    if (entries.length === 0) return list.remove();
    list.append(...entries);
}
