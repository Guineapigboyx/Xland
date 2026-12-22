// Sound tester: every attack with a button to play its sound. Open it with toggleScreen("soundTest")

document.addEventListener("DOMContentLoaded", () => {
    const screen = document.querySelector(".sound-test-screen");
    const attackKeys = Object.keys(attacks);

    for (let i = 0; i < attackKeys.length; i++) {
        const attackKey = attackKeys[i];
        const attack = attacks[attackKey];

        const row = makeElement("div", "sound-test-row dark-bubble");

        let hitsText = "";
        if (attack.hits > 1) {
            hitsText = ` x${attack.hits}`;
        } else if (attack.endAfterMiss) {
            hitsText = " x?";
        }

        const playButton = makeElement(
            "button",
            "border-super-thin button medium-text header-text pointer hover",
            "Play",
        );
        playButton.dataset.attack = attackKey;

        if (!attack.sound) {
            playButton.disabled = true;
        }

        row.append(
            makeElement("span", "large-text header-text", attack.name + hitsText),
            makeElement("span", "small-text", describeSound(attack.sound)),
            playButton,
        );
        screen.append(row);
    }

    // one listener for every play button
    screen.addEventListener("click", (event) => {
        const playButton = event.target.closest("button[data-attack]");
        if (!playButton) return;

        playSound(attacks[playButton.dataset.attack].sound);
    });

    /**
     * Turn a sound into readable text like "grip.wav, equip.wav +300ms (±5%)"
     *
     * @param {sounds.sound|soundData|soundData[]|undefined} sound
     */
    function describeSound(sound) {
        if (!sound) return "no sound";

        // a bare sounds.sound is a array too, so check for the audio first
        let soundList = sound;
        if (!Array.isArray(sound) || sound[0] instanceof HTMLAudioElement) {
            soundList = [sound];
        }

        const parts = [];
        for (let i = 0; i < soundList.length; i++) {
            let soundEntry = soundList[i];
            if (Array.isArray(soundEntry)) {
                soundEntry = { sound: soundEntry };
            }

            // the file name is the end of the audio's url
            let text = decodeURIComponent(soundEntry.sound[0].src.split("/").pop());

            if (soundEntry.delay) {
                text += ` +${soundEntry.delay}ms`;
            }

            const variance = soundEntry.variance || soundEntry.sound[1];
            if (variance) {
                text += ` (+${Math.round(variance[0] * 100)}% / -${Math.round(variance[1] * 100)}%)`;
            }

            parts.push(text);
        }

        return parts.join(", ");
    }
});
