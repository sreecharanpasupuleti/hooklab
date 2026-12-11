// Client-side Web Audio API Waveform & Dead-Air Silence Detector
window.AudioLab = (() => {
  async function scanFile(file, canvas, reportEl) {
    reportEl.textContent = "Decoding audio in browser...";
    const buf = await file.arrayBuffer();
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    const audioBuf = await ctx.decodeAudioData(buf);
    const data = audioBuf.getChannelData(0);
    const sr = audioBuf.sampleRate;
    const dur = audioBuf.duration;

    // Analyze in 100ms buckets
    const bucketSamples = Math.floor(sr * 0.1);
    const buckets = [];
    for (let i = 0; i < data.length; i += bucketSamples) {
      let peak = 0;
      const end = Math.min(data.length, i + bucketSamples);
      for (let j = i; j < end; j++) {
        const v = Math.abs(data[j]);
        if (v > peak) peak = v;
      }
      buckets.push(peak);
    }

    // Detect silence gaps >= 0.5s (5 consecutive buckets < 0.025)
    const gaps = [];
    let runStart = -1;
    for (let i = 0; i < buckets.length; i++) {
      if (buckets[i] < 0.025) {
        if (runStart === -1) runStart = i;
      } else {
        if (runStart !== -1 && i - runStart >= 5) {
          gaps.push({ start: (runStart * 0.1).toFixed(1), end: (i * 0.1).toFixed(1) });
        }
        runStart = -1;
      }
    }
    if (runStart !== -1 && buckets.length - runStart >= 5) {
      gaps.push({ start: (runStart * 0.1).toFixed(1), end: (buckets.length * 0.1).toFixed(1) });
    }

    // Draw waveform
    canvas.classList.remove("hidden");
    const c = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;
    c.fillStyle = "#07060b";
    c.fillRect(0, 0, w, h);

    const barW = w / buckets.length;
    buckets.forEach((amp, i) => {
      const isSilent = amp < 0.025;
      c.fillStyle = isSilent ? "rgba(251, 113, 133, 0.55)" : "#4de1e8";
      const bh = Math.max(3, amp * (h - 14));
      c.fillRect(i * barW, (h - bh) / 2, Math.max(1, barW - 0.5), bh);
    });

    if (gaps.length === 0) {
      reportEl.textContent = `✓ ${dur.toFixed(1)}s clip scanned — zero dead-air gaps (>0.5s) found!`;
    } else {
      const list = gaps.slice(0, 4).map((g) => `${g.start}s–${g.end}s`).join(", ");
      reportEl.textContent = `⚠️ Found ${gaps.length} dead-air gap(s) in ${dur.toFixed(1)}s clip: ${list}${gaps.length > 4 ? "..." : ""}`;
    }
  }

  return { scanFile };
})();
