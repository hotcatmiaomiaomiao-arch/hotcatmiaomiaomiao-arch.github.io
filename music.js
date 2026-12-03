const button = document.querySelector('#sound');
const audio = document.createElement('audio');
audio.id = 'background-music';
audio.src = 'assets/audio/dreamcore-apartment.mp3';
audio.preload = 'metadata';
audio.loop = true;
audio.volume = 0.35;
document.body.append(audio);

const preferenceKey = 'hotcat-music-enabled';
let enabled = true;
try { enabled = localStorage.getItem(preferenceKey) !== 'false'; } catch {}
let inProject = /^#project-[1-4]$/.test(location.hash);

function updateButton() {
 const playing = !audio.paused;
 button.textContent = playing ? 'Sound off' : 'Sound on';
 button.setAttribute('aria-pressed', String(playing));
 button.setAttribute('aria-label', playing ? 'Turn background music off' : 'Turn background music on');
}

function syncPlayback() {
 if (!enabled || inProject) {
  // Pause preserves the position, including when navigating back from a project.
  audio.pause();
  updateButton();
  return;
 }
 audio.play().then(() => {
  if (!enabled || inProject) audio.pause();
  updateButton();
 }).catch(updateButton); // A first visit may require a user gesture before sound.
}

export function setMusicProjectOpen(open) {
 inProject = open;
 syncPlayback();
}

button.addEventListener('click', () => {
 enabled = audio.paused;
 try { localStorage.setItem(preferenceKey, String(enabled)); } catch {}
 syncPlayback();
});

// Start after a genuine interaction if the browser refused autoplay. Never
// override a manual mute, or start music while entering a project.
document.addEventListener('click', event => {
 if (event.defaultPrevented || event.target.closest('#sound, .project-window, #project')) return;
 if (enabled && !inProject && audio.paused) syncPlayback();
});
audio.addEventListener('play', updateButton);
audio.addEventListener('pause', updateButton);
audio.addEventListener('error', updateButton);
updateButton();
