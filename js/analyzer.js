// 3-Second Hook & Retention Curve Analyzer
window.HookAnalyzer = (() => {
  const FILLERS = ["hey guys", "welcome back", "so basically", "in this video", "today i want", "before we start", "like and subscribe"];
  const CURIOSITY = /\b(secret|mistake|never|nobody|stop|why|how i|hidden|actually|truth|steal|without|ruin|worst|best)\b/i;
  const NUMBERS = /\b\d+(%|x|k|m|\$|s|sec|min|hour|hours|day|days|ways|steps)?\b/i;

  function analyze(script, topic, wpm = 160) {
    const words = script.trim().split(/\s+/).filter(Boolean);
    const wordsPer3s = Math.max(4, Math.round((wpm / 60) * 3));
    const first3s = words.slice(0, wordsPer3s).join(" ");
    const lower3s = first3s.toLowerCase();
    const totalSec = Math.max(5, Math.round((words.length / wpm) * 60));

    let score = 72;
    const diags = [];

    // 1. Filler check
    const foundFillers = FILLERS.filter((f) => lower3s.includes(f));
    if (foundFillers.length > 0) {
      score -= 28;
      diags.push({ sev: "fail", text: `Filler killer in first 3s ("${foundFillers[0]}") — viewers swipe away before you reach the point.` });
    } else {
      score += 8;
      diags.push({ sev: "pass", text: "Zero slow filler greetings in the opening 3 seconds." });
    }

    // 2. Curiosity / Pattern Interrupt
    if (CURIOSITY.test(first3s)) {
      score += 12;
      diags.push({ sev: "pass", text: "Strong curiosity or pattern-interrupt trigger detected in first 3s." });
    } else {
      score -= 10;
      diags.push({ sev: "warn", text: "Missing curiosity gap or pattern-interrupt word (e.g., 'Stop', 'Secret', 'Mistake', 'Why')." });
    }

    // 3. Concrete number / stake
    if (NUMBERS.test(first3s) || NUMBERS.test(script.slice(0, 120))) {
      score += 8;
      diags.push({ sev: "pass", text: "Specific number/timeframe detected — boosts credibility." });
    } else {
      score -= 6;
      diags.push({ sev: "warn", text: "Add a specific number or timeframe in the first 5 seconds (e.g., 'in 24 hours', '3 mistakes')." });
    }

    // 4. Question or direct "You"
    if (/\?/.test(first3s) || /\byou\b/i.test(first3s)) {
      score += 5;
    }

    score = Math.max(12, Math.min(99, score));

    // Build retention curve (12 points from 0s to totalSec)
    const curve = [];
    const drop3s = score >= 80 ? 84 : score >= 60 ? 64 : 39;
    for (let i = 0; i <= 10; i++) {
      const pctTime = i / 10;
      let ret;
      if (i === 0) ret = 100;
      else if (i === 1) ret = drop3s;
      else {
        const decay = (100 - score) * 0.28 + 14;
        ret = Math.max(15, Math.round(drop3s - decay * Math.pow(pctTime, 0.85)));
      }
      curve.push({ t: Math.round(pctTime * totalSec), ret });
    }

    const t = (topic || "this project").trim();
    const rewrites = [
      { tag: "Contrarian", text: `Stop ${t} the slow way—here's what actually works in 2026.` },
      { tag: "Time-Bound Proof", text: `I tried ${t} in 24 hours with $0—and the result surprised me.` },
      { tag: "Mistake Callout", text: `90% of beginners ruin ${t} in the first 10 seconds because of this.` },
      { tag: "Curiosity Gap", text: `Nobody talks about this hidden trick when ${t}...` },
      { tag: "Direct Outcome", text: `Steal this 3-step blueprint for ${t} before you waste another week.` },
    ];

    const verdict = score >= 80 ? "Viral-Ready Hook" : score >= 58 ? "Needs Punchier Opener" : "High 3s Swipe-Away Risk";

    return { score, verdict, first3s, wordsPer3s, totalSec, diags, curve, rewrites };
  }

  return { analyze };
})();
