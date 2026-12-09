(() => {
  const overview = document.querySelector("#overview");
  const toggle = overview.querySelector(".examples-toggle");
  function showExamples(expanded) {
    overview.classList.toggle("compact", !expanded);
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.textContent = expanded ? "Hide benchmark examples" : "Show all 12 examples";
  }
  toggle.addEventListener("click", () => showExamples(overview.classList.contains("compact")));
  showExamples(false);
  toggle.hidden = false;

  // Count the reading text once. Switching figure modes or moving notes
  // between the margin and bibliography should not change the estimate.
  const passages = document.querySelectorAll(
    ".opening p, .case-study > :is(h2, h3, p), .case-study figcaption"
  );
  const words = [...passages].reduce((count, passage) => {
    const copy = passage.cloneNode(true);
    copy.querySelectorAll(".note, .citation, .article-summary > strong, figcaption > strong")
      .forEach(label => label.remove());
    const tokens = copy.textContent.match(/[\p{L}\p{N}]+(?:[’'.\u2011-][\p{L}\p{N}]+)*/gu);
    return count + (tokens?.length ?? 0);
  }, 0);
  document.querySelector("#word-count").textContent = words.toLocaleString("en-US");
  document.querySelector("#read-time").textContent = Math.ceil(words / 220);

  const article = document.querySelector(".page-grid > article");
  const notes = [...article.querySelectorAll("a.note[aria-describedby]")].map(cite => ({
    cite, note: document.getElementById(cite.getAttribute("aria-describedby"))
  }));
  article.classList.add("with-margin-notes");

  function placeNotes() {
    if (getComputedStyle(notes[0].note).position !== "absolute") return;
    const origin = article.getBoundingClientRect().top;
    const gap = 14;
    const groups = [];
    for (const { cite, note } of notes) {
      const top = cite.getBoundingClientRect().top - origin - 4;
      const height = note.getBoundingClientRect().height + gap;
      const group = { top, height, items: [{ note, height }] };
      // Center a stack of adjacent notes around their citations when they collide.
      while (groups.length) {
        const prev = groups[groups.length - 1];
        if (prev.top + prev.height <= group.top) break;
        groups.pop();
        const overlap = prev.top + prev.height - group.top;
        group.top = prev.top - overlap * group.items.length /
          (prev.items.length + group.items.length);
        group.height += prev.height;
        group.items.unshift(...prev.items);
      }
      groups.push(group);
    }
    for (const group of groups) {
      let top = group.top;
      for (const item of group.items) {
        item.note.style.setProperty("--note-top", Math.round(top) + "px");
        top += item.height;
      }
    }
  }

  // Font changes and interactive figure captions can move later citations.
  const observer = new ResizeObserver(placeNotes);
  observer.observe(article);
  article.querySelectorAll(".case-study, .source-note, figure").forEach(el => observer.observe(el));
  window.addEventListener("resize", placeNotes);
  document.fonts.ready.then(placeNotes);
  placeNotes();

  function choices(group, select) {
    const buttons = [...group.querySelectorAll("button")];
    buttons.forEach(button => button.addEventListener("click", () => {
      if (button.getAttribute("aria-pressed") === "true") return;
      buttons.forEach(other => other.setAttribute("aria-pressed", String(other === button)));
      select(button);
    }));
    group.hidden = false;
  }

  const request = document.querySelector("#request-demo");
  choices(request.querySelector(".switch"), button => {
    const latency = button.dataset.mode === "latency";
    request.dataset.measure = button.dataset.mode;
    request.querySelector(".interval span").textContent = latency ? "400 ms" : "800 ms";
    request.querySelector(".reading").textContent = latency
      ? "Model B starts 400 ms after the caller finishes “Tuesday.” Model A has already spoken during the request."
      : "Model A asks “Which day?” just as the caller is about to supply that information. Model B stays silent.";
  });

  const trials = document.querySelector("#trials-demo");
  const rows = [...trials.querySelectorAll(".trial")];
  const cues = [...trials.querySelectorAll("[data-cue]")];
  function showTrial(selected) {
    cues.forEach(cue => {
      cue.setAttribute("aria-current", String(cue.dataset.cue === selected.dataset.trial));
    });
    rows.forEach(row => {
      const active = row === selected;
      row.setAttribute("aria-pressed", String(active));
      document.getElementById(row.getAttribute("aria-controls")).hidden = !active;
    });
  }
  rows.forEach(row => {
    row.disabled = false;
    row.addEventListener("click", () => showTrial(row));
  });
  showTrial(rows[0]);
  trials.querySelector(".interactive-hint").hidden = false;

  const timing = document.querySelector("#timing-demo");
  const rule = timing.querySelector(".rule");
  const result = timing.querySelector(".timing-result");
  const calls = [...timing.querySelectorAll(".replay-call")];
  const duration = 8;
  const tail = 0.24;
  // The visible phrases end at the same cuts as the waveforms in build_waveforms.py.
  const replies = {
    a: { start: 2.4, end: 7.2, number: 3.6,
      onset: "Take bus sixteen. It stops …", content: "Take bus sixteen. It stops …" },
    b: { start: 3.2, end: 5.45, number: 4.1,
      onset: "Bus sixteen goes straight …", content: "Bus sixteen goes …" },
    c: { start: 2.8, end: 7.4, number: null,
      onset: "You can walk. Go down …", content: "You can walk. Go down King Street and turn left at the lights." }
  };
  const modes = {
    clock: {
      rule: rule.textContent.trim(), result: result.textContent.trim(),
      time: () => 6
    },
    onset: {
      rule: "Play the second question 1.6 seconds after each model starts speaking.",
      result: "All three models are interrupted. Only A and B have given a bus number.",
      time: reply => reply.start + 1.6
    },
    content: {
      rule: "Play the second question 0.4 seconds after the caller hears a bus number.",
      result: "The caller interrupts A and B after hearing the number. With C, the question never plays.",
      time: reply => reply.number === null ? null : reply.number + 0.4
    }
  };
  for (const call of calls) {
    replies[call.dataset.model].clock = call.querySelector(".reply-words span:last-child").textContent;
  }
  function showReplay(mode) {
    const schedule = modes[mode];
    rule.textContent = schedule.rule;
    for (const call of calls) {
      const reply = replies[call.dataset.model];
      const t = schedule.time(reply);
      const cut = t === null ? duration : t + tail;
      const end = Math.min(cut, reply.end);
      // Center the transcript under the audible portion of this reply.
      const center = (reply.start + end) / (2 * duration);
      const width = Math.min(2 * (1 - center), Math.max(0.4, (end - reply.start) / duration + 0.12));
      call.style.setProperty("--cue", ((t ?? duration) / duration * 100) + "%");
      call.style.setProperty("--cut", (cut / duration * 100) + "%");
      call.style.setProperty("--words-left", (center - width / 2) * 100 + "%");
      call.style.setProperty("--words-width", width * 100 + "%");
      call.querySelector(".cue-mark").hidden = t === null;
      call.querySelector(".cue-words").hidden = t === null;
      call.querySelector(".reply-words span:last-child").textContent = reply[mode];
      let status = "No bus number, so no replay";
      if (t !== null) {
        const event = t >= reply.end ? "Reply already over"
          : reply.number === null || t < reply.number ? "No bus mentioned"
          : "Cuts in after the number";
        status = t.toFixed(1) + " s · " + event;
      }
      call.querySelector(".call-status").textContent = status;
    }
    result.textContent = schedule.result;
  }
  showReplay("clock");
  choices(timing.querySelector(".switch"), button => {
    showReplay(button.dataset.mode);
  });
})();
