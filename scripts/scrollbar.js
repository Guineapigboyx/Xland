/*
    Firefox style overlay scrollbars.

    style.css hides every native scrollbar (scrollbar-width: none), so they take up no space.
    Instead ONE vertical and ONE horizontal track float above the page (position: fixed)
    and jump to whichever scroll container the mouse is over, or that was just scrolled.
    Sharing one pair means elements made later (inspector windows, battle lists) work with no setup.

    JS only places the bars (through CSS variables) and handles dragging.
    How they look, the thin -> wide hover and the fade are all in style.css (.overlay-scrollbar).
*/

const OVERLAY_SCROLLBAR_HIDE_DELAY = 1000; // ms with no scrolling or mouse movement before the bar fades
const OVERLAY_SCROLLBAR_MIN_THUMB = 24; // px, keeps the thumb grabbable on very long lists

// Each axis keeps the property names it needs, so the code below works for both without if/else everywhere
const overlayScrollbars = [
    {
        isVertical: true,
        scrollProperty: "scrollTop",
        sizeProperty: "clientHeight",
        scrollSizeProperty: "scrollHeight",
        overflowProperty: "overflowY",
        pointerProperty: "clientY",
        startEdge: "top",
        axisClass: "vertical", // matches .overlay-scrollbar.vertical in style.css
        track: null,
        thumb: null,
        container: null,
        thumbLength: 0,
        hideTimer: 0,
        dragging: false,
        dragStartPointer: 0,
        dragStartScroll: 0,
    },
    {
        isVertical: false,
        scrollProperty: "scrollLeft",
        sizeProperty: "clientWidth",
        scrollSizeProperty: "scrollWidth",
        overflowProperty: "overflowX",
        pointerProperty: "clientX",
        startEdge: "left",
        axisClass: "horizontal",
        track: null,
        thumb: null,
        container: null,
        thumbLength: 0,
        hideTimer: 0,
        dragging: false,
        dragStartPointer: 0,
        dragStartScroll: 0,
    },
];

/** Can the user scroll this element along this bar's axis? */
function isOverlayScrollable(element, bar) {
    const overflow = getComputedStyle(element)[bar.overflowProperty];
    if (overflow !== "scroll" && overflow !== "auto") return false;

    // +1 because zoomed pages can report a 1px difference on elements that don't really scroll
    return element[bar.scrollSizeProperty] > element[bar.sizeProperty] + 1;
}

/** Move the track and thumb to match bar.container's position and scroll amount */
function updateOverlayScrollbar(bar) {
    const container = bar.container;

    // The container was hidden (screen switch, .hide) or removed (inspector closed).
    // Skip the fade, otherwise the bar lingers over whatever screen replaced it.
    if (container === null || !container.isConnected || !container.checkVisibility()) {
        modifyClass(bar.track, "no-fade", "add");
        modifyClass(bar.track, "visible", "remove");
        return;
    }

    const visibleSize = container[bar.sizeProperty];
    const scrollRange = container[bar.scrollSizeProperty] - visibleSize;
    if (scrollRange <= 0) {
        modifyClass(bar.track, "visible", "remove");
        return;
    }

    // clientTop/clientLeft skip the border, so the bar sits inside it like a real scrollbar
    const rect = container.getBoundingClientRect();
    let trackX = rect.left + container.clientLeft;
    let trackY = rect.top + container.clientTop;
    if (bar.isVertical) {
        trackX += container.clientWidth; // right edge, the CSS translate pulls it back inside
    } else {
        trackY += container.clientHeight; // bottom edge
    }

    bar.thumbLength = Math.max(
        OVERLAY_SCROLLBAR_MIN_THUMB,
        (visibleSize * visibleSize) / container[bar.scrollSizeProperty],
    );
    const thumbOffset = ((visibleSize - bar.thumbLength) * container[bar.scrollProperty]) / scrollRange;

    bar.track.style.setProperty("--track-x", trackX + "px");
    bar.track.style.setProperty("--track-y", trackY + "px");
    bar.track.style.setProperty("--track-length", visibleSize + "px");
    bar.track.style.setProperty("--thumb-length", bar.thumbLength + "px");
    bar.track.style.setProperty("--thumb-offset", thumbOffset + "px");
}

/*
    Watches the container each bar is on. Going display:none or being removed changes its size to 0,
    so this catches screen switches no matter which code hid the element.
    It also keeps the bar lined up when the container resizes.
*/
const overlayScrollbarObserver = new ResizeObserver(function (entries) {
    for (let i = 0; i < entries.length; i++) {
        for (let j = 0; j < overlayScrollbars.length; j++) {
            const bar = overlayScrollbars[j];
            if (bar.container === entries[i].target) updateOverlayScrollbar(bar);
        }
    }
});

/** Move the bar onto a new container and start watching it instead of the old one */
function setOverlayScrollbarContainer(bar, container) {
    if (bar.container === container) return;

    // Only stop watching the old one if the other bar isn't still on it
    const oldContainer = bar.container;
    bar.container = container;
    if (oldContainer !== null) {
        let stillUsed = false;
        for (let i = 0; i < overlayScrollbars.length; i++) {
            if (overlayScrollbars[i].container === oldContainer) stillUsed = true;
        }
        if (!stillUsed) overlayScrollbarObserver.unobserve(oldContainer);
    }
    overlayScrollbarObserver.observe(container);
}

/** Show the bar and (re)start its fade out timer */
function showOverlayScrollbar(bar) {
    modifyClass(bar.track, "no-fade", "remove");
    modifyClass(bar.track, "visible", "add");
    clearTimeout(bar.hideTimer);
    bar.hideTimer = setTimeout(function () {
        hideOverlayScrollbarWhenIdle(bar);
    }, OVERLAY_SCROLLBAR_HIDE_DELAY);
}

function hideOverlayScrollbarWhenIdle(bar) {
    // Like Firefox: stay visible while the mouse is on the bar or dragging it
    if (bar.dragging || bar.track.matches(":hover")) {
        showOverlayScrollbar(bar);
        return;
    }
    modifyClass(bar.track, "visible", "remove");
}

document.addEventListener("DOMContentLoaded", function () {
    for (let i = 0; i < overlayScrollbars.length; i++) {
        const bar = overlayScrollbars[i];

        bar.track = makeElement("div", "overlay-scrollbar " + bar.axisClass);
        bar.thumb = makeElement("div", "overlay-scrollbar-thumb");
        bar.track.append(bar.thumb);
        document.body.append(bar.track);

        // --- dragging the thumb
        bar.thumb.addEventListener("pointerdown", function (event) {
            if (event.button !== 0 || bar.container === null) return;
            event.preventDefault(); // stops text from getting selected while dragging
            event.stopPropagation(); // don't let the track treat this as a "jump a page" click

            bar.dragging = true;
            bar.dragStartPointer = event[bar.pointerProperty];
            bar.dragStartScroll = bar.container[bar.scrollProperty];
            modifyClass(bar.track, "dragging", "add");
            bar.thumb.setPointerCapture(event.pointerId); // keep getting moves even when the mouse leaves the bar
        });

        bar.thumb.addEventListener("pointermove", function (event) {
            if (!bar.dragging) return;

            // How far the thumb can travel vs how far the content can scroll
            const container = bar.container;
            const visibleSize = container[bar.sizeProperty];
            const scrollRange = container[bar.scrollSizeProperty] - visibleSize;
            const thumbTravel = visibleSize - bar.thumbLength;
            if (thumbTravel <= 0) return;

            const pointerDelta = event[bar.pointerProperty] - bar.dragStartPointer;
            container[bar.scrollProperty] = bar.dragStartScroll + (pointerDelta * scrollRange) / thumbTravel;
        });

        function stopDragging() {
            bar.dragging = false;
            modifyClass(bar.track, "dragging", "remove");
            showOverlayScrollbar(bar);
        }
        bar.thumb.addEventListener("pointerup", stopDragging);
        bar.thumb.addEventListener("pointercancel", stopDragging);

        // --- clicking the empty track jumps one page toward the click
        bar.track.addEventListener("pointerdown", function (event) {
            if (event.button !== 0 || bar.container === null) return;
            event.preventDefault();

            const thumbStart = bar.thumb.getBoundingClientRect()[bar.startEdge];
            const pageSize = bar.container[bar.sizeProperty];
            if (event[bar.pointerProperty] < thumbStart) {
                bar.container[bar.scrollProperty] -= pageSize;
            } else {
                bar.container[bar.scrollProperty] += pageSize;
            }
        });

        // The bar floats above the container, so the wheel would scroll the wrong thing without this
        bar.track.addEventListener(
            "wheel",
            function (event) {
                if (bar.container === null) return;
                event.preventDefault();
                if (bar.isVertical) {
                    bar.container.scrollTop += event.deltaY;
                } else {
                    // Same as the onwheel handlers in index.html: up/down wheel -> left/right scroll
                    bar.container.scrollLeft += event.deltaX + event.deltaY;
                }
            },
            { passive: false },
        );
    }
});

// "scroll" doesn't bubble, but capture (true) still sees it from every element on the page
document.addEventListener(
    "scroll",
    function (event) {
        const scrolled = event.target;
        if (!(scrolled instanceof Element)) return; // the document itself

        for (let i = 0; i < overlayScrollbars.length; i++) {
            const bar = overlayScrollbars[i];
            if (bar.track === null) continue;
            if (bar.container !== scrolled && !isOverlayScrollable(scrolled, bar)) continue;

            setOverlayScrollbarContainer(bar, scrolled);
            updateOverlayScrollbar(bar);
            showOverlayScrollbar(bar);
        }
    },
    true,
);

// Moving the mouse over a scrollable area shows its bars, like Firefox
document.addEventListener("pointermove", function (event) {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest(".overlay-scrollbar")) return; // on a bar already, keep its container

    for (let i = 0; i < overlayScrollbars.length; i++) {
        const bar = overlayScrollbars[i];
        if (bar.track === null || bar.dragging) continue;

        // Nearest scrollable parent, so nested lists win over the panel around them
        let element = event.target;
        while (element !== null && element !== document.body && !isOverlayScrollable(element, bar)) {
            element = element.parentElement;
        }
        if (element === null || element === document.body) continue;

        setOverlayScrollbarContainer(bar, element);
        updateOverlayScrollbar(bar);
        showOverlayScrollbar(bar);
    }
});
