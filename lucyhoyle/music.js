// A quiet music-box waltz. Only create the audio context on a visitor's request.
export function music(button) {
  if (!window.AudioContext) {
    button.hidden = true;
    return;
  }
  const chords = [[48,55,64], [45,52,60], [41,48,57], [43,50,59]];
  const tune = [76,79,84,83,79,76, 72,76,81,79,76,0, 77,76,72,69,72,76, 74,71,67,71,74,79];
  let context, timer, index = 0;
  function note(key, volume) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.frequency.value = 440 * 2 ** ((key - 69) / 12);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(.0001, now + 1.6);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(now + 1.6);
  }
  function beat() {
    if (tune[index]) note(tune[index], .045);
    note(chords[Math.floor(index / 6)][index % 3], .064);
    index = (index + 1) % tune.length;
  }
  button.onclick = () => {
    context ??= new AudioContext();
    if (timer) {
      clearInterval(timer);
      timer = null;
      context.suspend();
    } else {
      context.resume();
      beat();
      timer = setInterval(beat, 360);
    }
    button.setAttribute("aria-pressed", String(Boolean(timer)));
  };
}
