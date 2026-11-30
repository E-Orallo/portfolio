(function () {
  'use strict';

  var CFG = window.SITE_CONFIG || {};
  var root = document.documentElement;
  var sections = Array.prototype.slice.call(document.querySelectorAll('main [data-depth]'));
  var depthEl = document.getElementById('depth');
  var zoneEl = document.getElementById('zone');
  var fill = document.getElementById('fill');
  var dot = document.getElementById('dot');
  var track = document.querySelector('.gauge-track');
  var darkness = document.getElementById('darkness');
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  var framePending = false;
  var themeButton = document.getElementById('theme');
  var toastElement = document.getElementById('toast');
  var toastTimer;

  var portrait = document.querySelector('.hero-portrait img');
  function pixelatePortrait() {
    if (!portrait.naturalWidth || !portrait.naturalHeight || portrait.dataset.pixelated) return;
    var canvas = document.createElement('canvas');
    var context = canvas.getContext('2d');
    if (!context) {
      console.warn('Pixel portrait effect is unavailable in this browser.');
      return;
    }

    canvas.width = 72;
    canvas.height = 84;
    var cropRatio = canvas.width / canvas.height;
    var sourceWidth = Math.min(portrait.naturalWidth, portrait.naturalHeight * cropRatio);
    var sourceHeight = sourceWidth / cropRatio;
    var sourceX = (portrait.naturalWidth - sourceWidth) / 2;
    var sourceY = (portrait.naturalHeight - sourceHeight) / 2;
    try {
      context.imageSmoothingEnabled = true;
      context.drawImage(portrait, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height);
      var pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      for (var i = 0; i < pixels.data.length; i += 4) {
        pixels.data[i] = Math.min(255, Math.round(pixels.data[i] / 32) * 32);
        pixels.data[i + 1] = Math.min(255, Math.round(pixels.data[i + 1] / 32) * 32);
        pixels.data[i + 2] = Math.min(255, Math.round(pixels.data[i + 2] / 32) * 32);
      }
      context.putImageData(pixels, 0, 0);
      portrait.dataset.pixelated = 'true';
      portrait.src = canvas.toDataURL('image/png');
    } catch (error) {
      console.warn('Pixel portrait effect could not be applied.', error);
    }
  }
  if (portrait.complete) pixelatePortrait();
  else portrait.addEventListener('load', pixelatePortrait, { once: true });

  function readStorage(key) {
    try {
      return JSON.parse(window.localStorage.getItem(key));
    } catch (error) {
      console.warn('Local storage is unavailable.', error);
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn('Could not save this preference on this device.', error);
      return false;
    }
  }

  function toast(message) {
    toastElement.textContent = message;
    toastElement.classList.add('on');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastElement.classList.remove('on');
    }, 2400);
  }

  function paintTheme() {
    var setting = root.getAttribute('data-theme');
    var dark = setting === 'dark' || (!setting && root.hasAttribute('data-deep'));
    themeButton.textContent = dark ? '☀️' : '🌙';
    themeButton.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    themeButton.setAttribute('aria-pressed', dark ? 'true' : 'false');
  }

  var savedTheme = readStorage('portfolioTheme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    root.setAttribute('data-theme', savedTheme);
  }
  paintTheme();

  themeButton.addEventListener('click', function () {
    var current = root.getAttribute('data-theme');
    var currentlyDark = current === 'dark' || (!current && root.hasAttribute('data-deep'));
    var next = currentlyDark ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    writeStorage('portfolioTheme', next);
    paintTheme();
    updateDepth();
  });

  function colorAt(progress) {
    var stops = [
      [0, 169, 220, 236],
      [.18, 93, 171, 194],
      [.4, 33, 99, 130],
      [.64, 18, 53, 78],
      [.84, 9, 26, 43],
      [1, 4, 13, 26]
    ];
    for (var i = 1; i < stops.length; i += 1) {
      if (progress <= stops[i][0]) {
        var start = stops[i - 1];
        var end = stops[i];
        var portion = (progress - start[0]) / (end[0] - start[0]);
        var channels = [1, 2, 3].map(function (channel) {
          return Math.round(start[channel] + (end[channel] - start[channel]) * portion);
        });
        return 'rgb(' + channels.join(', ') + ')';
      }
    }
    return 'rgb(4, 13, 26)';
  }

  function updateDepth() {
    framePending = false;
    var maxScroll = Math.max(0, root.scrollHeight - window.innerHeight);
    var progress = maxScroll ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    var theme = root.getAttribute('data-theme');
    var visualProgress = theme === 'light' ? 0 : theme === 'dark' ? 1 : progress;

    root.style.setProperty('--ocean', colorAt(visualProgress));
    if (theme === 'light' || visualProgress < .28) {
      root.removeAttribute('data-deep');
    } else {
      root.setAttribute('data-deep', '');
    }
    paintTheme();

    var viewportCenter = window.scrollY + window.innerHeight * .5;
    var activeSection = sections[0];
    var depth = 0;
    for (var i = 0; i < sections.length; i += 1) {
      var current = sections[i];
      var currentTop = current.getBoundingClientRect().top + window.scrollY;
      var next = sections[i + 1];
      if (viewportCenter >= currentTop) {
        activeSection = current;
        depth = Number(current.getAttribute('data-depth')) || 0;
        if (next) {
          var nextTop = next.getBoundingClientRect().top + window.scrollY;
          var range = Math.max(1, nextTop - currentTop);
          var amount = Math.min(1, Math.max(0, (viewportCenter - currentTop) / range));
          var nextDepth = Number(next.getAttribute('data-depth')) || depth;
          depth += (nextDepth - depth) * amount;
        }
      }
    }
    depthEl.textContent = Math.round(depth).toLocaleString();
    zoneEl.textContent = activeSection.getAttribute('data-zone') || 'Open water';

    var gaugePosition = track.clientHeight * progress;
    if (window.matchMedia('(max-width: 700px)').matches) {
      fill.style.width = (progress * 100) + '%';
      dot.style.left = (progress * 100) + '%';
      fill.style.height = '';
      dot.style.top = '';
    } else {
      fill.style.height = gaugePosition + 'px';
      dot.style.top = gaugePosition + 'px';
      fill.style.width = '';
      dot.style.left = '';
    }
    darkness.style.opacity = !coarsePointer && !reducedMotion && visualProgress > .4
      ? String(Math.min(.64, (visualProgress - .4) * 1.1))
      : '0';
  }

  function requestDepthUpdate() {
    if (!framePending) {
      framePending = true;
      window.requestAnimationFrame(updateDepth);
    }
  }
  window.addEventListener('scroll', requestDepthUpdate, { passive: true });
  window.addEventListener('resize', requestDepthUpdate);
  updateDepth();

  if (!coarsePointer && !reducedMotion) {
    window.addEventListener('pointermove', function (event) {
      darkness.style.setProperty('--mx', event.clientX + 'px');
      darkness.style.setProperty('--my', event.clientY + 'px');
    }, { passive: true });
  }

  if (!reducedMotion) {
    var bubbleContainer = document.getElementById('bubbles');
    for (var bubbleIndex = 0; bubbleIndex < 14; bubbleIndex += 1) {
      var bubble = document.createElement('span');
      bubble.className = 'bubble';
      bubble.style.left = (Math.random() * 100) + '%';
      bubble.style.width = (5 + Math.random() * 14) + 'px';
      bubble.style.height = bubble.style.width;
      bubble.style.setProperty('--duration', (10 + Math.random() * 12) + 's');
      bubble.style.setProperty('--delay', (-Math.random() * 18) + 's');
      bubble.style.setProperty('--drift', ((Math.random() - .5) * 65) + 'px');
      bubbleContainer.appendChild(bubble);
    }
  }

  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  var nav = document.querySelector('.site-nav');
  var navMenuToggle = document.getElementById('navMenuToggle');
  function setMenuOpen(open) {
    nav.classList.toggle('menu-open', open);
    navMenuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    navMenuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  }
  navMenuToggle.addEventListener('click', function () {
    setMenuOpen(navMenuToggle.getAttribute('aria-expanded') !== 'true');
  });
  navLinks.forEach(function (link) {
    link.addEventListener('click', function () { setMenuOpen(false); });
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && navMenuToggle.getAttribute('aria-expanded') === 'true') {
      setMenuOpen(false);
      navMenuToggle.focus();
    }
  });
  if ('IntersectionObserver' in window) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          if (link.getAttribute('href') === '#' + entry.target.id) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      });
    }, { rootMargin: '-30% 0px -58% 0px' });
    sections.forEach(function (section) { navObserver.observe(section); });
  }

  document.querySelectorAll('.project-card').forEach(function (card) {
    function ping(x, y) {
      if (reducedMotion) return;
      var bounds = card.getBoundingClientRect();
      var wave = document.createElement('span');
      wave.className = 'ping';
      wave.style.left = (x - bounds.left) + 'px';
      wave.style.top = (y - bounds.top) + 'px';
      card.appendChild(wave);
      window.setTimeout(function () { wave.remove(); }, 900);
    }
    card.addEventListener('pointerenter', function (event) {
      if (event.pointerType !== 'touch') ping(event.clientX, event.clientY);
    });
    card.addEventListener('focusin', function () {
      var bounds = card.getBoundingClientRect();
      ping(bounds.left + bounds.width - 26, bounds.top + 26);
    });
  });

  document.querySelectorAll('.bottle').forEach(function (bottle) {
    bottle.addEventListener('click', function () {
      var isOpen = bottle.getAttribute('aria-expanded') === 'true';
      bottle.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
    });
  });

  var certificatePreview = document.querySelector('.certificate-preview');
  var certificateDialog = document.getElementById('certificateDialog');
  var certificateClose = document.querySelector('.certificate-close');
  if (certificatePreview && certificateDialog) {
    certificatePreview.addEventListener('click', function () {
      if (typeof certificateDialog.showModal === 'function') {
        certificateDialog.showModal();
      } else {
        certificateDialog.setAttribute('open', '');
      }
    });
  }
  if (certificateClose && certificateDialog) {
    certificateClose.addEventListener('click', function () {
      if (typeof certificateDialog.close === 'function') certificateDialog.close();
      else certificateDialog.removeAttribute('open');
    });
  }
  if (certificateDialog) {
    certificateDialog.addEventListener('click', function (event) {
      if (event.target === certificateDialog && typeof certificateDialog.close === 'function') {
        certificateDialog.close();
      }
    });
  }

  document.querySelectorAll('[data-cfg]').forEach(function (link) {
    var key = link.getAttribute('data-cfg');
    var value = CFG[key];
    if (!value) return;
    link.href = key === 'email' ? 'mailto:' + value : value;
    if (key === 'email' && link.hasAttribute('data-show-email')) link.textContent = value;
  });

  var copyEmail = document.getElementById('copyEmail');
  copyEmail.addEventListener('click', function () {
    var email = CFG.email || '';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(function () {
        toast('Email copied');
      }, function () {
        toast('Copy this email: ' + email);
      });
    } else {
      toast('Copy this email: ' + email);
    }
  });

  var form = document.getElementById('fbform');
  var message = document.getElementById('msg');
  var firebaseDb = null;
  if (window.firebase && CFG.firebase) {
    try {
      if (!window.firebase.apps.length) window.firebase.initializeApp(CFG.firebase);
      firebaseDb = window.firebase.firestore();
    } catch (error) {
      console.warn('Feedback service could not be initialized.', error);
    }
  }

  function collectFeedback() {
    var rating = form.querySelector('input[name="rating"]:checked');
    return {
      rating: rating ? Number(rating.value) : null,
      areas: Array.prototype.slice.call(form.querySelectorAll('input[name="area"]:checked')).map(function (input) {
        return input.value;
      }),
      role: document.getElementById('role').value,
      note: document.getElementById('note').value.trim(),
      at: Date.now()
    };
  }

  function feedbackMailto(feedback) {
    var body = 'Rating: ' + (feedback.rating || '-') + '/5\nImprove: ' +
      (feedback.areas.join(', ') || '-') + '\nFrom: ' + feedback.role + '\n\n' + feedback.note;
    return 'mailto:' + (CFG.email || '') + '?subject=' +
      encodeURIComponent('Portfolio feedback') + '&body=' + encodeURIComponent(body);
  }

  function showEmailFallback(feedback, stored) {
    message.textContent = stored
      ? 'Feedback saved on this device. '
      : 'Feedback could not be sent or saved here. ';
    var emailLink = document.createElement('a');
    emailLink.href = feedbackMailto(feedback);
    emailLink.textContent = 'Email it instead';
    message.appendChild(emailLink);
  }

  function renderInbox(rows, note, clear) {
    var box = document.getElementById('inbox');
    var list = document.getElementById('list');
    box.hidden = false;
    list.textContent = '';
    rows.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    document.getElementById('count').textContent =
      (rows.length ? rows.length + ' response' + (rows.length === 1 ? '' : 's') + '. ' : 'No feedback yet. ') + note;

    rows.forEach(function (row) {
      var item = document.createElement('article');
      item.className = 'fb';
      var title = document.createElement('strong');
      title.textContent = (row.rating ? row.rating + '/5' : 'No rating') + ' · ' + (row.role || 'Visitor');
      var detail = document.createElement('p');
      detail.textContent = (row.areas && row.areas.length ? 'Improve: ' + row.areas.join(', ') + '. ' : '') + (row.note || '');
      item.appendChild(title);
      item.appendChild(detail);
      list.appendChild(item);
    });

    if (clear && rows.length) {
      var clearButton = document.createElement('button');
      clearButton.className = 'button button-quiet';
      clearButton.type = 'button';
      clearButton.textContent = 'Clear saved feedback';
      clearButton.addEventListener('click', function () {
        if (writeStorage('feedbackLocal', [])) renderInbox([], note, clear);
        else toast('Could not clear saved feedback from this device.');
      });
      list.appendChild(clearButton);
    }
  }

  function showLocalInbox() {
    renderInbox(readStorage('feedbackLocal') || [], 'Saved in this browser only (admin test view).', true);
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    var feedback = collectFeedback();
    if (!feedback.rating && !feedback.areas.length && !feedback.note) {
      message.textContent = 'Choose a rating, an area, or write a note first.';
      return;
    }

    var sent = false;
    if (firebaseDb) {
      try {
        await firebaseDb.collection('feedback').add(feedback);
        sent = true;
      } catch (error) {
        console.warn('Feedback could not be sent to Firestore.', error);
      }
    } else if (CFG.feedbackEndpoint) {
      try {
        var response = await fetch(CFG.feedbackEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(feedback)
        });
        sent = response.ok;
        if (!sent) console.warn('Feedback endpoint returned HTTP ' + response.status + '.');
      } catch (error) {
        console.warn('Feedback endpoint could not be reached.', error);
      }
    }

    if (sent) {
      message.textContent = 'Thank you! Your feedback was sent.';
    } else {
      var savedRows = readStorage('feedbackLocal') || [];
      savedRows.push(feedback);
      showEmailFallback(feedback, writeStorage('feedbackLocal', savedRows));
    }
    form.reset();
    if (/[?&]admin\b/.test(window.location.search)) showLocalInbox();
  });

  if (/[?&]admin\b/.test(window.location.search)) showLocalInbox();
})();
