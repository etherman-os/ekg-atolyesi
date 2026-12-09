export class Monitor {
  voices = new Set();
  through = -Infinity;
  async enable() {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio) return false;
    if (!this.context) {
      this.context = new Audio();
      this.output = this.context.createGain();
      this.output.gain.value = .28;
      this.output.connect(this.context.destination);
    }
    await this.context.resume();
    this.enabled = this.context.state === 'running';
    return this.enabled;
  }
  reset() {
    this.through = -Infinity;
    for (const voice of this.voices) voice.disconnect();
    this.voices.clear();
  }
  disable() { this.enabled = false; this.reset(); }
  beep(elapsed) {
    if (!this.enabled || this.context?.state !== 'running') return;
    const context = this.context, time = context.currentTime + Math.max(0, elapsed);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(.0001,time);
    envelope.gain.exponentialRampToValueAtTime(.25,time + .006);
    envelope.gain.setValueAtTime(.21,time + .057);
    envelope.gain.exponentialRampToValueAtTime(.0001,time + .095);
    envelope.connect(this.output);
    this.voices.add(envelope);
    const tone = context.createOscillator();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(880,time);
    const overtone = context.createOscillator(), overtoneLevel = context.createGain();
    overtone.frequency.setValueAtTime(1320,time);
    overtoneLevel.gain.value = .13;
    tone.connect(envelope);
    overtone.connect(overtoneLevel).connect(envelope);
    tone.start(time); overtone.start(time);
    tone.stop(time + .1); overtone.stop(time + .1);
    tone.onended = () => { this.voices.delete(envelope); tone.disconnect(); overtone.disconnect(); overtoneLevel.disconnect(); envelope.disconnect(); };
  }
}
