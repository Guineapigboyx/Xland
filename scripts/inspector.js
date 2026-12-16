/**
 * Item inspector. The layout lives in <template id="inspector-template"> in index.html,
 */

const materialStats = ["density", "toughness", "hardness", "flexiblity", "sharpness"];
const weaponStats = ["attack", "defense", "accuracy", "crit", "actionSurge", "range", "speed"];
const placementNames = { 1: "small", 2: "normal", 3: "large", 4: "huge", 5: "colossal" };

/**
 * Item data for any inventoryItem, crafted or not.
 *
 * @param {iventoryItem} inventoryItem
 * @returns {items.item|undefined}
 */
function getInspectData(inventoryItem) {
    if (inventoryItem?.craftedItemID) return getCraftedItem(inventoryItem);

    const baseItem = items[inventoryItem?.item];
    if (!baseItem) return console.warn("Can't inspect", inventoryItem);

    return { ...baseItem, ...inventoryItem };
}

/**
 * Opens the inspector window (replaces one that is already open)
 *
 * @param {items.item} itemData - from getCraftedItem() or getInspectData()
 */
function inspectItem(itemData) {
    if (typeof itemData !== "object" || !itemData) {
        return console.warn("No item data to inspect", itemData);
    }

    // get the template to put all the data in
    const template = document.querySelector("#inspector-template");
    const inspector = template.content.firstElementChild.cloneNode(true);
    const slot = (name) => inspector.querySelector(`[data-slot="${name}"]`);

    // remember where the old window was so it doesn't jump back
    const old = document.querySelector(".hover-inspector");
    if (old) inspector.style.cssText = old.style.cssText;
    old?.remove();

    inspector.dataset.inslot = itemData.item ?? "";
    inspector.querySelector(".drag-bar > option").onclick = () => inspector.remove();

    // icon, name, description
    const iconData = getIcon(itemData);
    if (iconData) createItemIcon(iconData, inspector.querySelector(".inspector-name > item-group"));

    slot("name").textContent = itemData.name;
    const rarity = itemData.rarity ?? itemData.raritys; // item.js uses both spellings
    if (rarity) slot("name").style.color = `var(${rarity.CssColor})`;
    if (itemData.description) slot("description").textContent = itemData.description;

    fillBasicData(slot("other"), itemData);
    fillMaterialData(slot("material"), itemData.materialData);
    fillWeaponData(slot("weapon"), itemData.weaponData);
    fillEquipData(slot("equip"), itemData);
    // some food items in item.js keep foodData inside materialData
    fillFoodData(slot("food"), itemData.foodData ?? itemData.materialData?.foodData);
    fillPlacementData(slot("place"), itemData);
    fillComponents(slot("components"), itemData.components);

    document.body.appendChild(inspector);
    makeDraggable(inspector, inspector.querySelector(".drag-bar"));
}

// sections ------------------------------------------------------------------------------

function fillBasicData(section, itemData) {
    const find = (name) => section.querySelector(`[data-slot="${name}"]`);

    if (typeof itemData.weight === "number") {
        const category = weightNames.find((x) => itemData.weight <= x.max);
        find("weight").querySelector("span").textContent = round(itemData.weight, 2);
        find("weight name").textContent = category.name;
        find("weight name").style.color = category.color;
    } else {
        find("weight").remove();
        find("weight name").remove();
    }

    if (itemData.dye) {
        find("dye").textContent = `Dyed with ${itemData.dye.name}`;
        find("dye").classList.remove("hide");
    }

    const max = itemData.weaponData?.durablity;
    if (typeof max === "number") {
        // nothing tracks wear yet, so current is max unless the item says otherwise
        find("current").textContent = round(itemData.durablity ?? max, 2);
        find("max").textContent = round(max, 2);
        find("durability name").textContent = durablityNames.find((x) => max <= x.max).name;
    } else {
        find("durability").remove();
    }
}

function fillMaterialData(section, data) {
    if (!data) return section.remove();
    const find = (name) => section.querySelector(`[data-slot="${name}"]`);

    fillStatRow(find("amounts"), materialStats, data);
    fillLine(find("materialType"), data.materialType);
    fillDamageType(find("damageType"), data.damageType);

    const effects = data.effects ?? data.effect ?? [];
    fillEffectList(section.querySelector(".inspector-effectlist"), effects.map(makeEffect));
}

function fillWeaponData(section, data) {
    if (!data) return section.remove();
    const find = (name) => section.querySelector(`[data-slot="${name}"]`);

    fillLine(find("weaponType"), data.weaponType?.name);
    fillDamageType(find("damageType"), data.damageType);

    // most plain materials only have a weaponType, don't show them an empty table
    if (weaponStats.some((stat) => data[stat] !== undefined)) {
        fillStatRow(find("amounts"), weaponStats, data);
    } else {
        section.querySelector("table").remove();
    }

    // onHit and effects are treated as the same
    const entries = (data.effects ?? data.effect ?? []).map(makeEffect);
    if (data.onHitName) {
        const onHit = makeElement("div", "border-super-thin", "On hit: ");
        onHit.appendChild(makeHighlight(data.onHitName));
        entries.unshift(onHit);
    }
    fillEffectList(section.querySelector(".inspector-effectlist"), entries);
}

function fillEquipData(section, itemData) {
    const rows = [];
    if (itemData.equipSlot) rows.push(["Slot", itemData.equipSlot.name]);
    if (itemData.storageCapacity) rows.push(["Storage capacity", itemData.storageCapacity]);
    fillRows(section, rows);
}

function fillFoodData(section, data) {
    if (!data) return section.remove();

    const rows = [
        ["Food type", data.foodType?.name, data.foodType?.CssColor],
        ["Max uses", data.maxUses ?? 1],
        ["HP change", data.hpChange, data.hpChange < 0 ? "--good" : "--bad"],
        ["EP change", data.epAmount, data.epAmount < 0 ? "--good" : "--bad"],
        ["Prefix", data.prefix?.name],
    ];

    fillRows(section, rows);

    const effects = data.effects ?? data.effect ?? [];
    if (effects.length === 0) return;

    const list = makeElement("div", "inspector-effectlist tiny-text");
    list.appendChild(makeElement("span", "header-text small-text", "Food Effects:"));
    list.append(...effects.map(makeEffect));
    section.querySelector(".divide").before(list);
}

function fillPlacementData(section, itemData) {
    const rows = [];
    if (itemData.placementSize) rows.push(["Size", placementNames[itemData.placementSize]]);
    if (itemData.preferWater) rows.push(["Prefers water", "yes"]);
    fillRows(section, rows);
}

/** One <details> for every module the item was crafted from */
function fillComponents(section, components) {
    if (!components?.craftedModules?.length) return section.remove();

    for (const { module, part, materials } of components.craftedModules) {
        const details = makeElement("details", "inspector-component");
        details.appendChild(
            makeElement("summary", "header-text pointer", `${part.partName} => ${module.name}`),
        );

        // materials are stored once per unit used, so count the repeats
        const counts = new Map();
        for (const material of materials) {
            // hand written templates can be a plain string
            const entry = typeof material === "string" ? { item: material } : material;
            const key = `${entry.item}:${entry.craftedItemID}`;
            if (!counts.has(key)) counts.set(key, { entry, count: 0 });
            counts.get(key).count++;
        }

        for (const { entry, count } of counts.values()) {
            const row = makeElement("div", "inspector-material");
            const icons = document.createElement("item-group");
            const data = items[entry.item] ? getInspectData(entry) : undefined;
            const iconData = data && getIcon(data);
            if (iconData) createItemIcon(iconData, icons);

            row.append(icons, makeElement("span", "", `${count}x ${data?.name ?? entry.item}`));
            details.appendChild(row);
        }

        section.querySelector(".divide").before(details);
    }
}

// helpers -------------------------------------------------------------------------------

/** Fill the <span> of a "Label:<span></span>" line, or remove the line */
function fillLine(element, value) {
    if (value === undefined) return element.remove();
    element.querySelector("span").textContent = value;
}

function fillDamageType(element, damageType) {
    if (!damageType) return element.remove();
    element.style.color = `var(${damageType.CssColor})`;
    element.querySelector("span").textContent = damageType.name;
}

/** Adds one <td> per stat to a table row */
function fillStatRow(row, stats, data) {
    for (const stat of stats) {
        let value = data[stat];
        if (value !== undefined && stat === "range") {
            const index = Math.min(Math.max(Math.round(value), 0), rangeNames.length - 1);
            value = rangeNames[index];
        } else if (typeof value === "number") {
            value = round(value, 2);
        }

        const cell = makeElement("td", "", value ?? "-");
        cell.title = stat;
        row.appendChild(cell);
    }
}

/** "Label: value" lines for the simple sections, removes the section if there are none */
function fillRows(section, rows) {
    const used = rows.filter(([, value]) => value !== undefined);
    if (used.length === 0) return section.remove();

    for (const [label, value, color] of used) {
        const line = makeElement("div", "", `${label}: `);
        const span = makeElement("span", "", value);
        if (color) span.style.color = `var(${color})`;
        line.appendChild(span);
        section.querySelector(".divide").before(line);
    }
}

/** "Give Effect X for N turns when Y" */
function makeEffect(effect) {
    const box = makeElement("div", "border-super-thin", "Give Effect ");
    box.appendChild(makeHighlight(effect.effectGiven?.name ?? "???"));

    const time = effect.effectTime ?? effect.effecttime;
    if (time !== undefined) {
        box.append(" for ", makeHighlight(time), time === 1 ? " turn" : " turns");
    }

    // "onHitCombat" and "onHit" both read as "onHit"
    const conditions = (effect.effectCondition ?? [])
        .filter(Boolean)
        .map((condition) => condition.replace(/Combat$/, ""));
    if (conditions.length) {
        box.append(" when ", makeHighlight([...new Set(conditions)].join(", ")));
    }

    if (effect.effectChance !== undefined) {
        box.append(" with ", makeHighlight(`${round(effect.effectChance * 100, 1)}%`), " chance");
    }

    return box;
}

/** Puts the entries under the list's header, or removes the whole list */
function fillEffectList(list, entries) {
    if (entries.length === 0) return list.remove();
    list.append(...entries);
}
