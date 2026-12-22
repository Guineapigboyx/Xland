/**
 * Convert a items.item into a inventoryItem
 * @param {String|items.item} item
 * @param {Number|undefined} craftingId
 * @param {String|undefined} materialCss1
 * @param {String|undefined} materialCss2
 */
function makeInventoryItem(item, craftingId, materialCss1, materialCss2) {
    if (typeof item === "string" && items[item]) {
        // if useing a item key id
        return {
            item: item,
            craftedItemID: craftingId,
            material1: materialCss1,
            material2: materialCss2,
            inventory: [],
            timesUsed: 0,
            count: 1,
        };
    } else if (typeof item === "object") {
        // If using an item object reference
        let itemKey = Object.keys(items).find((key) => items[key] === item);
        if (itemKey === undefined) {
            console.warn(`Invalid Item reference`, item);
            return false;
        }

        return {
            item: itemKey,
            craftedItemID: craftingId,
            material1: materialCss1,
            material2: materialCss2,
            inventory: [],
            timesUsed: 0,
            count: 1,
        };
    } else {
        console.warn(`Invalid Item reference or item ID`, item);
        return false;
    }
}

/**
 * Add a item to a inventory
 *
 * @param {items.item|inventoryItem} item - the item being put in the inventory
 * @param {gameState.persons.person.inventory} inventory - the inventory to put the item into
 * @param {boolean|undefined} noCombine - does not combine like items
 * @returns
 */
function addItemToInventory(item, inventory, noCombine) {
    if (inventory.length === undefined) {
        console.warn("could not get inventory to add item to", inventory);
        return;
    }

    if (
        Array.isArray(item) ||
        item === null ||
        (typeof item !== "object" && typeof item !== "string")
    ) {
        console.warn("invalid item", item);
        return;
    }

    if (typeof item === "string" || Object.values(items).find((x) => x.name === item.name)) {
        // checks to see if the item is a item or inventoryItem
        item = makeInventoryItem(item);
    }

    if (!item.item) {
        console.warn("Failed to crate item");
        return;
    }

    // Combine like items
    let combineItem = inventory.find(
        (invenItem) =>
            invenItem.item === item.item && invenItem.craftedItemID === item.craftedItemID,
    );

    if (typeof item.count !== "number") {
        console.log("Invalid count", item);
        item.count = 1;
    }

    if (combineItem && !noCombine) {
        combineItem.count += 1;
        if (item.material1) combineItem.material1 = item.material1;
        if (item.material2) combineItem.material2 = item.material2;
    } else {
        inventory.push(item);
    }
}

/**
 * Remove a item from a inventory
 *
 * @param {inventoryItem|number} item - the item or inventory index
 * @param {gameState.persons.person.inventory} inventory - the inventory to remove the item from
 * @param {Number|undefined} count - how many will be removed, defaults to 1
 */
function removeItemFromInventory(item, inventory, count) {
    if (!Array.isArray(inventory)) {
        console.warn("could not get inventory to remove item from", inventory);
        return false;
    }

    if (typeof count !== "number" || count < 1) count = 1;

    // Find the slot the item is in
    let slot = -1;
    if (typeof item === "number") {
        slot = item;
    } else if (item && typeof item === "object") {
        slot = inventory.indexOf(item);

        // if there are multiple of the same item in the inventory
        if (slot === -1) {
            slot = inventory.findIndex(
                (invenItem) =>
                    invenItem.item === item.item && invenItem.craftedItemID === item.craftedItemID,
            );
        }
    }

    if (!inventory[slot]) {
        console.warn("Item not found in inventory", item);
        return false;
    }

    // Take from the stack, and clear the slot when it is empty
    inventory[slot].count -= count;
    if (inventory[slot].count <= 0) {
        inventory.splice(slot, 1);
    }

    return true;
}

function getActiveTeamates() {
    const teamates = Object.fromEntries(
        Object.entries(gameState.persons).filter(([id, person]) => person.inActiveTeam),
    );
    // Also check if there are too many teamates in the party
    if (Object.keys(teamates).length > 3) {
        console.log("There are more than 3 teamates in the party");
    }

    return teamates;
}

/**
 * Get all unlocked modules compatible with a specific schematic.
 *
 * @param {schematics.schematic|string} schematic - Schematic object or its .name
 * @param {Boolean|undefined} giveFull - give the full modules.module or just the names
 * @param {string|string[]|undefined} parts - Specific schematic parts to get modules for
 */
function getUnlockedModules(schematic, giveFull, parts) {
    if (typeof schematic === "object" && schematic !== null) {
        schematic = schematic.name;
    }

    if (!schematics[schematic]?.parts) {
        console.log("Could not find schematic:", schematic);
        return [];
    }

    let validParts = Object.keys(schematics[schematic].parts);

    if (parts) {
        parts = Array.isArray(parts) ? parts : [parts];
        validParts = validParts.filter((part) => parts.includes(part));
    }

    if (!validParts.length) return [];

    let validModules = Object.fromEntries(
        Object.entries(modules).filter(
            ([id, module]) =>
                gameState.unlocked.module.includes(id) &&
                mapObject(module.part, "name").some((part) => validParts.includes(part)),
        ),
    );

    if (giveFull) {
        return validModules;
    } else return mapObject(validModules, "name");
}

// Item data helpers --------------------------------------------------------------------------------------------------

/**
 * Item data for any inventoryItem, crafted or not.
 *
 * @param {iventoryItem} inventoryItem
 * @returns {items.item|undefined}
 */
function getItemData(inventoryItem) {
    if (inventoryItem?.craftedItemID) return getCraftedItem(inventoryItem);

    const baseItem = items[inventoryItem?.item];
    if (!baseItem) return console.warn("Can't inspect", inventoryItem);

    return { ...baseItem, ...inventoryItem };
}

function getCraftedItem(inventoryItem) {
    if (typeof inventoryItem !== "object") {
        console.warn("not a inventoryItem, can't get crafted data", inventoryItem);
        return;
    }

    let craftedItem = {};
    const craftedData = craftedItemData[inventoryItem.craftedItemID];
    const baseItem = items[inventoryItem.item];

    if (!baseItem) {
        console.warn("Can't get inventoryItem.item", inventoryItem);
        return;
    }

    if (!craftedData) {
        console.log("Has no craftedItemID", inventoryItem);
        return;
    }

    // inventoryItem is included so getIcon() works on the result
    craftedItem = { ...baseItem, ...craftedData, ...inventoryItem };
    return craftedItem;
}

/**
 * Gives the stats fro a module with a set of materials
 *
 * @param {Function} statsFunction - function from itemStats
 * @param {materialData|items.item|inventoryItem|string} material - material put into the itemstats function
 */
function getMaterialData(material) {
    if (typeof material !== "object" || Array.isArray(material)) return false;

    // translate all of the materials into materialData
    if (material.item) {
        // is a inventory item
        if (material.craftedItemID) {
            // is a crafted item
            material = getCraftedItem(material);
        } else if (items[material.item]) {
            // is a non crafted item
            material = items[material.item];
        } else {
            console.warn("Malformed Inventory Item", material);
            return false;
        }

        if (!material.materialData) return false;

        material = material.materialData;
    } else if (material.materialData) {
        // is a items.item
        material = material.materialData;
    }
    // is alreday material data

    if (
        !(
            material.density &&
            material.toughness &&
            material.hardness &&
            material.flexiblity &&
            material.sharpness
        )
    ) {
        console.warn("not valid material data", material);
        return false;
    }

    return material;
}

/**
 * Gets the stats for a set of material data with a set of modules
 *
 * @param {modules.module[]} modules - array that lines up with materialData to say which modules functions should be used for which material
 * @param {materialData[]} materialData - array of materialData
 */
function getCraftedStats(modules, materialData) {
    if (!Array.isArray(modules) || !Array.isArray(materialData))
        return console.log("getCraftedStats got non arrays", modules, materialData);

    if (modules.length !== materialData.length)
        return console.log("getCraftedStats arrays do not line up", modules, materialData);

    let weaponData = {
        actionSurge: 0,
        attack: 0,
        defense: 0,
        accuracy: 0,
        crit: 0,
        durablity: 0,
        speed: 0,
        range: 0,
    };
    for (let i = 0; i < materialData.length; i++) {
        const material = materialData[i];
        const module = modules[i];
        if (!material || !module) continue;

        weaponData = module.itemStats(weaponData, material);
    }

    // round the number to make it look nice
    const weaponKeys = Object.keys(weaponData);

    // nothing set a range, so leave it out and don't overwrite the base item's
    if (!weaponData.range) delete weaponData.range;

    // todo add effects

    // todo add onhit

    for (let i = 0; i < weaponKeys.length; i++) {
        if (!isNaN(weaponData[weaponKeys[i]])) {
            weaponData[weaponKeys[i]] = round(weaponData[weaponKeys[i]], 2);
        }
    }

    return weaponData;
}

/**
 * The weaponData of any inventoryItem.
 * Crafted items that never had their stats stored (like the pre-made ones in craftedItemData)
 * get them calculated from their components, the same way craftButton does.
 *
 * @param {iventoryItem} inventoryItem
 * @returns {Object|undefined} weaponData
 */
function getWeaponData(inventoryItem) {
    const itemData = getItemData(inventoryItem);
    if (!itemData) return;

    const weaponData = { ...itemData.weaponData };

    // getCraftedStats always sets actionSurge, so if it's missing the stats were never calculated
    const craftedModules = itemData.components?.craftedModules;
    if (!craftedModules || typeof weaponData.actionSurge === "number") return weaponData;

    let moduleList = [];
    let materialData = [];

    for (let i = 0; i < craftedModules.length; i++) {
        const craftedModule = craftedModules[i];
        const requirements = craftedModule.module.materials;

        // craftButton repeats each material by requirement.amount,
        // so jump ahead by that amount to land on the next requirement's material
        let materialIndex = 0;
        for (let x = 0; x < requirements.length; x++) {
            const material = craftedModule.materials[materialIndex];
            if (!material) break;

            moduleList.push(craftedModule.module);
            materialData.push(getMaterialData(material));
            materialIndex += requirements[x].amount;
        }
    }

    const calculatedData = getCraftedStats(moduleList, materialData);

    // Stored values win, like Koopas Shell's hand set durablity
    return { ...calculatedData, ...weaponData };
}

/**
 * Total stats for a person
 *
 * @param {gameState.persons.person} person
 * @returns {{stats: Object, gear: Object, slots: Object, sum: Object}}
 * - stats: base + permanent stat changes, keyed by statTypes key
 * - gear: every number from every equipped item's weaponData added together (heavy gear gives negative speed)
 * - slots: each equipped item's weaponData, keyed by htmlSlot (for picking the weapon in battle)
 * - sum: stats and gear added together
 */
function getTotalStats(person) {
    const statKeys = Object.keys(statTypes);
    let stats = {};

    // base stats and permanent changes share the { stat, amount } shape
    const statChanges = [...person.personData.stats, ...person.stats];

    for (let i = 0; i < statChanges.length; i++) {
        const statChange = statChanges[i];
        const statKey = statKeys.find((key) => statTypes[key] === statChange.stat);

        if (!statKey) {
            console.warn("Unknown stat", statChange);
            continue;
        }

        stats[statKey] = (stats[statKey] ?? 0) + statChange.amount;
    }

    // todo add stat changes from activeEffects once status effects have statchanges

    let gear = {};
    let slots = {};
    const equipedSlots = Object.keys(person.equiped);

    for (let i = 0; i < equipedSlots.length; i++) {
        const htmlSlot = equipedSlots[i];
        const equipedItem = person.equiped[htmlSlot];
        const weaponData = getWeaponData(equipedItem);
        if (!weaponData) continue;

        slots[htmlSlot] = weaponData;

        // Broken items give nothing for now
        // todo when durablity gets deeper, modules should break one at a time (weakest first)
        const timesUsed = equipedItem.timesUsed ?? 0;
        if (weaponData.durablity > 0 && timesUsed >= weaponData.durablity) continue;

        const weaponKeys = Object.keys(weaponData);
        for (let x = 0; x < weaponKeys.length; x++) {
            const weaponKey = weaponKeys[x];
            const value = weaponData[weaponKey];

            // durablity and range belong to the item, they are not bonuses
            if (weaponKey === "durablity" || weaponKey === "range") continue;
            if (typeof value !== "number") continue;

            gear[weaponKey] = (gear[weaponKey] ?? 0) + value;
        }
    }

    // Add stats and gear together, then round so float math looks nice
    let sum = { ...stats };
    const gearKeys = Object.keys(gear);

    for (let i = 0; i < gearKeys.length; i++) {
        const gearKey = gearKeys[i];
        gear[gearKey] = round(gear[gearKey], 2);
        sum[gearKey] = round((sum[gearKey] ?? 0) + gear[gearKey], 2);
    }

    return { stats, gear, slots, sum };
}

// Inventory actions --------------------------------------------------------------------------------------------------

/**
 * unquip a item from a slot
 *
 * @param {persons.person} person
 * @param {equipSlots.slot.htmlSlot} htmlSlot - the slot beign unequiped
 * @param {boolean} quiet - it does not refresh the play the sound
 */
function unEquip(person, htmlSlot, quiet) {
    const item = person.equiped[htmlSlot];
    if (!item) return console.warn("Nothing equiped in slot", htmlSlot);

    if (item.blocked) {
        playSound(sounds.basic_sounds.error.invalidSelect);
        spawnTextBox([event.clientX, event.clientY], "Can't remove item", 2000);
        return;
    }

    // add item to inventory and remove the equiped item
    addItemToInventory(item, person.inventory);
    delete person.equiped[htmlSlot];
    if (!quiet) playSound(sounds.interations.menu.unequip);

    // if the status screen is open refresh it
    if (!hasClass(".status-screen", "hide")) updateStatusScreen();
}

/**
 * Equip a item to a person
 *
 * @param {persons.person} person
 * @param {inventoryItem} item - the item being equiped
 * @param {equipSlots.slot.htmlSlot} htmlSlot - the slot beign unequiped
 * @param {boolean} quiet - it does not refresh the play the sound
 */
function equip(person, item, htmlSlot, quiet) {
    // Get the item currently equiped in that slot
    const equipSlot = person.equiped[htmlSlot];

    if (equipSlot) {
        if (equipSlot.blocked) {
            playSound(sounds.basic_sounds.error.invalidSelect);
            spawnTextBox(
                [event.clientX, event.clientY],
                `Can't remove item from ${htmlSlot}`,
                2000,
            );
            return;
        }

        unEquip(person, htmlSlot);
    }

    // Add item to equip slot then remove item from inventory
    // Copy the item so the I can modify the equiped one with out changeing the inventorys version
    const equipItem = structuredClone(item);
    delete equipItem.count;
    person.equiped[htmlSlot] = equipItem;

    if (!quiet) playSound(sounds.interations.menu.equip);
    removeItemFromInventory(item, person.inventory, 1);

    // if the status screen is open refresh it
    if (!hasClass(".status-screen", "hide")) updateStatusScreen();
}
