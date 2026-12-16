// Navigation is expanded by default without JavaScript.
for (const toggle of document.querySelectorAll(".mobile-toggle")) {
  const panel = document.getElementById(toggle.getAttribute("aria-controls"));
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    toggle.setAttribute("aria-expanded", toggle.getAttribute("aria-expanded") !== "true");
  });
  toggle.parentElement.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || toggle.getAttribute("aria-expanded") !== "true") return;
    if (event.target !== toggle && !panel.contains(event.target)) return;
    toggle.setAttribute("aria-expanded", "false");
    toggle.focus();
  });
}

// Reveal the explanation when the selected choice is near the fold.
document.getElementById("exercise-list")?.addEventListener("change", (event) => {
  const options = event.target.closest(".exercise-options");
  if (!options || options.getBoundingClientRect().bottom <= window.innerHeight) return;
  options.scrollIntoView({
    block: "nearest",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
});

const nextExercise = document.querySelector(".next-exercise");
if (nextExercise) {
  const exercises = document.querySelectorAll(".exercise");
  let current = 0;
  nextExercise.hidden = false;
  nextExercise.addEventListener("click", () => {
    exercises[current].hidden = true;
    current = (current + 1) % exercises.length;
    exercises[current].reset();
    exercises[current].hidden = false;
  });
}
