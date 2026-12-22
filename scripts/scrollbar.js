/*
    Firefox style overlay scrollbars.

    This is mainly for chromium broswers since their scroll bars are ugly normally.
    They also take valubile space in small elements which there are a lot of in xland.

*/

const OVERLAY_SCROLLBAR_HIDE_DELAY = 1000; // ms with no scrolling or mouse movement before the bar fades
const OVERLAY_SCROLLBAR_MIN_THUMB = 24; // px, keeps the thumb grabbable on very long lists

// Each axis keeps the property names it needs, so the code below works for both without if/else everywhere
const overlayScrollbarAxes = [
    {
        isVertical: true,
        scrollProperty: "scrollTop",
        sizeProperty: "clientHeight",
        scrollSizeProperty: "scrollHeight",
        overflowProperty: "overflowY",
        pointerProperty: "clientY",
        startEdge: "top",
        axisClass: "vertical", // matches .overlay-scrollbar.vertical in style.css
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
    },
];

/*
    List of currently active scroll bars and which element their data
*/
const activeOverlayScrollbars = [];

/** Find which axis should a scroll bar be put on */
function isOverlayScrollable(element, axis) {
    // Get the overflow direction
    const overflow = getComputedStyle(element)[axis.overflowProperty];
    if (overflow !== "scroll" && overflow !== "auto") return false;

    // +1 because zoomed pages can report a 1px difference on elements that don't really scroll
    return element[axis.scrollSizeProperty] > element[axis.sizeProperty] + 1;
}

/** The bar already on this container for this axis, or null */
function findOverlayScrollbar(container, axis) {
    for (let i = 0; i < activeOverlayScrollbars.length; i++) {
        const bar = activeOverlayScrollbars[i];
        if (bar.container === container && bar.axis === axis) return bar;
    }
    return null;
}

/*
    Watches every container that has a bar. Going display:none or being removed changes its size
    to 0, so this catches screen switches no matter which code hid the element.
    It also keeps bars lined up when their container resizes.
*/
const overlayScrollbarObserver = new ResizeObserver(function (entries) {
    for (let i = 0; i < entries.length; i++) {
        // Backwards, since updating can delete a bar from the list
        for (let j = activeOverlayScrollbars.length - 1; j >= 0; j--) {
            const bar = activeOverlayScrollbars[j];
            if (bar.container === entries[i].target) updateOverlayScrollbar(bar);
        }
    }
});

/** Make a bar for this container + axis, with its drag, click and wheel handling */
function createOverlayScrollbar(container, axis) {
    const bar = {
        axis: axis,
        container: container,
        track: makeElement("div", "overlay-scrollbar " + axis.axisClass),
        thumb: makeElement("div", "overlay-scrollbar-thumb"),
        thumbLength: 0,
        hideTimer: 0,
        dragging: false,
        dragStartPointer: 0,
        dragStartScroll: 0,
    };
    bar.track.append(bar.thumb);

    // --- dragging the thumb
    bar.thumb.addEventListener("pointerdown", function (event) {
        if (event.button !== 0) return;
        event.preventDefault(); // stops text from getting selected while dragging
        event.stopPropagation(); // don't let the track treat this as a "jump a page" click

        bar.dragging = true;
        bar.dragStartPointer = event[axis.pointerProperty];
        bar.dragStartScroll = container[axis.scrollProperty];
        modifyClass(bar.track, "dragging", "add");
        bar.thumb.setPointerCapture(event.pointerId); // keep getting moves even when the mouse leaves the bar
    });

    bar.thumb.addEventListener("pointermove", function (event) {
        if (!bar.dragging) return;

        // How far the thumb can travel vs how far the content can scroll
        const visibleSize = container[axis.sizeProperty];
        const scrollRange = container[axis.scrollSizeProperty] - visibleSize;
        const thumbTravel = visibleSize - bar.thumbLength;
        if (thumbTravel <= 0) return;

        const pointerDelta = event[axis.pointerProperty] - bar.dragStartPointer;
        container[axis.scrollProperty] =
            bar.dragStartScroll + (pointerDelta * scrollRange) / thumbTravel;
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
        if (event.button !== 0) return;
        event.preventDefault();

        const thumbStart = bar.thumb.getBoundingClientRect()[axis.startEdge];
        const pageSize = container[axis.sizeProperty];
        if (event[axis.pointerProperty] < thumbStart) {
            container[axis.scrollProperty] -= pageSize;
        } else {
            container[axis.scrollProperty] += pageSize;
        }
    });

    // The bar floats above the container, so the wheel would scroll the wrong thing without this
    bar.track.addEventListener(
        "wheel",
        function (event) {
            event.preventDefault();
            if (axis.isVertical) {
                container.scrollTop += event.deltaY;
            } else {
                // Same as the onwheel handlers in index.html: up/down wheel -> left/right scroll
                container.scrollLeft += event.deltaX + event.deltaY;
            }
        },
        { passive: false },
    );

    // Delete the bar once its fade out finishes. The thumb's width transition bubbles up here too,
    // so only the track's own opacity counts, and only if it wasn't shown again mid fade.
    bar.track.addEventListener("transitionend", function (event) {
        if (event.target !== bar.track || event.propertyName !== "opacity") return;
        if (hasClass(bar.track, "fading")) removeOverlayScrollbar(bar);
    });

    document.body.append(bar.track);
    activeOverlayScrollbars.push(bar);
    overlayScrollbarObserver.observe(container);
    return bar;
}

/** Delete the bar right away and stop watching its container */
function removeOverlayScrollbar(bar) {
    clearTimeout(bar.hideTimer);
    bar.track.remove();

    const index = activeOverlayScrollbars.indexOf(bar);
    if (index !== -1) activeOverlayScrollbars.splice(index, 1);

    // The other axis's bar might still be on the same container
    for (let i = 0; i < activeOverlayScrollbars.length; i++) {
        if (activeOverlayScrollbars[i].container === bar.container) return;
    }
    overlayScrollbarObserver.unobserve(bar.container);
}

/** Move the track and thumb to match the container's position and scroll amount */
function updateOverlayScrollbar(bar) {
    const container = bar.container;
    const axis = bar.axis;

    // The container was hidden (screen switch, .hide) or removed (inspector closed).
    // Delete instead of fading, otherwise the bar lingers over whatever screen replaced it.
    if (!container.isConnected || !container.checkVisibility()) {
        removeOverlayScrollbar(bar);
        return;
    }

    const visibleSize = container[axis.sizeProperty];
    const scrollRange = container[axis.scrollSizeProperty] - visibleSize;
    if (scrollRange <= 0) {
        modifyClass(bar.track, "fading", "add"); // content shrank, nothing to scroll anymore
        return;
    }

    // clientTop/clientLeft skip the border, so the bar sits inside it like a real scrollbar
    const rect = container.getBoundingClientRect();
    let trackX = rect.left + container.clientLeft;
    let trackY = rect.top + container.clientTop;
    if (axis.isVertical) {
        trackX += container.clientWidth; // right edge, the CSS translate pulls it back inside
    } else {
        trackY += container.clientHeight; // bottom edge
    }

    bar.thumbLength = Math.max(
        OVERLAY_SCROLLBAR_MIN_THUMB,
        (visibleSize * visibleSize) / container[axis.scrollSizeProperty],
    );
    const thumbOffset =
        ((visibleSize - bar.thumbLength) * container[axis.scrollProperty]) / scrollRange;

    bar.track.style.setProperty("--track-x", trackX + "px");
    bar.track.style.setProperty("--track-y", trackY + "px");
    bar.track.style.setProperty("--track-length", visibleSize + "px");
    bar.track.style.setProperty("--thumb-length", bar.thumbLength + "px");
    bar.track.style.setProperty("--thumb-offset", thumbOffset + "px");
}

/** Show the bar (cancelling a fade in progress) and restart its fade out timer */
function showOverlayScrollbar(bar) {
    modifyClass(bar.track, "fading", "remove");
    clearTimeout(bar.hideTimer);
    bar.hideTimer = setTimeout(function () {
        // Like Firefox: stay visible while the mouse is on the bar or dragging it
        if (bar.dragging || bar.track.matches(":hover")) {
            showOverlayScrollbar(bar);
            return;
        }
        modifyClass(bar.track, "fading", "add"); // transitionend deletes it after the fade
    }, OVERLAY_SCROLLBAR_HIDE_DELAY);
}

/** Show the container's bar for this axis, making one if it doesn't have one yet */
function showOverlayScrollbarFor(container, axis) {
    let bar = findOverlayScrollbar(container, axis);
    if (bar === null) bar = createOverlayScrollbar(container, axis);

    updateOverlayScrollbar(bar);
    if (activeOverlayScrollbars.includes(bar)) showOverlayScrollbar(bar); // update may have deleted it
}

// "scroll" doesn't bubble, but capture (true) still sees it from every element on the page
document.addEventListener(
    "scroll",
    function (event) {
        const scrolled = event.target;
        if (!(scrolled instanceof Element)) return; // the document itself

        for (let i = 0; i < overlayScrollbarAxes.length; i++) {
            const axis = overlayScrollbarAxes[i];
            const hasBar = findOverlayScrollbar(scrolled, axis) !== null;
            if (!hasBar && !isOverlayScrollable(scrolled, axis)) continue;

            showOverlayScrollbarFor(scrolled, axis);
        }
    },
    true,
);

// Moving the mouse over a scrollable area shows its bars, like Firefox
document.addEventListener("pointermove", function (event) {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest(".overlay-scrollbar")) return; // on a bar (or dragging one)

    // Keep fading bars stuck to their container if it moved (dragged inspector window)
    for (let i = activeOverlayScrollbars.length - 1; i >= 0; i--) {
        updateOverlayScrollbar(activeOverlayScrollbars[i]);
    }

    for (let i = 0; i < overlayScrollbarAxes.length; i++) {
        const axis = overlayScrollbarAxes[i];

        // Nearest scrollable parent, so nested lists win over the panel around them
        let element = event.target;
        while (
            element !== null &&
            element !== document.body &&
            !isOverlayScrollable(element, axis)
        ) {
            element = element.parentElement;
        }
        if (element === null || element === document.body) continue;

        showOverlayScrollbarFor(element, axis);
    }
});
