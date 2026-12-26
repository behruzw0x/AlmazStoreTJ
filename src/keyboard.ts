// Вақте клавиатура боз аст, панели поён пинҳон мешавад, то экран холӣ монад.
import './keyboard.css';

const TEXT_FIELD = 'textarea, input:not([type=file]):not([type=checkbox]):not([type=radio]):not([type=range])';
let width = window.innerWidth;
let fullHeight = window.innerHeight;

function update() {
  if (window.innerWidth !== width) { width = window.innerWidth; fullHeight = window.innerHeight; }
  fullHeight = Math.max(fullHeight, window.innerHeight);
  const visible = window.visualViewport?.height ?? window.innerHeight;
  const typing = document.activeElement?.matches(TEXT_FIELD) ?? false;
  // Агар клавиатура бо тугмаи «Бозгашт» пӯшида шавад, баландӣ барқарор мешавад ва панел бармегардад
  document.body.classList.toggle('keyboard-open', typing && fullHeight - visible > 140);
}

document.addEventListener('focusin', update);
document.addEventListener('focusout', () => window.setTimeout(update, 50));
window.visualViewport?.addEventListener('resize', update);
window.addEventListener('resize', update);
