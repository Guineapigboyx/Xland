/**
 * Preload every sound in the sounds object.
 *
 * @param {Object} soundGroup - The sounds object or a nested sound category.
 */
function preloadAllSounds(soundGroup = sounds) {
    for (const key in soundGroup) {
        const sound = soundGroup[key];

        if (typeof sound === "string") {
            const audio = new Audio(`Assets/sounds/${sound}`);
            audio.preload = "auto";

            soundGroup[key] = audio;
        } else {
            preloadAllSounds(sound);
        }
    }
}

/**
 * @typedef {[Sting,[Number,Number]|undefined]} sounds -  Every sound in xland
 * The first string at the start is the relitive path from Assets/sounds/
 * Max pitch up and down it can go randomly in decinal precentage form (this can also be undifined)
 *
 */
const sounds = {
    basic_sounds: {
        error: {
            broken: ["basic sounds/error/broken.wav"],
            canceled: ["basic sounds/error/canceled.wav"],
            failure: ["basic sounds/error/failure.wav"],
            invalidSelect: ["basic sounds/error/invalid select.wav"],
            smallInvalid: ["basic sounds/error/small invalid.wav"],
            invalid: ["basic sounds/error/invalid.wav"],
        },
        select: {
            select: ["basic sounds/select/Select.wav"],
            turnon1: ["basic sounds/select/turn on.wav"],
            turnon2: ["basic sounds/select/turn on 2.wav"],
            turnon3: ["basic sounds/select/turn on 3.wav"],
            hoverSelect: ["basic sounds/select/hover select.wav"],
        },
        infomation: {
            info: ["basic sounds/infomation/info.wav"],
            question: ["basic sounds/infomation/question.wav"],
        },
        other: {
            good: ["basic sounds/other/good.wav"],
            veryGood: ["basic sounds/other/very good.wav"],
            scroll: ["basic sounds/other/scroll.wav"],
        },
    },
    interations: {
        menu: {
            unequip: ["interations/menu/unequip.wav"],
            equip: ["interations/menu/equip.wav"],
        },
        newUnlock: ["interations/new unlock.wav"],
        superLuckyFind: ["interations/super lucky find.wav"],
        luckyFind: ["interations/lucky find.wav"],
        jump: ["interations/jump.wav"],
    },
    combat: {
        attacks: {
            arrow: ["combat/attacks/arrow.wav"],
            lightBlunt: ["combat/attacks/light blunt.wav"],
            heavyBlunt: ["combat/attacks/heavy blunt.wav"],
            heavySwing: ["combat/attacks/heavy swing.wav"],
            gunshot: ["combat/attacks/gunshot.wav"],
            lightSwing: ["combat/attacks/light swing.wav"],
            magicSlash: ["combat/attacks/magic slash.wav"],
            magicLaunch: ["combat/attacks/magic launch.wav"],
            stab: ["combat/attacks/stab.wav"],
            bash: ["combat/attacks/bash.wav"],
            grip: ["combat/attacks/grip.wav"],
            steadyAim: ["combat/attacks/steady aim.wav"],
            mutiArrow: ["combat/attacks/muti arrow.wav"],
            crunch: ["combat/attacks/crunch.wav"],
            run: ["combat/attacks/run.wav"],
            drillIdle: ["combat/attacks/drill idle.wav"],
            motorRev: ["combat/attacks/motor rev.wav"],
            superMotorRev: ["combat/attacks/super motor rev.wav"],
            superHeavyBlunt: ["combat/attacks/super heavy blunt.wav"],
            superVolly: ["combat/attacks/super volly.wav"],
            spin: ["combat/attacks/spin.wav"],
            superArrow: ["combat/attacks/super arrow.wav"],
        },
        status: {
            lowHp: "combat/status/low hp.wav",
        },
    },
};

preloadAllSounds();

/**
 * Play a sound
 *
 * @param {soundData|soundData[]|sounds.sound} sound - A sound from sounds, a soundData, or a array of them [{sound: sounds.sound, delay: 200}, sounds.sound]
 *
 * @typedef {soundData} soundData - contains data about how to play the sound
 * @param {sounds.sound} sound - the sound that is being played
 * @param {Number} delay - how many milla seconds to wait before playing this sound (in a list: after the previous sound started)
 * @param {Number} volume - The volume of the sound (0-1)
 * @param {Number} offset - How many milla seconds in the sound does it start at
 * @param {Number} pitch - the pitch this sound plays at (base before variance), 1 is normal
 * @param {[Number,Number]} variance - [max up, max down] it can go randomly in decinal precentage form, [0.1, 0.2] is 10% up to 20% down (Overides the variance in sounds if present)
 */
async function playSound(sound) {
    // if sound is just a sounds.sound ([audio, variance]) just convert it.
    if (isSoundsEntry(sound)) {
        sound = { sound: sound };
    }

    // if there are multiple sounds
    if (Array.isArray(sound)) {
        const playingSounds = [];

        for (let i = 0; i < sound.length; i++) {
            const soundEntry = sound[i];

            if (soundEntry?.delay > 0) {
                await new Promise((resolve) => setTimeout(resolve, soundEntry.delay));
            }

            // Not awaited, so the next delay starts counting right away
            playingSounds.push(playSound(soundEntry));
        }

        // Resolves once every sound in the list has finished
        await Promise.all(playingSounds);
        return;
    }

    // check if its a valid sound
    if (!isSoundsEntry(sound?.sound)) {
        console.warn("Invalid sound", sound);
        return;
    }

    // Without this, playing the same object twice would stack the variance every time.
    sound = { ...sound };

    fillSoundData(sound);

    // set the real pitch: a random amount between max down and max up around the base pitch
    if (sound.variance) {
        const maxDown = sound.variance[0];
        const maxUp = sound.variance[1];
        const randomChange = Math.random() * (maxDown + maxUp) - maxDown;

        sound.pitch = sound.pitch * (1 + randomChange);
    }

    const audio = sound.sound[0].cloneNode();

    audio.volume = sound.volume;
    audio.currentTime = sound.offset / 1000; // divided by 1000 to get ms instead of seconds

    // playbackRate changes the speed and pitch together (like speeding up a record).
    // preservesPitch is on by default and would keep the pitch the same, so turn it off.
    audio.preservesPitch = false;
    audio.playbackRate = sound.pitch;

    await audio.play();

    return new Promise((resolve) => {
        audio.addEventListener("ended", resolve, { once: true });
    });

    // if empty fill in sound options
    function fillSoundData(sound) {
        if (sound.volume === undefined) sound.volume = 1;
        if (sound.pitch === undefined) sound.pitch = 1;
        if (sound.offset === undefined) sound.offset = 0;
        // no variance given so use the one from sounds (that one can be undefined too)
        if (sound.variance === undefined) sound.variance = sound.sound[1];
        return sound;
    }

    // a sounds.sound is a array with its preloaded audio first
    function isSoundsEntry(value) {
        return Array.isArray(value) && value[0] instanceof HTMLAudioElement;
    }
}
