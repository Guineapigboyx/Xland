/**
 * Data for all the screens in xland
 *
 * @property {String} id - the button you click on to show this screen
 * @property {String} sectionClass - the class that gets shown when this screen is active
 * @property {String} buttonText - the button that is on the text (also a label for the button)
 */
const navButton = {
    status: {
        id: "#status-button",
        sectionClass: ".status-screen",
        buttonText: "Status",
    },
    interact: {
        id: "#interact-button",
        sectionClass: ".interact-screen",
        buttonText: "Interact",
    },
    crafting: {
        id: "#crafting-button",
        sectionClass: ".craft-screen",
        buttonText: "crafting",
    },
    // battle is a button just for testing
    battle: {
        id: "#battle-button",
        sectionClass: ".battle-screen",
        buttonText: "battle",
    },
    // sound test is a button just for testing too
    soundTest: {
        id: "#sound-test-button",
        sectionClass: ".sound-test-screen",
        buttonText: "sounds",
    },
};

/**
 * @typedef {Object} raritys - all the diffent rarity levels in xland
 * @property {rarity}
 *
 * @typedef {object} rarity - the color and name of the rarity
 * @property {String} name - name of the rarity
 * @property {string} CssColor - the color of this damage type (IT MUST BE A CSS VARIABLE)
 */
const raritys = {
    basic: {
        name: "Basic",
        CssColor: "--basic-color",
    },
    common: {
        name: "Common",
        CssColor: "--common-color",
    },
    uncommon: {
        name: "Uncommon",
        CssColor: "--uncommon-color",
    },
    rare: {
        name: "Rare",
        CssColor: "--rare-color",
    },
    master: {
        name: "Master",
        CssColor: "--master-color",
    },
    legendary: {
        name: "Legendary",
        CssColor: "--legendary-color",
    },
    mythic: {
        name: "Mythic",
        CssColor: "--mythic-color",
    },
    ultraRank: {
        name: "Ultra-rank",
        CssColor: "--ultra-color",
    },
};

/**
 * @typedef {Object} materialTypes - all the diffrent types of matrials there can be in xland
 * @property {String}
 */
const materialTypes = {
    metal: "metal",
    bone: "bone",
    rock: "rock",
    wood: "wood",
    gemStone: "gemStone",
    plants: "plant",
    liquid: "liquid",
    meat: "meat",
    skin: "skin",
    sticky: "sticky",
    wire: "wire", // would call it string but "String" is used by JS
    other: "other",
};

// weight categories
const weightNames = [
    { name: "giga light", max: 0.1, color: "var(--basic-color)" },
    { name: "very light", max: 0.4, color: "var(--basic-color)" },
    { name: "light", max: 1, color: "var(--common-color)" },
    { name: "light+", max: 2, color: "var(--common-color)" },
    { name: "mild", max: 4.5, color: "var(--uncommon-color)" },
    { name: "mild+", max: 7, color: "var(--uncommon-color)" },
    { name: "heavy", max: 13, color: "var(--rare-color)" },
    { name: "very heavy", max: 18, color: "var(--rare-color)" },
    { name: "massive", max: 25, color: "var(--master-color)" },
    { name: "colossal", max: 40, color: "var(--master-color)" },
    { name: "goliath", max: Infinity, color: "var(--master-color)" },
];

// durablity categories
const durablityNames = [
    { name: "giga brittle", max: 20 },
    { name: "mega brittle", max: 40 },
    { name: "brittle", max: 50 },
    { name: "very flimsy", max: 60 },
    { name: "flimsy", max: 70 },
    { name: "tough", max: 85 },
    { name: "strong", max: 120 },
    { name: "very strong", max: 140 },
    { name: "sturdy", max: 180 },
    { name: "mega sturdy", max: 300 },
    { name: "ultra sturdy", max: 500 },
    { name: "giga sturdy", max: 1000 },
    { name: "omega sturdy", max: Infinity },
];

// range names
const rangeNames = [
    "giga short",
    "very short",
    "short",
    "mild",
    "longish",
    "long",
    "very long",
    "towering",
    "expansive",
];

/**
 * All the material colors found in material.css
 *
 * @typedef {Array} materials - a array of the name of every material color
 * @property {String} - Material names
 */
let materials;
document.addEventListener("DOMContentLoaded", () => {
    materials = [
        ...new Set(
            [...document.styleSheets]
                .flatMap((sheet) => {
                    try {
                        return [...sheet.cssRules];
                    } catch {
                        return [];
                    }
                })
                .flatMap((rule) =>
                    [...(rule.selectorText?.matchAll(/data-material=["']([^"']+)["']/g) ?? [])].map(
                        (match) => match[1],
                    ),
                ),
        ),
    ];
});
