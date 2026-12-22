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

/** @typedef {Object} sounds - Every sound in xland */
const sounds = {
    basic_sounds: {
        error: {
            broken: "basic sounds/error/broken.wav",
            canceled: "basic sounds/error/canceled.wav",
            failure: "basic sounds/error/failure.wav",
            invalidSelect: "basic sounds/error/invalid select.wav",
            smallInvalid: "basic sounds/error/small invalid.wav",
            invalid: "basic sounds/error/invalid.wav",
        },
        select: {
            select: "basic sounds/select/Select.wav",
            turnon1: "basic sounds/select/turn on.wav",
            turnon2: "basic sounds/select/turn on 2.wav",
            turnon3: "basic sounds/select/turn on 3.wav",
            hoverSelect: "basic sounds/select/hover select.wav",
        },
        infomation: {
            info: "basic sounds/infomation/info.wav",
            question: "basic sounds/infomation/question.wav",
        },
        other: {
            good: "basic sounds/other/good.wav",
            veryGood: "basic sounds/other/very good.wav",
            scroll: "basic sounds/other/scroll.wav",
        },
    },
    interations: {
        menu: {
            unequip: "interations/menu/unequip.wav",
            equip: "interations/menu/equip.wav",
        },
    },
    attacks: {
        arrow: "attacks/arrow.wav",
        lightBlunt: "attacks/light blunt.wav",
        heavyBlunt: "attacks/heavy blunt.wav",
        heavySwing: "attacks/heavy swing.wav",
        gunshot: "attacks/gunshot.wav",
        lightSwing: "attacks/light swing.wav",
        magicSlash: "attacks/magic slash.wav",
        magicLaunch: "attacks/magic launch.wav",
        stab: "attacks/stab.wav",
        bash: "attacks/bash.wav",
        grip: "attacks/grip.wav",
        steadyAim: "attacks/steady aim.wav",
        mutiArrow: "attacks/muti arrow.wav",
    },
};

preloadAllSounds();

/**
 * Play a sound
 *
 * @param {HTMLAudioElement|Array} sound - A sound object from sounds, or a array of sounds(and delays) [[sounds.sound,delayInMs],[sounds.sound]]
 * @param {Number} volume - The volume of the sound (0-1)
 * @param {Number} offset - How many seconds in to start the sound
 */
async function playSound(sound, volume = 1, offset = 0) {
    if (Array.isArray(sound)) {
        const playingSounds = [];

        for (let i = 0; i < sound.length; i++) {
            const soundEntry = sound[i];

            if (!Array.isArray(soundEntry)) {
                console.warn("Invalid sound entry, expected [sound, delayInMs]", soundEntry);
                continue;
            }

            const soundToPlay = soundEntry[0];
            const delayInMs = soundEntry[1] || 0;

            if (delayInMs > 0) {
                await new Promise((resolve) => setTimeout(resolve, delayInMs));
            }

            // Not awaited, so the next delay starts counting right away
            playingSounds.push(playSound(soundToPlay, volume, offset));
        }

        // Resolves once every sound in the list has finished
        await Promise.all(playingSounds);
        return;
    }

    if (!(sound instanceof HTMLAudioElement)) {
        console.warn("Invalid sound", sound);
        return;
    }

    const audio = sound.cloneNode();

    audio.volume = volume;
    audio.currentTime = offset;

    await audio.play();

    return new Promise((resolve) => {
        audio.addEventListener("ended", resolve, { once: true });
    });
}
