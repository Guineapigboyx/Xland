// Class helpers --------------------------------------------------------------

/**
 * Add, remove, or toggle a class on elements.
 *
 * @param {String|HTMLElement|HTMLElement[]|NodeList} selector - CSS selector or HTML element(s)
 * @param {String} className - The class to modify
 * @param {"add"|"remove"|"toggle"|"set"} action - What to do with the class
 */
function modifyClass(selector, className, action) {
    let elements = [];

    if (typeof selector === "string") {
        elements = document.querySelectorAll(selector);
    } else if (Array.isArray(selector)) {
        elements = selector;
    } else if (selector instanceof Element) {
        elements = [selector];
    } else if (selector instanceof NodeList) {
        elements = Array.from(selector);
    } else {
        console.warn("Can't modify class since invalid:", selector);
        return;
    }

    if (action === "set") {
        elements.forEach((el) => {
            el.className = className;
        });
        return;
    }

    if (!(action === "add" || action === "remove" || action === "toggle"))
        return console.warn("invalid modifyClass operation", action);

    elements.forEach((el) => {
        el.classList[action](...className.split(" "));
    });
}

// Text helpers ---------------------------------------------------------------

// Changes an element's text content to newText
function updateTextContent(selector, newText) {
    document.querySelector(selector).textContent = newText;
}

// If the element's text content is text2, change it to text. Otherwise, change it to text2.
function toggleTextBetween(selector, text, text2) {
    const el = document.querySelector(selector);
    el.textContent = el.textContent.trim() === text2 ? text : text2;
}

// style function
function changeStyle(selector, property, value) {
    document.querySelectorAll(selector).forEach((el) => {
        el.style[property] = value;
    });
}

// Returns true if an element shouldn't be clicked, false otherwise
function isClickDisabled(ownSelector) {
    const el = document.querySelector(ownSelector);

    return el.classList.contains("disabled-click");
}

function scaleWindow() {
    const height = window.innerHeight;
    const width = window.innerWidth;

    //checks if the window is smaller in width than main
    if (window.innerHeight / window.innerWidth > 0.6) {
        //scales the window to fit
        document.documentElement.style.setProperty(
            "--scale",
            2.4 * (window.innerWidth / window.innerHeight) * 0.6 + "vh",
        );
    } else {
        document.documentElement.style.removeProperty("--scale", "2.4vh");
    }
}

function hasClass(selector, classToCheck) {
    if (typeof selector === "string")
        if (document.querySelector(selector).classList.contains(classToCheck)) return true;

    // prettier-ignore
    if (selector instanceof HTMLElement) 
        if (selector.classList.contains(classToCheck)) return true;

    return false;
}

/**
 * Runs map() with a specified property.
 * Bassicly allows you to make a new array one Object deeper
 *
 * @param {Object|Array} object - The object or array you want to map.
 * @param {string} path - The property you want to retrieve.
 */
function mapObject(object, path) {
    if (typeof object !== "object" || object === null) {
        console.log("Invalid data for mapObject()", object);
        return [];
    }

    return (Array.isArray(object) ? object : Object.values(object)).map((x) => x?.[path]);
}

/*
Basic function for testing parts of xland

Gives a full team with (koopa,locario,link)
Unlocks every person

Gives koopa every item in the game.
Gives locario every module (not crafted items). (with the material1 set to urainum and material2 set to raindite)
gives link every material as ingot.
*/
function testingFunction() {
    const keysPerson = Object.keys(basePepole);
    const itemKeys = Object.keys(items);
    const moduleKeys = Object.keys(modules);

    for (let i = 0; i < keysPerson.length; i++) {
        addNewTeamate(basePepole[keysPerson[i]]);
    }

    addToTeam(gameState.persons.koopa);
    addToTeam(gameState.persons.locario);
    addToTeam(gameState.persons.link);

    // give koopa every item
    for (let i = 0; i < itemKeys.length; i++) {
        for (let x = 0; x !== 9; x++) {
            addItemToInventory(makeInventoryItem(itemKeys[i]), gameState.persons.koopa.inventory);
        }
    }

    // give locario every module
    for (let i = 0; i < moduleKeys.length; i++) {
        const module = {
            item: moduleKeys[i],
            craftedItemID: undefined,
            material1: "uranium",
            material2: "raindite",
            inventory: [],
            timesUsed: 0,
            count: 1,
        };

        addItemToInventory(module, gameState.persons.locario.inventory);
    }

    // give every material to link
    for (let i = 0; i < materials.length; i++) {
        addItemToInventory(
            makeInventoryItem("wood", undefined, materials[i]),
            gameState.persons.link.inventory,
            true,
        );
    }

    // give every module and schematic
    gameState.unlocked.schematic = Object.keys(schematics);
    gameState.unlocked.module = Object.keys(modules);
}

/**
 * Clear the children of a element but preserve a set number of elements at the top
 *
 * @param {String|HTMLElement} selector - css selector or html element
 * @param {Number|undefined} offset - how many children should be preserved
 */
function clearDiv(selector, offset) {
    if (typeof selector === "string") {
        selector = document.querySelector(selector);
    }

    if (!(selector instanceof Element)) {
        console.warn("Invalid selector could not clear", selector);
        return;
    }
    if (offset < 1 || typeof offset !== "number") offset = 0;

    // Slice off all elements past the offset child
    selector.replaceChildren(...Array.from(selector.children).slice(0, offset));
}

//Round to n decimal places
function round(num, places) {
    var multiplier = Math.pow(10, places);
    return Math.round(num * multiplier) / multiplier;
}

/** Lets `handle` drag `windowEl` around, without leaving the screen */
function makeDraggable(windowEl, handle) {
    modifyClass(windowEl, "grab", "add");
    handle.addEventListener("pointerdown", (event) => {
        // don't start a drag from the close button
        if (event.button !== 0 || event.target.closest("option")) return;
        event.preventDefault();

        // darken and move the old ones to the bottom

        // darken
        modifyClass(".grab", "deselect", "add");
        modifyClass(windowEl, "deselect", "remove");

        // move slected to top and old to bottom
        modifyClass(".grab", "top", "remove");
        modifyClass(windowEl, "top", "add");

        const rect = windowEl.getBoundingClientRect();
        const offsetX = event.clientX - rect.left;
        const offsetY = event.clientY - rect.top;

        const move = (e) => {
            const maxX = window.innerWidth - windowEl.offsetWidth;
            const maxY = window.innerHeight - handle.offsetHeight;
            windowEl.style.margin = "0"; // <dialog> centers itself with auto margins
            windowEl.style.right = "auto";
            windowEl.style.left = Math.min(Math.max(0, e.clientX - offsetX), maxX) + "px";
            windowEl.style.top = Math.min(Math.max(0, e.clientY - offsetY), maxY) + "px";
        };

        // capture keeps the events coming even if the mouse outruns the bar
        handle.setPointerCapture(event.pointerId);
        handle.addEventListener("pointermove", move);
        handle.addEventListener(
            "lostpointercapture",
            () => handle.removeEventListener("pointermove", move),
            { once: true },
        );
    });
}

/** createElement + className + textContent in one go */
function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function makeHighlight(text) {
    return makeElement("span", "mid-text header-text", text);
}

function darkenOthers(selector, clickedEl) {
    // dakren others
    modifyClass(selector, "deselect", "add");
    modifyClass(clickedEl, "deselect", "remove");

    // Put the clickedEl ontop
    modifyClass(selector, "top", "remove");
    modifyClass(clickedEl, "top", "add");
}
