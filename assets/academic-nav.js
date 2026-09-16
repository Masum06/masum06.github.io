(function () {
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var panels = [];

  // Animate the whole panel; reversing starts at its current rendered height.
  function disclosure(panel, onSettled) {
    var animation;
    var expanded = !panel.hidden;
    function settle() {
      if (animation) animation.cancel();
      animation = null;
      panel.hidden = !expanded;
      if (onSettled) onSettled(expanded);
    }
    function show(open, immediate) {
      if (open === expanded && !immediate) return;
      var height = panel.hidden ? 0 : panel.getBoundingClientRect().height;
      expanded = open;
      if (animation) animation.cancel();
      animation = null;
      panel.inert = !open;
      if (immediate || reducedMotion.matches || !panel.animate) {
        settle();
        return;
      }
      panel.hidden = false;
      var target = open ? panel.getBoundingClientRect().height : 0;
      animation = panel.animate([
        { height: height + 'px', overflow: 'hidden' },
        { height: target + 'px', overflow: 'hidden' }
      ], { duration: 220, easing: 'ease-in-out' });
      animation.onfinish = settle;
    }
    panels.push(settle);
    return show;
  }
  function stopMotion() {
    if (reducedMotion.matches) panels.forEach(function (settle) { settle(); });
  }
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', stopMotion);
  else reducedMotion.addListener(stopMotion);

// The links remain visible if JavaScript is unavailable.
(function () {
  var nav = document.querySelector('.site-nav');
  var button = nav.querySelector('.nav-toggle');
  var links = nav.querySelector('.nav-links');
  var compact = false;
  var showLinks = disclosure(links);
  var lastWidth;

  function setOpen(open, immediate) {
    button.setAttribute('aria-expanded', String(open));
    showLinks(!compact || open, immediate);
  }

  function updateLayout() {
    // Ignore height changes caused by the panel animation.
    if (lastWidth === nav.clientWidth) return;
    lastWidth = nav.clientWidth;
    // Measure a separate copy so the visible panel never changes direction.
    var measure = links.cloneNode(true);
    measure.removeAttribute('id');
    measure.hidden = false;
    measure.inert = true;
    measure.setAttribute('aria-hidden', 'true');
    measure.classList.add('measuring');
    nav.appendChild(measure);
    var needed = measure.scrollWidth;
    measure.remove();
    var nextCompact = window.matchMedia('(max-width: 640px)').matches || needed > nav.clientWidth;
    var wasOpen = button.getAttribute('aria-expanded') === 'true';
    if (nextCompact !== compact) wasOpen = false;
    compact = nextCompact;
    nav.classList.toggle('is-compact', compact);
    button.hidden = !compact;
    setOpen(wasOpen, true);
  }

  button.addEventListener('click', function () {
    setOpen(button.getAttribute('aria-expanded') !== 'true');
  });
  links.addEventListener('click', function (event) {
    if (event.target.closest('a') && compact) setOpen(false);
  });
  nav.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && compact) {
      setOpen(false);
      button.focus();
    }
  });
  window.addEventListener('resize', updateLayout);
  if (window.ResizeObserver) new ResizeObserver(updateLayout).observe(nav);
  if (document.fonts) document.fonts.ready.then(function () { lastWidth = null; updateLayout(); });
  updateLayout();
}());

// Preserve native details behavior without JavaScript; animate both directions with it.
(function () {
  var details = document.querySelector('.older-highlights');
  if (!details) return;
  var summary = details.querySelector('summary');
  var content = details.querySelector('.highlights');
  var open = details.open;
  // Include the gap in the animated panel so closing has no final spacing jump.
  summary.style.marginBottom = '0';
  content.style.paddingTop = '10px';
  var showHighlights = disclosure(content, function (expanded) {
    details.open = expanded;
  });
  summary.setAttribute('aria-expanded', String(open));
  showHighlights(open, true);
  summary.addEventListener('click', function (event) {
    event.preventDefault();
    open = !open;
    summary.setAttribute('aria-expanded', String(open));
    if (open) details.open = true;
    showHighlights(open);
  });
}());

// Mobile topic disclosures. Without JavaScript every paper remains visible.
(function () {
  var mobile = window.matchMedia('(max-width: 640px)');
  var topics = [];
  document.querySelectorAll('#publications h3').forEach(function (heading, index) {
    var papers = heading.nextElementSibling;
    if (!papers || !papers.classList.contains('papers')) return;
    papers.id = 'papers-topic-' + (index + 1);
    var label = document.createElement('span');
    label.textContent = heading.textContent;
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'topic-toggle';
    toggle.setAttribute('aria-controls', papers.id);
    var arrow = document.createElement('span');
    arrow.className = 'topic-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '\u25b8';
    var topic = { heading: heading, papers: papers, label: label,
      toggle: toggle, arrow: arrow, open: false, show: disclosure(papers) };
    toggle.addEventListener('click', function () {
      topic.open = !topic.open;
      toggle.setAttribute('aria-expanded', String(topic.open));
      topic.show(topic.open);
    });
    topics.push(topic);
  });

  function updateTopics() {
    topics.forEach(function (topic) {
      topic.heading.textContent = '';
      if (mobile.matches) {
        topic.toggle.appendChild(topic.label);
        topic.toggle.appendChild(topic.arrow);
        topic.toggle.setAttribute('aria-expanded', String(topic.open));
        topic.heading.appendChild(topic.toggle);
      } else {
        topic.heading.appendChild(topic.label);
      }
      topic.show(!mobile.matches || topic.open, true);
      topic.heading.classList.toggle('collapsible-topic', mobile.matches);
    });
  }
  if (mobile.addEventListener) mobile.addEventListener('change', updateTopics);
  else mobile.addListener(updateTopics);
  updateTopics();
}());

}());
