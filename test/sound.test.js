import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { KITS } from '../src/sim/data.js';
import { RECIPES, SR } from '../src/view/synth.js';

// Loa giả: chỉ ghi lại tiếng nào được bật, bật lúc nào, bỏ qua bao nhiêu giây đầu
const on = []; let worker, now = 0;
class Node { constructor(_, o = {}) { Object.assign(this, o); this.gain = { value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} }; } connect(to) { return to; } disconnect() {} }
Object.assign(globalThis, { Worker: class { constructor() { worker = this; this.sent = []; } postMessage(x) { this.sent.push(...x); } terminate() {} }, AudioBuffer: class { constructor({ length, sampleRate }) { this.duration = length / sampleRate; } copyToChannel() {} }, AudioContext: class { get currentTime() { return now; } sampleRate = SR; destination = new Node(); createGain() { return new Node(); } resume() {} }, WaveShaperNode: Node, DynamicsCompressorNode: Node, BiquadFilterNode: Node, ConvolverNode: Node, GainNode: Node, StereoPannerNode: Node, AudioBufferSourceNode: class extends Node { start(t, skip = 0) { on.push({ name: this.buffer.name, t, skip }); } stop() {} } });
const sound = await import('../src/view/sound.js'), feed = (name, sec = 1) => { worker.onmessage({ data: [name, [new Float32Array(SR * sec)]] }); };

test('tướng nào cũng có tiếng cho phim chiêu cuối, và tiếng nào cũng dựng được', () => {
  for (const id of [...Object.keys(KITS), 'mount']) { const c = sound.CUTS[id + '+']; assert.ok(c?.cues.length > 4, `phim ${id} không có bảng tiếng`); assert.deepEqual(c.cues.map((q) => q[1]).filter((k) => !RECIPES[k]), [], id); }
  const dir = new URL('../src/view/', import.meta.url); for (const f of readdirSync(dir).filter((f) => f.startsWith('phim-'))) for (const [, k] of readFileSync(new URL(f, dir), 'utf8').matchAll(/tune: '([^']+)'/g)) assert.ok(sound.CUTS[k], `${f} gọi bảng tiếng ${k}`);
});
test('phim nào cũng kêu đủ tiếng, gọi bằng tên phim hay tên tướng đều được', () => {
  sound.wake(); for (const k in RECIPES) feed(k); assert.equal(on.length, 0);
  for (const id of Object.keys(KITS)) for (const tune of [id + '+', undefined]) { on.length = 0; sound.cut(tune, id); assert.equal(on.length, sound.CUTS[id + '+'].cues.length, id); }
  assert.doesNotThrow(() => sound.cut('không có', 'không có'));
});
test('mẫu dựng xong muộn thì kêu tiếp từ đúng chỗ, qua mất rồi thì thôi', async () => {
  sound.still(); const s = await import('../src/view/sound.js?muon'); s.wake(); on.length = 0; now = 10; s.cut('cao+', 'cao'); assert.equal(on.length, 0); const q = s.CUTS['cao+'].cues.find((c) => c[1] === 'volley');
  now = 10.5; feed('volley', 2); assert.equal(on.length, 1); assert.ok(Math.abs(on[0].t - (10.02 + q[0])) < 1e-9 && on[0].skip === 0);
  feed('caof', 1.5); assert.equal(on[1].t, 10.5); assert.ok(Math.abs(on[1].skip - 0.48 * 0.9) < 1e-9); now = 30; feed('burst', 1); assert.equal(on.length, 2);
  s.cut('cao+', 'cao'); const n = on.length; s.still(); feed('trong', 1); assert.equal(on.length, n, 'đã dừng thì không kêu nữa');
  s.need('loi'); assert.ok(worker.sent.includes('heaven') && worker.sent.includes('loif'));
});
