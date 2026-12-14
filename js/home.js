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

    // ---- Intro: scroll-scrubbed word reveal ----
    var intro = document.getElementById('intro');
    var scrub = intro && intro.querySelector('.scrub');
    if (!scrub) return;

    // wrap every word (a space is kept between them); the accent <span>s are unwrapped and their words get .accent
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
            } else if (n.nodeType === 1 && n.tagName === 'SPAN') {
                wrap(n, true);
                while (n.firstChild) node.insertBefore(n.firstChild, n);
                node.removeChild(n);
            }
        });
    })(scrub, false);

    var words = Array.prototype.slice.call(scrub.querySelectorAll('.w'));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var pos = [], vh = window.innerHeight;
    function measure() {
        vh = window.innerHeight;
        var y = window.scrollY, box = scrub.getBoundingClientRect();
        var lh = parseFloat(getComputedStyle(scrub).lineHeight) || 100;
        pos = words.map(function (w) {
            var r = w.getBoundingClientRect();
            // line position, plus a small x offset so words on one line reveal left to right
            return r.top + y + ((r.left - box.left) / Math.max(box.width, 1)) * lh * 0.9;
        });
    }
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

    var target = window.scrollY, cur = target;
    window.addEventListener('scroll', function () { target = window.scrollY; }, { passive: true });

    function frame() {
        // eased copy of the scroll position drives the reveal
        cur += (target - cur) * 0.1;
        if (Math.abs(target - cur) < 0.3) cur = target;
        var line = vh * 0.82, ramp = vh * 0.28;
        for (var i = 0; i < words.length; i++) {
            var t = Math.min(Math.max((line - (pos[i] - cur)) / ramp, 0), 1);
            var e = t * t * (3 - 2 * t);
            words[i].style.setProperty('--o', e.toFixed(3));
            words[i].style.transform = 'translateY(' + ((1 - e) * 24).toFixed(1) + 'px)';
        }
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
})();
