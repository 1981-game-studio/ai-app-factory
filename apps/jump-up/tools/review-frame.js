// Preview the game's result timelines with a shared clock for all characters.
function reviewFrame(variant, mode, phase, quiet, cue) {
  const studentCue = variant === STUDENT_CHARACTER ? cue : '';
  if (mode === 'flight') {
    return animationFrame({variant, flying:true, u:phase, age:0, clock:phase*3000,
      last:'', combo:0, duration:3, quiet, studentCue});
  }
  if (mode === 'missReturn' || mode === 'comboReturn') {
    const miss = mode === 'missReturn';
    const age = Math.round(phase * 2000);
    return animationFrame({variant, flying:false, u:0, age, clock:age,
      last:miss ? 'miss' : 'perfect', combo:miss ? 0 : 5, quiet,
      studentCue:miss ? '' : studentCue});
  }
  return clipFrame(mode, phase, false, variant);
}
