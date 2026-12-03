
// Theme toggle
const themeButton = document.getElementById("theme-toggle-button");

themeButton.addEventListener("click", () => {
    const isDark = document.documentElement.classList.toggle("dark");

    localStorage.setItem("theme", isDark ? "dark" : "light");
});

// Mobile navigation
const hamburgerButton = document.getElementById("hamburger-button");
const closeButton = document.getElementById("close-menu-button");
const mobileMenu = document.getElementById("mobile-navigation-menu");

const swipeThreshold = 70;
const edgeThreshold = 30;

let touchStartX = 0;
let touchStartY = 0;
let isMenuOpen = false;
let previousFocus = null;

function openMenu() {
    if (window.innerWidth >= 768 || isMenuOpen) {
        return;
    }

    isMenuOpen = true;
    previousFocus = document.activeElement;

    mobileMenu.removeAttribute("inert");
    mobileMenu.classList.remove("-translate-x-full", "invisible");
    mobileMenu.classList.add("translate-x-0");

    hamburgerButton.setAttribute("aria-expanded", "true");
    document.body.classList.add("overflow-hidden");

    closeButton.focus();
}

function closeMenu(restoreFocus = true) {
    if (!isMenuOpen) {
        return;
    }

    isMenuOpen = false;

    // Move focus outside the menu before hiding it
    if (mobileMenu.contains(document.activeElement)) {
        if (restoreFocus && window.innerWidth < 768) {
            hamburgerButton.focus();
        } else {
            document.activeElement.blur();
        }
    }

    mobileMenu.classList.remove("translate-x-0");
    mobileMenu.classList.add("-translate-x-full", "invisible");
    mobileMenu.setAttribute("inert", "");

    hamburgerButton.setAttribute("aria-expanded", "false");
    document.body.classList.remove("overflow-hidden");
}

// Buttons
hamburgerButton.addEventListener("click", openMenu);
closeButton.addEventListener("click", () => closeMenu());

// Navigation links
mobileMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => closeMenu(false));
});

// Keyboard
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isMenuOpen) {
        closeMenu();
    }
});

// Responsive
window.addEventListener("resize", () => {
    if (window.innerWidth >= 768 && isMenuOpen) {
        closeMenu(false);
    }
});

// Touch gestures
function handleTouchStart(event) {
    if (event.touches.length !== 1) {
        return;
    }

    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
}

function handleTouchEnd(event) {
    if (!event.changedTouches.length) {
        return;
    }

    const deltaX = event.changedTouches[0].clientX - touchStartX;
    const deltaY = event.changedTouches[0].clientY - touchStartY;

    if (window.innerWidth >= 768) {
        return;
    }

    if (Math.abs(deltaX) < swipeThreshold || Math.abs(deltaX) <= Math.abs(deltaY)) {
        return;
    }

    // Swipe right from the left edge to open
    if (!isMenuOpen && touchStartX <= edgeThreshold && deltaX > 0) {
        openMenu();
    }

    // Swipe left to close
    if (isMenuOpen && deltaX < 0) {
        closeMenu();
    }
}

// Open from the left edge
document.addEventListener("touchstart", handleTouchStart, { passive: true });

document.addEventListener("touchend", handleTouchEnd, { passive: true });

// Initial state
mobileMenu.setAttribute("inert", "");
