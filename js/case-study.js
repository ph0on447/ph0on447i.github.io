// Shared by every case study page (projects/*.html).
document.documentElement.classList.add('js');

// Mobile menu
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');
if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => navMenu.classList.toggle('active'));
    navMenu.querySelectorAll('a').forEach(a =>
        a.addEventListener('click', () => navMenu.classList.remove('active')));
}

// Fade-in on scroll
const items = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                e.target.classList.add('is-visible');
                io.unobserve(e.target);
            }
        });
    }, { threshold: 0.08, rootMargin: '0px 0px -60px 0px' });
    items.forEach(el => io.observe(el));
} else {
    items.forEach(el => el.classList.add('is-visible'));
}

// Vertical social-ad frame (e.g. FIFA page): click to play/pause, pause off-screen,
// and a button that hides the mock interface to show the full-bleed video.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('[data-reel]').forEach(wrap => {
    const frame = wrap.querySelector('.reel');
    const video = wrap.querySelector('video');
    const toggle = wrap.querySelector('[data-reel-toggle]');
    let userPaused = reduceMotion;

    const sync = () => frame.classList.toggle('reel--paused', video.paused);
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    sync();

    frame.addEventListener('click', () => {
        if (video.paused) { userPaused = false; video.play().catch(() => {}); }
        else { userPaused = true; video.pause(); }
    });

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([e]) => {
            if (e.isIntersecting) { if (!userPaused) video.play().catch(() => {}); }
            else video.pause();
        }, { threshold: 0.4 }).observe(frame);
    } else if (!userPaused) {
        video.play().catch(() => {});
    }

    const sound = wrap.querySelector('[data-reel-sound]');
    if (sound) {
        sound.addEventListener('click', () => {
            video.muted = !video.muted;
            sound.setAttribute('aria-pressed', String(!video.muted));
            sound.textContent = video.muted ? 'Turn sound on' : 'Turn sound off';
        });
    }

    if (toggle) {
        toggle.addEventListener('click', () => {
            const bare = frame.classList.toggle('reel--bare');
            toggle.setAttribute('aria-pressed', String(bare));
            toggle.textContent = bare ? 'Show interface' : 'Hide interface';
        });
    }
});
