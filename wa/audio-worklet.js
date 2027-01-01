// The page's speakers, fed by the game's mixer (port/linux/audio/dsound_webaudio.cpp): a ring in a SharedArrayBuffer
// the worker writes interleaved stereo int16 into, which this copies into the AudioContext's output.
//
// A worklet's process() may not block, so an empty ring is silence, not a wait: the game tops the ring up from its
// frame loop (510 ms of it now), which leaves room for a slow frame. The header's words: read frames, write frames,
// capacity frames, sample rate, underruns, pushes, and the peak of the last block played.
class GtasaMixer extends AudioWorkletProcessor
{
    constructor(options)
    {
        super();
        const ring = options.processorOptions.ring;
        this.header = new Int32Array(ring, 0, 8);
        this.samples = new Int16Array(ring, 32);
        this.capacity = options.processorOptions.capacity;
    }

    process(inputs, outputs)
    {
        const out = outputs[0];
        const frames = out[0].length;
        const left = out[0];
        const right = out[1] || out[0];
        const read = Atomics.load(this.header, 0);
        const available = Math.max(0, Atomics.load(this.header, 1) - read);
        const take = Math.min(frames, available);

        let at = read % this.capacity;
        let peak = 0;
        for (let i = 0; i < take; i++) {
            const l = this.samples[at * 2], r = this.samples[at * 2 + 1];
            left[i] = l / 32768;
            right[i] = r / 32768;
            const a = Math.max(Math.abs(l), Math.abs(r));
            if (a > peak) peak = a;
            if (++at === this.capacity) at = 0;
        }
        for (let i = take; i < frames; i++) {
            left[i] = 0;
            right[i] = 0;
        }
        if (take > 0) {
            Atomics.store(this.header, 0, read + take);
            Atomics.store(this.header, 7, peak);
            // word 6 is a running peak since the page last cleared it: a short footstep is easy to miss if the page
            // only ever samples the last 128-frame block
            if (peak > Atomics.load(this.header, 6))
                Atomics.store(this.header, 6, peak);
        }
        if (take < frames) Atomics.add(this.header, 4, 1);
        return true;
    }
}

registerProcessor('gtasa-mixer', GtasaMixer);
