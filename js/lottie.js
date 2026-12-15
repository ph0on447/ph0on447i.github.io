// Lottie animations (lottie-web, SVG renderer). The player loads only when an animation is near the viewport,
// and each animation plays only while it is on screen. .lottie files are zips: they are unzipped in the browser.
(function () {
    var hosts = document.querySelectorAll('[data-lottie]');
    if (!hosts.length) return;
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function loadScript(src) {
        return new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = src; s.onload = resolve; s.onerror = reject;
            document.head.appendChild(s);
        });
    }
    var lottieLoader, unzipLoader;
    function loadLottie() {
        return lottieLoader || (lottieLoader = loadScript('https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js').then(function () { return window.lottie; }));
    }
    function loadUnzip() {
        return unzipLoader || (unzipLoader = loadScript('https://cdn.jsdelivr.net/npm/fflate@0.8.2/umd/index.js').then(function () { return window.fflate; }));
    }

    function readDotLottie(path) {
        return Promise.all([loadUnzip(), fetch(path).then(function (r) { return r.arrayBuffer(); })]).then(function (res) {
            var fflate = res[0], files = fflate.unzipSync(new Uint8Array(res[1]));
            var manifest = JSON.parse(fflate.strFromU8(files['manifest.json']));
            var id = manifest.animations[0].id;
            var file = files['a/' + id + '.json'] || files['animations/' + id + '.json'];
            var data = JSON.parse(fflate.strFromU8(file));
            (data.assets || []).forEach(function (asset) {
                if (!asset.p || asset.e) return;
                var image = files['i/' + asset.p] || files['images/' + asset.p];
                if (!image) return;
                var binary = '';
                image.forEach(function (b) { binary += String.fromCharCode(b); });
                var type = /\.png$/i.test(asset.p) ? 'png' : /\.webp$/i.test(asset.p) ? 'webp' : 'jpeg';
                asset.u = '';
                asset.p = 'data:image/' + type + ';base64,' + btoa(binary);
                asset.e = 1;
            });
            return data;
        });
    }

    function source(host) {
        var path = host.getAttribute('data-lottie');
        if (!/\.lottie$/i.test(path)) return Promise.resolve({ path: path });
        return readDotLottie(path).then(
            function (data) { return { animationData: data }; },
            function (err) {
                var fb = host.getAttribute('data-lottie-fallback');
                if (fb) return { path: fb };
                throw err;
            }
        );
    }

    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            var host = entry.target;
            host._lottieVisible = entry.isIntersecting;
            if (entry.isIntersecting && !host._lottie && !host._lottieLoading) {
                host._lottieLoading = true;
                Promise.all([loadLottie(), source(host)]).then(function (r) {
                    host._lottie = r[0].loadAnimation(Object.assign({ container: host, renderer: 'svg', loop: true, autoplay: false }, r[1]));
                    host._lottie.addEventListener('DOMLoaded', function () {
                        host._lottieReady = true;
                        if (host._lottieVisible && !reduceMotion.matches) host._lottie.play();
                    });
                }).catch(function () {});
                return;
            }
            if (host._lottie && host._lottieReady) {
                if (entry.isIntersecting && !reduceMotion.matches) host._lottie.play();
                else host._lottie.pause();
            }
        });
    }, { rootMargin: '200px 0px' });
    hosts.forEach(function (h) { observer.observe(h); });
})();
