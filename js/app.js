(() => {
  const SAMPLES = {
    weak: {
      topic: "building a SaaS in 24 hours",
      script: "Hey guys, welcome back to my channel! Today I basically want to talk about building a SaaS in 24 hours and show you some cool tips I learned along the way.",
    },
    viral: {
      topic: "building a SaaS in 24 hours",
      script: "Stop wasting months on code—I built and launched a $100/day SaaS in 24 hours without writing a single backend server. Here is the exact 3-step blueprint.",
    },
    tech: {
      topic: "Python in the browser",
      script: "Nobody talks about this hidden WebAssembly trick—you can run full NumPy and OpenCV Python apps online with zero server cost in 2026.",
    },
  };

  const topicInput = document.getElementById("topicInput");
  const scriptInput = document.getElementById("scriptInput");
  const wpmRange = document.getElementById("wpmRange");
  const wpmVal = document.getElementById("wpmVal");
  const btnAnalyze = document.getElementById("btnAnalyze");

  const scoreRing = document.getElementById("scoreRing");
  const hookScore = document.getElementById("hookScore");
  const verdictBadge = document.getElementById("verdictBadge");
  const verdictHeadline = document.getElementById("verdictHeadline");
  const first3sPreview = document.getElementById("first3sPreview");
  const retentionCanvas = document.getElementById("retentionCanvas");
  const diagnosticsList = document.getElementById("diagnosticsList");
  const rewritesList = document.getElementById("rewritesList");
  const btnExport = document.getElementById("btnExport");

  const audioFile = document.getElementById("audioFile");
  const waveCanvas = document.getElementById("waveCanvas");
  const audioReport = document.getElementById("audioReport");

  const pricingModal = document.getElementById("pricingModal");
  const btnPricing = document.getElementById("btnPricing");
  const btnCloseModal = document.getElementById("btnCloseModal");
  const btnWaitlist = document.getElementById("btnWaitlist");
  const waitlistMsg = document.getElementById("waitlistMsg");

  let lastResult = null;

  function drawRetention(curve, score) {
    const ctx = retentionCanvas.getContext("2d");
    const w = retentionCanvas.width, h = retentionCanvas.height;
    ctx.fillStyle = "#07060b";
    ctx.fillRect(0, 0, w, h);

    // Highlight first 3s zone
    ctx.fillStyle = "rgba(236, 72, 153, 0.12)";
    ctx.fillRect(36, 12, 68, h - 38);

    // Grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    [25, 50, 75, 100].forEach((p) => {
      const y = 12 + ((100 - p) / 100) * (h - 38);
      ctx.beginPath(); ctx.moveTo(36, y); ctx.lineTo(w - 14, y); ctx.stroke();
      ctx.fillStyle = "#8f8eb3";
      ctx.font = "10px Inter, sans-serif";
      ctx.fillText(`${p}%`, 6, y + 3);
    });

    // Curve
    const lineCol = score >= 80 ? "#34d399" : score >= 58 ? "#ffd166" : "#fb7185";
    ctx.strokeStyle = lineCol;
    ctx.lineWidth = 3;
    ctx.beginPath();
    curve.forEach((pt, idx) => {
      const x = 36 + (idx / (curve.length - 1)) * (w - 50);
      const y = 12 + ((100 - pt.ret) / 100) * (h - 38);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    ctx.fillStyle = "#ec4899";
    ctx.font = "bold 10px Inter, sans-serif";
    ctx.fillText("0–3s Hook Zone", 40, h - 10);
  }

  function runAnalysis() {
    const wpm = Number(wpmRange.value);
    const res = window.HookAnalyzer.analyze(scriptInput.value, topicInput.value, wpm);
    lastResult = res;

    hookScore.textContent = res.score;
    const col = res.score >= 80 ? "#34d399" : res.score >= 58 ? "#ffd166" : "#fb7185";
    scoreRing.style.borderColor = col;
    verdictBadge.textContent = res.verdict;
    verdictHeadline.textContent = `Est. ${res.totalSec}s video · ${res.wordsPer3s} words in first 3s`;
    first3sPreview.textContent = `First 3s: "${res.first3s}..."`;

    drawRetention(res.curve, res.score);

    diagnosticsList.innerHTML = res.diags
      .map((d) => `<div class="diag ${d.sev}">${d.text}</div>`)
      .join("");

    rewritesList.innerHTML = res.rewrites
      .map((r, i) => `
        <div class="rewrite-item">
          <div>
            <span class="rewrite-tag">${r.tag}</span>
            <p>${r.text}</p>
          </div>
          <button class="btn" data-copy-rw="${i}">Copy</button>
        </div>
      `)
      .join("");

    rewritesList.querySelectorAll("[data-copy-rw]").forEach((btn) => {
      btn.onclick = async () => {
        const txt = res.rewrites[Number(btn.dataset.copyRw)].text;
        await navigator.clipboard.writeText(txt).catch(() => {});
        btn.textContent = "Copied ✓";
        setTimeout(() => (btn.textContent = "Copy"), 1500);
      };
    });
  }

  wpmRange.oninput = () => {
    wpmVal.textContent = wpmRange.value;
    runAnalysis();
  };
  btnAnalyze.onclick = runAnalysis;

  document.querySelectorAll("[data-sample]").forEach((btn) => {
    btn.onclick = () => {
      const s = SAMPLES[btn.dataset.sample];
      if (!s) return;
      topicInput.value = s.topic;
      scriptInput.value = s.script;
      runAnalysis();
    };
  });

  audioFile.onchange = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      await window.AudioLab.scanFile(f, waveCanvas, audioReport);
    } catch (err) {
      audioReport.textContent = `Could not decode audio: ${err.message}`;
    }
  };

  btnExport.onclick = () => {
    if (!lastResult) return;
    const md = [
      `# HookLab Report — ${topicInput.value}`,
      `**3s Hook Score:** ${lastResult.score}/100 (${lastResult.verdict})`,
      `**First 3s:** "${lastResult.first3s}"`,
      "",
      "## Diagnostics",
      ...lastResult.diags.map((d) => `- [${d.sev.toUpperCase()}] ${d.text}`),
      "",
      "## 5 High-Retention Hook Rewrites",
      ...lastResult.rewrites.map((r) => `- **${r.tag}:** ${r.text}`),
    ].join("\n");
    const blob = new Blob([md], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "hooklab-brief.md";
    a.click();
  };

  btnPricing.onclick = () => pricingModal.classList.remove("hidden");
  btnCloseModal.onclick = () => pricingModal.classList.add("hidden");
  pricingModal.onclick = (e) => { if (e.target === pricingModal) pricingModal.classList.add("hidden"); };
  btnWaitlist.onclick = () => { waitlistMsg.textContent = "✓ Added to Creator Pro early access!"; };

  runAnalysis();
})();
