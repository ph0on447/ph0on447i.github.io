(function () {
    document.documentElement.classList.add('js');

    var hamburger = document.querySelector('.hamburger');
    var navMenu = document.querySelector('.nav-menu');
    var navLinks = document.querySelectorAll('.nav-link');
    if (hamburger && navMenu) {
        hamburger.addEventListener('click', function () { navMenu.classList.toggle('active'); });
        navLinks.forEach(function (l) { l.addEventListener('click', function () { navMenu.classList.remove('active'); }); });
    }

    // Highlight the nav link for the section in view
    var sections = document.querySelectorAll('section[id]');
    window.addEventListener('scroll', function () {
        var pos = window.scrollY + 120;
        sections.forEach(function (s) {
            if (pos >= s.offsetTop && pos < s.offsetTop + s.offsetHeight) {
                navLinks.forEach(function (l) {
                    l.classList.toggle('active', l.getAttribute('href') === '#' + s.id);
                });
            }
        });
    });

    // Reveal on scroll
    var items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
        items.forEach(function (el) { el.classList.add('is-visible'); });
        return;
    }
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });
    items.forEach(function (el) { io.observe(el); });

    // ---- Intro: scroll-scrubbed word reveal + hop to Projects ----
    var intro = document.getElementById('intro');
    var scrub = intro && intro.querySelector('.scrub');
    var projects = document.getElementById('projects');
    if (!scrub || !projects) return;

    // wrap every word, keeping the accent <span>s
    (function wrap(node, accent) {
        Array.prototype.slice.call(node.childNodes).forEach(function (n) {
            if (n.nodeType === 3) {
                var frag = document.createDocumentFragment();
                n.textContent.split(/\s+/).filter(Boolean).forEach(function (t) {
                    var w = document.createElement('span');
                    w.className = 'w' + (accent ? ' accent' : '');
                    w.textContent = t;
                    frag.appendChild(w);
                    frag.appendChild(document.createTextNode(' '));
                });
                node.replaceChild(frag, n);
            } else if (n.nodeType === 1) {
                var isAccent = n.tagName === 'SPAN' && !n.classList.contains('w');
                wrap(n, isAccent);
                if (isAccent) { // unwrap, but keep its color on the words
                    while (n.firstChild) {  node.insertBefore(n.firstChild, n); }
                    node.removeChild(n);
                }
            }
        });
    })(scrub, false);

    var words = Array.prototype.slice.call(scrub.querySelectorAll('.w'));
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    var pos = [], lastTop = 0, projTop = 0, vh = window.innerHeight;
    function measure() {
        vh = window.innerHeight;
        var y = window.scrollY, box = scrub.getBoundingClientRect();
        var lh = parseFloat(getComputedStyle(scrub).lineHeight) || 100;
        pos = words.map(function (w) {
            var r = w.getBoundingClientRect();
            // top of the word's line, plus a little offset by x so words on one line reveal left to right
            return r.top + y + ((r.left - box.left) / Math.max(box.width, 1)) * lh * 0.9;
        });
        lastTop = words[words.length - 1].getBoundingClientRect().top + y;
        projTop = projects.getBoundingClientRect().top + y;
    }
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

    var nav = document.querySelector('.navbar');
    var target = window.scrollY, cur = target, prev = target, hopped = window.scrollY > 0 && window.scrollY > lastTop - vh * 0.5;
    // Nav/anchor jumps (e.g. #skills) pass through the intro on the way down: don't hijack them with the hop.
    var navJump = !!window.location.hash, jumpT = performance.now(), lastScrollT = jumpT;
    document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href*="#"]');
        if (a) { navJump = true; jumpT = performance.now(); }
    }, true);
    window.addEventListener('scroll', function () {
        var pos = window.scrollY + 120;
        sections.forEach(function (s) {
            if (pos >= s.offsetTop && pos < s.offsetTop + s.offsetHeight) {
                navLinks.forEach(function (l) {
                    l.classList.toggle('active', l.getAttribute('href') === '#' + s.id);
                });
            }
        });
    });

    // Reveal on scroll
    var items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
        items.forEach(function (el) { el.classList.add('is-visible'); });
        return;
    }
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });
    items.forEach(function (el) { io.observe(el); });

    // ---- Intro: scroll-scrubbed word reveal + hop to Projects ----
    var intro = document.getElementById('intro');
    var scrub = intro && intro.querySelector('.scrub');
    var projects = document.getElementById('projects');
    if (!scrub || !projects) return;

    // wrap every word, keeping the accent <span>s
    (function wrap(node, accent) {
        Array.prototype.slice.call(node.childNodes).forEach(function (n) {
            if (n.nodeType === 3) {
                var frag = document.createDocumentFragment();
                n.textContent.split(/\s+/).filter(Boolean).forEach(function (t) {
                    var w = document.createElement('span');
                    w.className = 'w' + (accent ? ' accent' : '');
                    w.textContent = t;
                    frag.appendChild(w);
                    frag.appendChild(document.createTextNode(' '));
                });
                node.replaceChild(frag, n);
            } else if (n.nodeType === 1) {
                var isAccent = n.tagName === 'SPAN' && !n.classList.contains('w');
                wrap(n, isAccent);
                if (isAccent) { // unwrap, but keep its color on the words
                    while (n.firstChild) {  node.insertBefore(n.firstChild, n); }
                    node.removeChild(n);
                }
            }
        });
    })(scrub, false);

    var words = Array.prototype.slice.call(scrub.querySelectorAll('.w'));
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    var pos = [], lastTop = 0, projTop = 0, vh = window.innerHeight;
    function measure() {
        vh = window.innerHeight;
        var y = window.scrollY, box = scrub.getBoundingClientRect();
        var lh = parseFloat(getComputedStyle(scrub).lineHeight) || 100;
        pos = words.map(function (w) {
            var r = w.getBoundingClientRect();
            // top of the word's line, plus a little offset by x so words on one line reveal left to right
            return r.top + y + ((r.left - box.left) / Math.max(box.width, 1)) * lh * 0.9;
        });
        lastTop = words[words.length - 1].getBoundingClientRect().top + y;
        projTop = projects.getBoundingClientRect().top + y;
    }
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

    var nav = document.querySelector('.navbar');
    var target = window.scrollY, cur = target, prev = target, hopped = window.scrollY > 0 && window.scrollY > lastTop - vh * 0.5;
    // Nav/anchor jumps (e.g. #skills) pass through the intro on the way down: don't hijack them with the hop.
    // The hop re-arms once the page is scrolled back up above the trigger.
    if (window.location.hash) hopped = true;
    document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href*="#"]');
        if (a) hopped = true;
    }, true);
    window.addEventListener('scroll', function () { target = window.scrollY; lastScrollT = performance.now(); }, { passive: true });

    function frame() {
        // smoothed scroll position drives the reveal, so it eases instead of snapping
        cur += (target - cur) * 0.1;
        if (Math.abs(target - cur) < 0.3) cur = target;
        var line = vh * 0.82, ramp = vh * 0.28;
        for (var i = 0; i < words.length; i++) {
            var t = Math.min(Math.max((line - (pos[i] - cur)) / ramp, 0), 1);
            var e = t * t * (3 - 2 * t);
            words[i].style.setProperty('--o', e.toFixed(3));
            words[i].style.transform = 'translateY(' + ((1 - e) * 24).toFixed(1) + 'px)';
        }
        // once the last word is fully revealed, glide down to Projects
        var dir = target - prev; prev = target;
        var trigger = lastTop - vh * 0.5;
        var stop = projTop - (nav ? nav.offsetHeight : 0);
        var now = performance.now();
        if (navJump) {
            hopped = true;
            if ((now - lastScrollT > 250 && now - jumpT > 150) || now - jumpT > 4000) {
                navJump = false;
                hopped = target > trigger; // landed past the intro: stay quiet; landed above it: stay armed
            }
        } else if (hopped && target < trigger - vh * 0.3) hopped = false; // scrolled back up: re-arm
        if (!hopped && dir > 0 && target > trigger && target < stop - 40) {
            hopped = true;
            window.scrollTo({ top: stop, behavior: 'smooth' });
        }
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
})();
