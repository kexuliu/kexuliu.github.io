(() => {
  // Count the reading text once. Hiding modeling units or moving notes
  // between the margin and bibliography should not change the estimate.
  const passages = document.querySelectorAll(
    ".opening :is(p, h2), .case-study > :is(h2, p), .page-grid > article > p, figcaption"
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

  // Font changes and viewport resizing can move later citations.
  const observer = new ResizeObserver(placeNotes);
  observer.observe(article);
  article.querySelectorAll(".case-study, .source-note, figure").forEach(el => observer.observe(el));
  window.addEventListener("resize", placeNotes);
  document.fonts.ready.then(placeNotes);
  placeNotes();

  // Removing the modeling units leaves the same physical interaction.
  const chart = document.querySelector("#figure-1");
  const toggle = chart.querySelector("#show-units");
  const showLayers = () => chart.classList.toggle("streams-only", !toggle.checked);
  chart.querySelector(".unit-switch").hidden = false;
  toggle.addEventListener("change", showLayers);
  showLayers();

  const links = [...document.querySelectorAll(".toc a")];
  const sections = links.map(link => document.querySelector(link.hash));
  function locate() {
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    // The last two headings sometimes share the bottom of a tall viewport.
    const target = sections.find(section => "#" + section.id === location.hash);
    const endSection = target && target.getBoundingClientRect().top >= 0 ? target : sections.at(-1);
    const current = atEnd ? endSection
      : sections.filter(section => section.getBoundingClientRect().top < window.innerHeight * .3).at(-1);
    links.forEach((link, i) => {
      if (sections[i] === current) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", locate, { passive: true });
  window.addEventListener("resize", locate);
  window.addEventListener("hashchange", locate);
  locate();
})();
