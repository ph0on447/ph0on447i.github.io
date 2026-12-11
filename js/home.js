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
})();
