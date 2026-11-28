export function setAvatarState(state, label) {
  const stage = document.querySelector(".girl-stage");
  const status = document.getElementById("avatarStatus");
  if (stage) stage.dataset.state = state;
  if (status && label) status.textContent = label;
}

export function avatarGreeting() {
  setAvatarState("happy", "Eco is happy to see you");
  setTimeout(() => setAvatarState("idle", "Eco is listening"), 2200);
}
