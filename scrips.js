
// Theme toggle
const themeButton = document.getElementById("theme-toggle-button");

themeButton.addEventListener("click", () => {
    const isDark = document.documentElement.classList.toggle("dark");

    localStorage.setItem("theme", isDark ? "dark" : "light");
});

// Mobile navigation
const hamburgerButton = document.getElementById("hamburger-button");
const hamburgerIcon = document.getElementById("hamburger-icon");
const mobileMenu = document.getElementById("mobile-navigation-menu");

const mobileBreakpoint = 1024;
const swipeThreshold = 70;
const edgeThreshold = 30;

let touchStartX = null;
let touchStartY = null;
let isMenuOpen = false;
let previousFocus = null;

function openMenu() {
    if (window.innerWidth >= mobileBreakpoint || isMenuOpen) {
        return;
    }

    isMenuOpen = true;
    previousFocus = document.activeElement;

    mobileMenu.removeAttribute("inert");
    mobileMenu.classList.remove("-translate-x-full", "invisible");
    mobileMenu.classList.add("translate-x-0");

    hamburgerIcon.classList.replace("bi-list", "bi-x");
    hamburgerButton.setAttribute("aria-label", "Fermer le menu");
    hamburgerButton.setAttribute("aria-expanded", "true");

    document.body.classList.add("overflow-hidden");
}

function closeMenu(restoreFocus = true) {
    if (!isMenuOpen) {
        return;
    }

    isMenuOpen = false;

    // Move focus outside the menu before hiding it
    if (mobileMenu.contains(document.activeElement)) {
        if (restoreFocus && window.innerWidth < mobileBreakpoint) {
            hamburgerButton.focus();
        } else if (previousFocus && previousFocus.isConnected && previousFocus.getClientRects().length > 0) {
            previousFocus.focus();
        } else {
            document.activeElement.blur();
        }
    }

    mobileMenu.classList.remove("translate-x-0");
    mobileMenu.classList.add("-translate-x-full", "invisible");
    mobileMenu.setAttribute("inert", "");

    hamburgerIcon.classList.replace("bi-x", "bi-list");
    hamburgerButton.setAttribute("aria-label", "Ouvrir le menu");
    hamburgerButton.setAttribute("aria-expanded", "false");

    document.body.classList.remove("overflow-hidden");
}

// Hamburger button
hamburgerButton.addEventListener("click", () => {
    if (isMenuOpen) {
        closeMenu();
    } else {
        openMenu();
    }
});

// Navigation links
mobileMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => closeMenu(false));
});

// Keyboard
document.addEventListener("keydown", (event) => {
    if (!isMenuOpen) {
        return;
    }

    if (event.key === "Escape") {
        closeMenu();
    }

    if (event.key === "Tab") {
        const focusableElements = [
            ...mobileMenu.querySelectorAll("a[href]"),
            hamburgerButton,
            themeButton
        ];

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (event.shiftKey && document.activeElement === firstElement) {
            event.preventDefault();
            lastElement.focus();
        } else if (!event.shiftKey && document.activeElement === lastElement) {
            event.preventDefault();
            firstElement.focus();
        }
    }
});

// Responsive
window.addEventListener("resize", () => {
    if (window.innerWidth >= mobileBreakpoint && isMenuOpen) {
        closeMenu(false);
    }
});

// Touch gestures
function handleTouchStart(event) {
    if (event.touches.length !== 1) {
        touchStartX = null;
        touchStartY = null;
        return;
    }

    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
}

function handleTouchEnd(event) {
    if (touchStartX === null || touchStartY === null) {
        return;
    }

    if (!event.changedTouches.length || window.innerWidth >= mobileBreakpoint) {
        touchStartX = null;
        touchStartY = null;
        return;
    }

    const deltaX = event.changedTouches[0].clientX - touchStartX;
    const deltaY = event.changedTouches[0].clientY - touchStartY;

    if (Math.abs(deltaX) >= swipeThreshold && Math.abs(deltaX) > Math.abs(deltaY)) {
        // Swipe right from the left edge to open
        if (!isMenuOpen && touchStartX <= edgeThreshold && deltaX > 0) {
            openMenu();
        }

        // Swipe left to close
        if (isMenuOpen && deltaX < 0) {
            closeMenu();
        }
    }

    touchStartX = null;
    touchStartY = null;
}

// Touch events
document.addEventListener("touchstart", handleTouchStart, { passive: true });
document.addEventListener("touchend", handleTouchEnd, { passive: true });

document.addEventListener("touchcancel", () => {
    touchStartX = null;
    touchStartY = null;
}, { passive: true });

// Initial state
mobileMenu.setAttribute("inert", "");
