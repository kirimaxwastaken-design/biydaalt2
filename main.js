/* ============================================
   main.js — AJAX, TAB, SLIDE, CAROUSEL, JS
   Student se24d28 — Бие даалт 2
   ============================================ */

(function () {
    'use strict';

    /* ==========================================
       AJAX PAGE LOADER
       ========================================== */
    const PAGES = {
        home:        'home.html',
        vowels:      'vowels.html',
        consonants:  'consonants.html',
        numbers:     'numbers.html',
        symbols:     'symbols.html',
    };

    const contentArea  = document.getElementById('content');
    const pageLoader   = document.getElementById('page-loader');
    const loaderBar    = pageLoader ? pageLoader.querySelector('.loader-bar') : null;
    const navLinks     = document.querySelectorAll('.nav-link');

    /* Determine if we are in the shell (index.html) or a standalone page */
    const isShell = !!contentArea && !!pageLoader;

    function showLoader() {
        if (!pageLoader) return;
        pageLoader.classList.add('loading');
        loaderBar.style.width = '40%';
    }

    function hideLoader() {
        if (!pageLoader) return;
        loaderBar.style.width = '100%';
        setTimeout(() => {
            pageLoader.classList.remove('loading');
            loaderBar.style.width = '0%';
        }, 300);
    }

    function setActiveNav(page) {
        navLinks.forEach(link => {
            link.classList.toggle('active', link.dataset.page === page);
        });
    }

    function extractMain(html) {
        /* Pull the <main>…</main> section from fetched HTML */
        const match = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
        return match ? match[1] : '<p>Content not found.</p>';
    }

    function loadPage(page, pushState) {
        if (!PAGES[page]) return;
        showLoader();

        fetch(PAGES[page])
            .then(res => {
                if (!res.ok) throw new Error('Network response not ok');
                return res.text();
            })
            .then(html => {
                const inner = extractMain(html);
                contentArea.innerHTML = inner;
                contentArea.style.animation = 'none';
                void contentArea.offsetWidth; /* reflow to restart animation */
                contentArea.style.animation = '';

                setActiveNav(page);

                if (pushState) {
                    history.pushState({ page }, '', '#' + page);
                }

                /* Re-initialise components that live in the loaded content */
                initTabs();
                initSlide();
                initCarousels();
                initSymbols();
                initCounters();

                hideLoader();
                window.scrollTo(0, 0);
            })
            .catch(err => {
                console.error('AJAX load error:', err);
                contentArea.innerHTML = '<p style="padding:2rem;color:red;">Failed to load page.</p>';
                hideLoader();
            });
    }

    /* Intercept nav link clicks for AJAX loading (shell only) */
    if (isShell) {
        navLinks.forEach(link => {
            link.addEventListener('click', function (e) {
                e.preventDefault();
                const page = this.dataset.page;
                if (page) loadPage(page, true);
            });
        });

        /* Browser back/forward */
        window.addEventListener('popstate', function (e) {
            if (e.state && e.state.page) {
                loadPage(e.state.page, false);
            }
        });

        /* Load initial page based on hash or default to home */
        const initialPage = (location.hash.slice(1)) || 'home';
        loadPage(initialPage, true);
    } else {
        /* Standalone page: intercept nav links to navigate normally
           but keep the JS components alive */
        navLinks.forEach(link => {
            link.addEventListener('click', function (e) {
                const page = this.dataset.page;
                if (page && PAGES[page]) {
                    e.preventDefault();
                    window.location.href = PAGES[page];
                }
            });
        });

        /* Initialise components that are already in the DOM */
        initTabs();
        initSlide();
        initCarousels();
        initSymbols();
        initCounters();
    }


    /* ==========================================
       TAB COMPONENT  (vowels page)
       ========================================== */
    function initTabs() {
        const containers = document.querySelectorAll('.tab-container');
        containers.forEach(container => {
            const buttons  = container.querySelectorAll('.tab-btn');
            const contents = container.querySelectorAll('.tab-content');

            buttons.forEach(btn => {
                btn.addEventListener('click', function () {
                    const target = this.dataset.tab;

                    buttons.forEach(b => b.classList.remove('active'));
                    contents.forEach(c => c.classList.remove('active'));

                    this.classList.add('active');
                    const targetContent = container.querySelector('#tab-' + target);
                    if (targetContent) {
                        targetContent.classList.add('active');
                    }
                });
            });
        });
    }


    /* ==========================================
       SLIDE COMPONENT  (consonants page)
       ========================================== */
    function initSlide() {
        const container = document.getElementById('consonantSlide');
        if (!container) return;

        const slides       = container.querySelectorAll('.slide');
        const slideNumEl   = document.getElementById('slideNum');
        const slideTotalEl = document.getElementById('slideTotal');
        const progressBar  = document.getElementById('slideProgressBar');
        const prevBtn      = document.getElementById('slidePrev');
        const nextBtn      = document.getElementById('slideNext');

        let current = 0;
        const total = slides.length;

        if (slideTotalEl) slideTotalEl.textContent = total;

        function goToSlide(index) {
            slides[current].classList.remove('active');
            current = (index + total) % total;
            slides[current].classList.add('active');

            if (slideNumEl)  slideNumEl.textContent  = current + 1;
            if (progressBar) progressBar.style.width = ((current + 1) / total * 100) + '%';

            prevBtn.disabled = current === 0;
            nextBtn.disabled = current === total - 1;
        }

        goToSlide(0); /* initialise */

        if (prevBtn) prevBtn.addEventListener('click', () => goToSlide(current - 1));
        if (nextBtn) nextBtn.addEventListener('click', () => goToSlide(current + 1));

        /* Keyboard navigation when consonants page is active */
        document.addEventListener('keydown', function slideKeys(e) {
            if (!document.getElementById('consonantSlide')) {
                document.removeEventListener('keydown', slideKeys);
                return;
            }
            if (e.key === 'ArrowLeft')  goToSlide(current - 1);
            if (e.key === 'ArrowRight') goToSlide(current + 1);
        });
    }


    /* ==========================================
       CAROUSEL COMPONENT  (home + numbers page)
       ========================================== */
    function initCarousels() {
        initHomeCarousel();
        initNumCarousel();
    }

    /* — Home carousel — */
    function initHomeCarousel() {
        const wrapper = document.getElementById('homeCarousel');
        if (!wrapper) return;

        const track   = document.getElementById('carouselTrack');
        const dotsEl  = document.getElementById('carouselDots');
        const prevBtn = document.getElementById('carouselPrev');
        const nextBtn = document.getElementById('carouselNext');
        const slides  = track.querySelectorAll('.carousel-slide');

        let current    = 0;
        let autoTimer  = null;
        const total    = slides.length;

        /* Build dots */
        dotsEl.innerHTML = '';
        slides.forEach((_, i) => {
            const dot = document.createElement('div');
            dot.className = 'dot' + (i === 0 ? ' active' : '');
            dot.addEventListener('click', () => { goTo(i); resetAuto(); });
            dotsEl.appendChild(dot);
        });

        function goTo(index) {
            current = (index + total) % total;
            track.style.transform = 'translateX(-' + (current * 100) + '%)';
            dotsEl.querySelectorAll('.dot').forEach((d, i) => {
                d.classList.toggle('active', i === current);
            });
        }

        function resetAuto() {
            clearInterval(autoTimer);
            autoTimer = setInterval(() => goTo(current + 1), 4500);
        }

        if (prevBtn) prevBtn.addEventListener('click', () => { goTo(current - 1); resetAuto(); });
        if (nextBtn) nextBtn.addEventListener('click', () => { goTo(current + 1); resetAuto(); });

        /* Touch/swipe support */
        addSwipe(wrapper, () => { goTo(current + 1); resetAuto(); }, () => { goTo(current - 1); resetAuto(); });

        goTo(0);
        resetAuto();
    }

    /* — Numbers carousel — */
    function initNumCarousel() {
        const wrapper  = document.getElementById('numCarousel');
        if (!wrapper) return;

        const track    = document.getElementById('numTrack');
        const dotsEl   = document.getElementById('numDots');
        const prevBtn  = document.getElementById('numPrev');
        const nextBtn  = document.getElementById('numNext');
        const currEl   = document.getElementById('numCurrent');
        const totalEl  = document.getElementById('numTotal');
        const slides   = track.querySelectorAll('.num-slide');

        let current = 0;
        const total = slides.length;

        if (totalEl) totalEl.textContent = total;

        /* Build dots */
        dotsEl.innerHTML = '';
        slides.forEach((_, i) => {
            const dot = document.createElement('div');
            dot.className = 'dot' + (i === 0 ? ' active' : '');
            dot.addEventListener('click', () => goTo(i));
            dotsEl.appendChild(dot);
        });

        function goTo(index) {
            current = (index + total) % total;
            track.style.transform = 'translateX(-' + (current * 100) + '%)';
            if (currEl) currEl.textContent = current + 1;
            dotsEl.querySelectorAll('.dot').forEach((d, i) => {
                d.classList.toggle('active', i === current);
            });
        }

        if (prevBtn) prevBtn.addEventListener('click', () => goTo(current - 1));
        if (nextBtn) nextBtn.addEventListener('click', () => goTo(current + 1));

        /* Touch/swipe support */
        addSwipe(wrapper, () => goTo(current + 1), () => goTo(current - 1));

        goTo(0);
    }


    /* ==========================================
       SYMBOLS — Click to Copy
       ========================================== */
    function initSymbols() {
        const grid  = document.getElementById('symbolsGrid');
        const toast = document.getElementById('copyToast');
        if (!grid || !toast) return;

        grid.querySelectorAll('.sym-card[data-copyable]').forEach(card => {
            card.addEventListener('click', function () {
                const sym = this.dataset.symbol;
                if (!sym) return;

                /* Clipboard API with fallback */
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(sym).then(() => showToast(sym));
                } else {
                    const ta = document.createElement('textarea');
                    ta.value = sym;
                    ta.style.position = 'fixed';
                    ta.style.opacity  = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    document.body.removeChild(ta);
                    showToast(sym);
                }

                this.classList.add('copied');
                setTimeout(() => this.classList.remove('copied'), 1000);
            });
        });

        function showToast(sym) {
            toast.textContent = '"' + sym + '" Copied!';
            toast.classList.add('show');
            clearTimeout(toast._timer);
            toast._timer = setTimeout(() => toast.classList.remove('show'), 2000);
        }
    }


    /* ==========================================
       JS EXTRA: Animated counters on home stats
       ========================================== */
    function initCounters() {
        const statNums = document.querySelectorAll('.stat-num');
        if (!statNums.length) return;

        statNums.forEach(el => {
            const target   = parseInt(el.textContent, 10);
            const duration = 900;
            const step     = 16;
            const steps    = Math.floor(duration / step);
            let count      = 0;
            let frame      = 0;

            el.textContent = '0';

            const timer = setInterval(() => {
                frame++;
                count = Math.round(easeOut(frame, 0, target, steps));
                el.textContent = count;
                if (frame >= steps) {
                    clearInterval(timer);
                    el.textContent = target;
                }
            }, step);
        });

        function easeOut(t, b, c, d) {
            t /= d;
            return -c * t * (t - 2) + b;
        }
    }


    /* ==========================================
       UTILITY — Touch swipe detection
       ========================================== */
    function addSwipe(el, onLeft, onRight) {
        let startX = null;

        el.addEventListener('touchstart', e => {
            startX = e.touches[0].clientX;
        }, { passive: true });

        el.addEventListener('touchend', e => {
            if (startX === null) return;
            const diff = startX - e.changedTouches[0].clientX;
            if (Math.abs(diff) > 40) {
                diff > 0 ? onLeft() : onRight();
            }
            startX = null;
        }, { passive: true });
    }

})();
