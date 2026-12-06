/************************
* THEME TOGGLE BEHAVIOR *
************************/

const themeToggleButton = document.getElementById("theme-toggle-button");
const themeButtonIcon = document.getElementById("theme-button-icon");

// Update theme icon.
function updateThemeButtonIcon() {
  const isDark = document.documentElement.classList.contains("dark");

  const sunIcon = themeButtonIcon.querySelector(".bi-sun-fill");
  const moonIcon = themeButtonIcon.querySelector(".bi-moon-fill");

  sunIcon.classList.toggle("-rotate-90", !isDark);
  sunIcon.classList.toggle("rotate-0", isDark);
  sunIcon.classList.toggle("opacity-0", !isDark);
  sunIcon.classList.toggle("opacity-100", isDark);

  moonIcon.classList.toggle("rotate-0", !isDark);
  moonIcon.classList.toggle("rotate-90", isDark);
  moonIcon.classList.toggle("opacity-100", !isDark);
  moonIcon.classList.toggle("opacity-0", isDark);
}

updateThemeButtonIcon();

themeToggleButton.addEventListener("click", () => {
  const isDark = document.documentElement.classList.toggle("dark");

  // Save theme preference for future visits.
  localStorage.setItem("theme", isDark ? "dark" : "light");

  updateThemeButtonIcon();
});


/***********************
* MOBILE MENU BEHAVIOR *
***********************/

const hamburgerButton = document.getElementById("mobile-menu-toggle-button");
const hamburgerIcon = document.getElementById("hamburger-icon");
const mobileMenu = document.getElementById("mobile-menu");

const mobileBreakpoint = 1280;
let isMenuOpen = false;

// Update hamburger icon.
function updateHamburgerIcon() {
  const menuIcon = hamburgerIcon.querySelector(".bi-list");
  const closeIcon = hamburgerIcon.querySelector(".bi-x");

  menuIcon.classList.toggle("rotate-90", isMenuOpen);
  menuIcon.classList.toggle("rotate-0", !isMenuOpen);
  menuIcon.classList.toggle("opacity-0", isMenuOpen);
  menuIcon.classList.toggle("opacity-100", !isMenuOpen);

  closeIcon.classList.toggle("rotate-0", isMenuOpen);
  closeIcon.classList.toggle("-rotate-90", !isMenuOpen);
  closeIcon.classList.toggle("opacity-100", isMenuOpen);
  closeIcon.classList.toggle("opacity-0", !isMenuOpen);
}

// Toggle mobile menu.
function toggleMobileMenu(open) {
  if (open && window.innerWidth >= mobileBreakpoint) {
    return;
  }

  if (isMenuOpen === open) {
    return;
  }

  isMenuOpen = open;

  // Restore focus before hiding the menu.
  if (!open && mobileMenu.contains(document.activeElement)) {
    hamburgerButton.focus();
  }

  mobileMenu.classList.toggle("translate-x-0", open);
  mobileMenu.classList.toggle("-translate-x-full", !open);
  mobileMenu.classList.toggle("invisible", !open);
  mobileMenu.inert = !open;

  hamburgerButton.setAttribute("aria-expanded", String(open));
  hamburgerButton.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");

  // Prevent scrolling behind the open menu.
  document.body.classList.toggle("overflow-hidden", open);

  updateHamburgerIcon();
}

// Hamburger button.
hamburgerButton.addEventListener("click", () => {
  toggleMobileMenu(!isMenuOpen);
});

// Navigation links.
mobileMenu.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    toggleMobileMenu(false);
  });
});

// Keyboard navigation.
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && isMenuOpen) {
    toggleMobileMenu(false);
  }
});

// Responsive.
window.addEventListener("resize", () => {
  if (window.innerWidth >= mobileBreakpoint) {
    toggleMobileMenu(false);
  }
});

// Initial state.
mobileMenu.inert = true;
updateHamburgerIcon();


/***********************
* TEXT ROTATE BEHAVIOR *
***********************/

const textRotate = document.getElementById("text-rotate");
const words = textRotate.children;

let currentWord = 0;

function resetTextRotation() {
  textRotate.style.transition = "none";
  textRotate.style.transform = "translateY(0)";
  currentWord = 0;

  void textRotate.offsetHeight;
  textRotate.style.removeProperty("transition");
}

function rotateText() {
  if (document.hidden || words.length < 2) return;

  // Recover even if transitionend was missed.
  if (currentWord >= words.length - 1) resetTextRotation();

  currentWord++;

  // Percentages are relative to the full column height.
  textRotate.style.transform = `translateY(-${currentWord * 100 / words.length}%)`;
}

textRotate.addEventListener("transitionend", (event) => {
  if (event.target === textRotate && event.propertyName === "transform" && currentWord === words.length - 1) {
    resetTextRotation();
  }
});

document.addEventListener("visibilitychange", resetTextRotation);
window.addEventListener("pageshow", resetTextRotation);

// Rotate every 2 seconds.
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  setInterval(rotateText, 2000);
}


/**************************
* LOCATION GLOBE BEHAVIOR *
**************************/

Promise.all([
  import("https://cdn.jsdelivr.net/npm/d3-geo@3.1.1/+esm"),
  import("https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/+esm"),
  fetch("https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json").then((response) => {
    if (!response.ok) {
      throw new Error("World map could not be loaded.");
    }

    return response.json();
  }),
]).then(([{ geoOrthographic, geoPath }, { mesh }, world]) => {
  const canvas = document.getElementById("location-globe");
  const host = document.getElementById("globe-container");
  const resetButton = document.getElementById("globe-reset");

  if (!canvas || !host || !resetButton) return;

  const context = canvas.getContext("2d");

  if (!context) return;

  const SPEED = 3;
  const PAUSE_DURATION = 15000;
  const RECENTER_DURATION = 800;

  const initialRotation = [4.4861, -48.3904];
  const rotation = [...initialRotation];
  const brest = {
    type: "Point",
    coordinates: [-4.4861, 48.3904],
  };

  const coasts = mesh(world, world.objects.land);
  const borders = mesh(world, world.objects.countries, (a, b) => a !== b);

  const front = geoOrthographic().clipAngle(90).precision(0.3);
  const back = geoOrthographic().reflectX(true).clipAngle(90).precision(0.3);
  const frontPath = geoPath(front, context).pointRadius(3);
  const backPath = geoPath(back, context);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let width = 0;
  let height = 0;
  let pointer = null;
  let recenter = null;
  let frameId = null;
  let lastFrame = null;
  let suspendedAt = null;
  let pauseUntil = 0;
  let onScreen = true;

  function stroke(path, geometry, opacity, thickness) {
    context.beginPath();
    path(geometry);
    context.globalAlpha = opacity;
    context.lineWidth = thickness;
    context.stroke();
  }

  function draw(time = performance.now()) {
    if (!width || !height) return;

    front.rotate(rotation);
    back.rotate([rotation[0] + 180, -rotation[1]]);

    context.clearRect(0, 0, width, height);
    context.save();
    context.beginPath();
    context.arc(width / 2, height / 2, front.scale(), 0, Math.PI * 2);
    context.clip();

    const isDark = document.documentElement.classList.contains("dark");

    context.strokeStyle = isDark ? "#fafafa" : "#18181b";
    context.lineJoin = "round";

    stroke(backPath, coasts, 0.12, 0.7);
    stroke(frontPath, borders, 0.3, 0.6);
    stroke(frontPath, coasts, 0.9, 0.5);

    context.beginPath();
    context.arc(width / 2, height / 2, front.scale(), 0, Math.PI * 2);
    context.globalAlpha = 0.4;
    context.lineWidth = 0.8;
    context.stroke();

    context.beginPath();
    frontPath(brest);
    context.globalAlpha = reducedMotion.matches
      ? 1
      : 0.45 + 0.55 * (1 + Math.cos(time * Math.PI * 2 / 2400)) / 2;
    context.fillStyle = "#dc2626";
    context.fill();

    context.restore();
  }

  function resize() {
    width = host.clientWidth;
    height = host.clientHeight;

    if (!width || !height) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    [front, back].forEach((projection) => {
      projection
        .translate([width / 2, height / 2])
        .scale(Math.min(width, height) * 0.46);
    });

    draw();
  }

  // One animation loop, with a maximum of 30 drawings per second.
  function animate(time) {
    frameId = null;

    if (document.hidden || !onScreen || reducedMotion.matches) return;

    if (lastFrame === null || time - lastFrame >= 1000 / 30) {
      const elapsed = lastFrame === null
        ? 0
        : Math.min((time - lastFrame) / 1000, 0.1);

      lastFrame = time;

      if (recenter) {
        const progress = Math.max(
          0,
          Math.min(1, (time - recenter.startedAt) / RECENTER_DURATION)
        );

        const eased = progress * progress * (3 - 2 * progress);

        rotation[0] = recenter.from[0] + recenter.longitude * eased;
        rotation[1] = recenter.from[1]
          + (initialRotation[1] - recenter.from[1]) * eased;

        if (progress === 1) {
          rotation[0] = initialRotation[0];
          rotation[1] = initialRotation[1];
          recenter = null;
          pauseUntil = time + PAUSE_DURATION;
        }
      } else if (!pointer && time >= pauseUntil) {
        rotation[0] = (rotation[0] + SPEED * elapsed) % 360;
      }

      draw(time);
    }

    frameId = requestAnimationFrame(animate);
  }

  // Stop when hidden and resume without a rotation jump.
  function syncAnimation() {
    const now = performance.now();

    if (document.hidden || !onScreen || reducedMotion.matches) {
      if (frameId !== null) cancelAnimationFrame(frameId);

      frameId = null;
      lastFrame = null;

      if (suspendedAt === null) suspendedAt = now;

      return;
    }

    if (suspendedAt !== null) {
      if (recenter) {
        recenter.startedAt += now - Math.max(suspendedAt, recenter.startedAt);
      }

      suspendedAt = null;
    }

    if (frameId === null) {
      frameId = requestAnimationFrame(animate);
    }
  }

  function rotate(dx, dy) {
    recenter = null;
    pauseUntil = performance.now() + PAUSE_DURATION;
    rotation[0] = (rotation[0] + dx) % 360;
    rotation[1] = Math.max(-89.5, Math.min(89.5, rotation[1] + dy));

    draw();
  }

  // Mouse and touch controls.
  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;

    recenter = null;

    pointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };

    canvas.setPointerCapture(event.pointerId);
    canvas.focus({ preventScroll: true });
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!pointer || event.pointerId !== pointer.id) return;

    rotate(
      (event.clientX - pointer.x) * 0.6,
      -(event.clientY - pointer.y) * 0.6
    );

    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });

  function endDrag(event) {
    if (!pointer || event.pointerId !== pointer.id) return;

    pointer = null;
    pauseUntil = performance.now() + PAUSE_DURATION;
  }

  ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => {
    canvas.addEventListener(type, endDrag);
  });

  canvas.addEventListener("keydown", (event) => {
    const directions = {
      ArrowLeft: [-8, 0],
      ArrowRight: [8, 0],
      ArrowUp: [0, 8],
      ArrowDown: [0, -8],
    };

    if (!directions[event.key]) return;

    event.preventDefault();
    rotate(...directions[event.key]);
  });

  // Recenter smoothly, then hold Brest for 15 seconds.
  resetButton.addEventListener("click", () => {
    const now = performance.now();

    if (reducedMotion.matches) {
      rotation[0] = initialRotation[0];
      rotation[1] = initialRotation[1];
      recenter = null;
      pauseUntil = now + PAUSE_DURATION;
      draw();

      return;
    }

    const difference = initialRotation[0] - rotation[0];

    recenter = {
      from: [...rotation],
      longitude: ((difference % 360) + 540) % 360 - 180,
      startedAt: now,
    };

    syncAnimation();
  });

  new ResizeObserver(resize).observe(host);

  new MutationObserver(() => draw()).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    syncAnimation();
  }).observe(canvas);

  document.addEventListener("visibilitychange", syncAnimation);

  window.addEventListener("pageshow", () => {
    lastFrame = null;
    syncAnimation();
  });

  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches && recenter) {
      rotation[0] = initialRotation[0];
      rotation[1] = initialRotation[1];
      recenter = null;
      pauseUntil = performance.now() + PAUSE_DURATION;
    }

    draw();
    syncAnimation();
  });

  resize();
  syncAnimation();
}).catch((error) => {
  console.error("Error initializing globe:", error);
});


/*****************************
* GITHUB STATISTICS BEHAVIOR *
*****************************/

const GITHUB_USER = "fchavonet";
const CACHE_KEY = "github_stats_cache";
const ETAG_KEY_USER = "github_etag_user";
const ETAG_KEY_REPOS = "github_etag_repos";
const EXPIRATION_KEY = "github_stats_expiration";

// Cache expiration duration: 24 hours.
const CACHE_DURATION = 24 * 60 * 60 * 1000;

// Fetch data with conditional request using ETag.
async function fetchWithEtag(url, etagKey) {
  const headers = { "Accept": "application/vnd.github.v3+json" };
  const savedEtag = localStorage.getItem(etagKey);

  if (savedEtag) {
    headers["If-None-Match"] = savedEtag;
  }

  const response = await fetch(url, { headers: headers });

  if (response.status === 304) {
    // Resource has not changed since last fetch.
    return null;
  }

  if (!response.ok) {
    throw new Error("GitHub API error (" + response.status + ")");
  }

  const newEtag = response.headers.get("ETag");

  if (newEtag) {
    localStorage.setItem(etagKey, newEtag);
  }

  const data = await response.json();
  return data;
}

// Fetch GitHub stats or use cached data.
async function updateGitHubStats() {
  const now = Date.now();
  const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
  const expiration = parseInt(localStorage.getItem(EXPIRATION_KEY) || "0", 10);

  // Use cached stats if still valid.
  if (cached && now < expiration) {
    displayStats(cached);
    populateProjectStars(cached.repos);
    return;
  }

  try {
    // Fetch user and repo data from GitHub.
    const [userData, reposData] = await Promise.all([
      fetchWithEtag("https://api.github.com/users/" + GITHUB_USER, ETAG_KEY_USER),
      fetchWithEtag("https://api.github.com/users/" + GITHUB_USER + "/repos?per_page=100", ETAG_KEY_REPOS)
    ]);

    // If no new data and cache is available, use cache.
    if (userData === null && reposData === null && cached) {
      displayStats(cached);
      populateProjectStars(cached.repos);
      localStorage.setItem(EXPIRATION_KEY, now + CACHE_DURATION);
      return;
    }

    const finalUser = userData || cached.user;
    const finalRepos = reposData || cached.repos;

    // Count total stars across all repositories.
    let totalStars = 0;
    for (let repo of finalRepos) {
      totalStars += repo.stargazers_count;
    }

    // Store relevant stats.
    const stats = {
      user: {
        public_repos: finalUser.public_repos,
        followers: finalUser.followers
      },
      repos: finalRepos,
      stars: totalStars
    };

    // Save to localStorage for 24h.
    localStorage.setItem(CACHE_KEY, JSON.stringify(stats));
    localStorage.setItem(EXPIRATION_KEY, now + CACHE_DURATION);

    // Display data in DOM.
    displayStats(stats);
    populateProjectStars(finalRepos);

  } catch (error) {
    console.error("Error updating GitHub statistics:", error);
    document.getElementById("repo-count").textContent = "...";
    document.getElementById("followers-count").textContent = "...";
    document.getElementById("stars-count").textContent = "...";
  }
}

// Update DOM elements with stats.
function displayStats(stats) {
  document.getElementById("repo-count").textContent = stats.user.public_repos;
  document.getElementById("followers-count").textContent = stats.user.followers;
  document.getElementById("stars-count").textContent = stats.stars;
}

// Fetch and display stars for each GitHub project card.
function populateProjectStars(repos) {
  const links = document.querySelectorAll("a[data-repo]");
  for (let link of links) {
    const repoName = link.dataset.repo;
    let count = "—";
    for (let repo of repos) {
      if (repo.name === repoName) {
        count = repo.stargazers_count;
        break;
      }
    }
    const placeholder = link.querySelector(".stars-placeholder");
    placeholder.textContent = count;
  }
}

updateGitHubStats();


/**************************
* YEAR COPYRIGHT BEHAVIOR *
**************************/

const year = document.getElementById("year");
year.textContent = new Date().getFullYear();
