/* Dino Land — start screen and boot */
document.addEventListener('DOMContentLoaded', () => {
  Game.init();

  document.getElementById('start-dinos').innerHTML = ['trex', 'brachio', 'ptera']
    .map((id, i) => `<div class="sd" style="animation-delay:${i * 0.2}s">${Art.dino(SPECIES_BY_ID[id])}</div>`).join('');

  let hasSave = false;
  try { hasSave = !!localStorage.getItem('dinoland-v1'); } catch (_) {}
  const newBtn = document.getElementById('new-btn');
  if (hasSave) { newBtn.hidden = false; document.getElementById('play-btn').textContent = '▶ Keep Playing!'; }
  newBtn.addEventListener('click', () => UI.reset());

  document.getElementById('play-btn').addEventListener('click', () => {
    Sound.init();
    Game.start();
    if (Sound.musicOn) Sound.startMusic();
    Sound.play('hatch');
    Sound.speak('Welcome to Dino Land!');
    document.getElementById('start').classList.add('gone');
  });
});
