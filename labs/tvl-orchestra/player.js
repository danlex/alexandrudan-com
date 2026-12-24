const player = document.querySelector('audio');
const label = document.querySelector('#track');
const cursor = document.querySelector('.roll i');
const tracks = document.querySelectorAll('[data-track]');
const screenBox = document.querySelector('#screen');
function progress() {
  cursor.style.left = Math.min(100, player.currentTime / 12 * 100) + '%';
}
player.addEventListener('timeupdate', progress);
player.addEventListener('play', () => {
  if (screenBox.querySelector('iframe')) screenBox.innerHTML = poster;
  label.textContent = player.getAttribute('aria-label');
});
const poster = screenBox.innerHTML;
tracks.forEach(button => button.addEventListener('click', () => {
  tracks.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  player.src = button.dataset.track + '.mp3';
  player.setAttribute('aria-label', button.textContent);
  label.textContent = button.textContent;
  progress();
  player.play().catch(() => { if (player.paused) label.textContent = 'Press play to hear this part.'; });
}));
document.addEventListener('click', event => {
  const cue = event.target.closest('a[data-time]');
  if (!cue || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  player.pause();
  const film = document.createElement('iframe');
  film.title = 'Adolfo Fumagalli — Gran Fantasia Militare, TVL Orchestra';
  film.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  film.allowFullscreen = true;
  film.src = 'https://www.youtube-nocookie.com/embed/h644c6s_flU?autoplay=1&start=' + cue.dataset.time;
  screenBox.replaceChildren(film);
  screenBox.scrollIntoView({block:'center'});
});
