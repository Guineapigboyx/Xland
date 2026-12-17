/**
 * Things the game does automatically. An effect lists these in effectCondition.
 * The same list is used in and out of battle.
 */
const triggers = Object.freeze({
    beforeRoll: "beforeRoll",
    afterRoll: "afterRoll", // any result
    goodRoll: "goodRoll", // upper half of the die
    badRoll: "badRoll", // lower half of the die
    beforeTurn: "beforeTurn", // the start of the holder's turn
    afterTurn: "afterTurn",
    dealDamage: "dealDamage", // you hit something (does not need to do damage)
    takeHit: "takeHit", // something hits you
    lowHp: "lowHp", // dropped below 1/6 of max hp
    death: "death",
    incapable: "incapable", // can't attack this turn
    onFire: "onFire",
    enterBattle: "enterBattle",
    leaveBattle: "leaveBattle",
    cooking: "cooking",
    crafting: "crafting",
    hour: "hour",
    day: "day",
    sleep: "sleep",
    enterCold: "enterCold",
    enterHot: "enterHot",
    enterWater: "enterWater",
});

/** Things the player chooses to do: who the item can be used on */
const useTargets = Object.freeze({
    self: "useSelf",
    teamOnly: "useTeamOnly",
    team: "useTeam",
    enemy: "useEnemy",
    anyone: "useAnyone",
    giga: "useGiga",
});
