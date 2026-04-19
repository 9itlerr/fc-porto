const tunnelSystem = document.getElementById('tunnel-system');
const segmentsContainer = document.getElementById('tunnel-segments');
const framesContainer = document.getElementById('frames-container');
const scrollProxy = document.getElementById('scroll-proxy');
const intro = document.getElementById('intro');
const depthCounter = document.getElementById('depth-counter');
const frameCounter = document.getElementById('frame-counter');
const frameTotal = document.getElementById('frame-total');
const soundToggle = document.getElementById('sound-toggle');
const hudOpenArtworks = document.getElementById('hud-open-artworks');
const hudOpenContact = document.getElementById('hud-open-contact');
const portal = document.getElementById('portal');
const portalTitle = document.getElementById('portal-title');
const portalClose = document.getElementById('portal-close');
const portalBackdrop = document.getElementById('portal-backdrop');
const portalTabArtworks = document.getElementById('portal-tab-artworks');
const portalTabContact = document.getElementById('portal-tab-contact');
const portalViewArtworks = document.getElementById('portal-view-artworks');
const portalViewContact = document.getElementById('portal-view-contact');
const portalGallery = document.getElementById('portal-gallery');
const artworkLightbox = document.getElementById('artwork-lightbox');
const artworkLightboxBackdrop = document.getElementById('artwork-lightbox-backdrop');
const artworkLightboxClose = document.getElementById('artwork-lightbox-close');
const artworkLightboxImage = document.getElementById('artwork-lightbox-image');
const artworkLightboxTitle = document.getElementById('artwork-lightbox-title');
const artworkLightboxSubtitle = document.getElementById('artwork-lightbox-subtitle');
const artworkLightboxTag = document.getElementById('artwork-lightbox-tag');
const DEFAULT_CONTACT_EMAIL = 'your-email@example.com';
const CONTACT_EMAIL = (document.body.dataset.contactEmail || DEFAULT_CONTACT_EMAIL).trim();

const FRAME_SPACING = 2100;
const ENTRY_OFFSET = 1000;
const SEGMENT_SPACING = 760;
const SEGMENT_LOOKAHEAD = 1400;
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SCROLL_SMOOTHING = prefersReducedMotion ? 0.42 : 0.2;
const POINTER_SMOOTHING = prefersReducedMotion ? 0.38 : 0.24;
const RENDER_EPSILON = 0.28;
const POINTER_EPSILON = 0.0032;
const FOCUS_EPSILON = 14;
const MAX_SEGMENTS = 42;
const SWAY_X_INTENSITY = 48;
const SWAY_Y_INTENSITY = 34;
let rafHandle = 0;
let portalHideTimer = 0;
let lightboxHideTimer = 0;

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

const entries = [
    {
        title: '3aya Portrait',
        code: 'V01-A',
        subtitle: 'Original frame',
        image: 'work/IMG_7379.jpg',
        tag: 'Before',
        tagClass: 'before',
        toneClass: 'tone-before'
    },
    {
        title: '3aya Portrait',
        code: 'V01-B',
        subtitle: 'Final grade',
        image: 'work/3aya.jpg',
        tag: 'After',
        tagClass: 'after',
        toneClass: 'tone-after'
    },
    {
        title: '3aya Portrait',
        code: 'V01-C',
        subtitle: 'Alternative treatment',
        image: 'work/3aya 3.jpg',
        tag: 'Variant',
        tagClass: 'variant',
        toneClass: 'tone-after'
    },
    {
        title: 'Adem Street Session',
        code: 'V02-A',
        subtitle: 'Original frame',
        image: 'work/IMG_20251228_101150.jpg',
        tag: 'Before',
        tagClass: 'before',
        toneClass: 'tone-before'
    },
    {
        title: 'Adem Street Session',
        code: 'V02-B',
        subtitle: 'Final grade',
        image: 'work/zab w akhw.jpg',
        tag: 'After',
        tagClass: 'after',
        toneClass: 'tone-after'
    },
    {
        title: 'Adem Street Session',
        code: 'V02-C',
        subtitle: 'Second color pass',
        image: 'work/zab w akhw1.jpg',
        tag: 'Variant',
        tagClass: 'variant',
        toneClass: 'tone-after'
    },
    {
        title: 'Ons Portrait',
        code: 'V03-A',
        subtitle: 'Original frame',
        image: 'work/ons.jpg',
        tag: 'Before',
        tagClass: 'before',
        toneClass: 'tone-before'
    },
    {
        title: 'Ons Portrait',
        code: 'V03-B',
        subtitle: 'Final grade',
        image: 'work/ons2.0.jpg',
        tag: 'After',
        tagClass: 'after',
        toneClass: 'tone-after'
    },
    {
        title: 'Kid Portrait',
        code: 'V04-A',
        subtitle: 'Source image',
        image: 'work/kid.jpg',
        tag: 'Before',
        tagClass: 'before',
        toneClass: 'tone-before'
    },
    {
        title: 'Castro Composite',
        code: 'V04-B',
        subtitle: 'Composite final',
        image: 'work/castro.jpg',
        tag: 'After',
        tagClass: 'after',
        toneClass: 'tone-after'
    },
    {
        title: 'Ye Poster Treatment',
        code: 'ART-01',
        subtitle: 'Standalone artwork',
        image: 'work/kanye.jpg',
        tag: 'Artwork',
        tagClass: 'artwork',
        toneClass: 'tone-art'
    },
    {
        title: 'Nousa Portrait Cut',
        code: 'ART-02',
        subtitle: 'Standalone artwork',
        image: 'work/nousa2.0.jpg',
        tag: 'Artwork',
        tagClass: 'artwork',
        toneClass: 'tone-art'
    }
];

const state = {
    currentScroll: window.scrollY,
    targetScroll: window.scrollY,
    pointerX: 0,
    pointerY: 0,
    pointerTargetX: 0,
    pointerTargetY: 0,
    maxDepth: 0,
    firstFrameDepth: ENTRY_OFFSET,
    frameData: [],
    focusDepth: Number.NaN
};

const audioState = {
    context: null,
    master: null,
    started: false,
    enabled: false
};

function requestRender() {
    if (rafHandle !== 0) {
        return;
    }

    rafHandle = requestAnimationFrame(render);
}

function getPathAtZ(z) {
    const depth = -z;
    const t = depth * 0.001;

    return {
        x: Math.sin(t * 1.6) * 360 + Math.sin(t * 0.45) * 140,
        y: Math.cos(t * 1.2 + 0.8) * 170 + Math.sin(t * 0.62) * 70,
        roll: depth * 0.013 + Math.sin(t * 1.8) * 13
    };
}

function contactFormTemplate(extraClass = '') {
    return `
        <form class="contact-form ${extraClass}" data-contact-form novalidate>
            <div class="contact-grid">
                <label class="contact-field">
                    <span>Name / Studio</span>
                    <input type="text" name="name" autocomplete="name" required placeholder="Your name or studio">
                </label>
                <label class="contact-field">
                    <span>Email</span>
                    <input type="email" name="email" autocomplete="email" required placeholder="you@brand.com">
                </label>
            </div>

            <div class="contact-grid contact-grid--meta">
                <label class="contact-field">
                    <span>Project Type</span>
                    <select name="projectType" required>
                        <option value="" selected disabled>Select one</option>
                        <option>Music video</option>
                        <option>Commercial</option>
                        <option>Social campaign</option>
                        <option>Portrait edit</option>
                        <option>Other</option>
                    </select>
                </label>
                <label class="contact-field">
                    <span>Timeline</span>
                    <input type="text" name="timeline" required placeholder="e.g. 2 weeks">
                </label>
            </div>

            <label class="contact-field contact-field--message">
                <span>Creative Brief</span>
                <textarea name="message" rows="4" required placeholder="Mood, references, deliverables, and vibe direction."></textarea>
            </label>

            <div class="contact-actions">
                <button class="contact-submit" type="submit">Transmit Brief</button>
                <a class="contact-direct" href="mailto:${CONTACT_EMAIL}">Direct Email</a>
            </div>

            <p class="contact-status" data-contact-status aria-live="polite"></p>
        </form>
    `;
}

function frameTemplate(entry) {
    return `
        <article class="frame-card frame-card--image">
            <div class="media">
                <img class="image ${entry.toneClass}" src="${entry.image}" alt="${entry.title}" loading="lazy" decoding="async">
                <span class="chip chip-${entry.tagClass}">${entry.tag}</span>
                <div class="meta meta-overlay">
                    <div class="meta-head">
                        <h2 class="meta-title">${entry.title}</h2>
                        <span class="meta-code">${entry.code}</span>
                    </div>
                    <p class="meta-sub">${entry.subtitle}</p>
                </div>
            </div>
        </article>
    `;
}

function buildFrames() {
    const frameData = [];
    framesContainer.innerHTML = '';

    entries.forEach((entry, index) => {
        const frame = document.createElement('article');
        const z = -(ENTRY_OFFSET + index * FRAME_SPACING);
        const side = index % 2 === 0 ? 1 : -1;
        const offsetX = side * (92 + (index % 4) * 34);
        const offsetY = Math.sin(index * 0.9) * 72 + Math.cos(index * 0.57) * 24;

        frame.className = 'frame frame--image';
        frame.dataset.z = String(z);
        frame.dataset.index = String(index);
        frame.innerHTML = frameTemplate(entry);

        framesContainer.appendChild(frame);
        frameData.push({
            node: frame,
            z,
            offsetX,
            offsetY,
            trackable: true,
            index,
            focusCache: '',
            opacityCache: ''
        });
    });

    const finalFrame = document.createElement('article');
    const finalZ = -(ENTRY_OFFSET + entries.length * FRAME_SPACING);

    finalFrame.className = 'frame frame--end';
    finalFrame.dataset.z = String(finalZ);
    finalFrame.innerHTML = `
        <div class="finale finale--contact">
            <div class="contact-copy">
                <p class="finale-kicker">Work Inquiry Portal</p>
                <h2 class="finale-title">TRANSMIT YOUR NEXT PROJECT</h2>
                <p class="finale-note">Drop your brief from inside the tunnel. I reply with concept notes, timing, and a custom grade direction.</p>
                <div class="contact-pills" aria-hidden="true">
                    <span class="contact-pill">48h response</span>
                    <span class="contact-pill">Remote worldwide</span>
                    <span class="contact-pill">Clips + stills</span>
                </div>
            </div>

            ${contactFormTemplate('contact-form--tunnel')}
        </div>
    `;

    framesContainer.appendChild(finalFrame);
    frameData.push({
        node: finalFrame,
        z: finalZ,
        offsetX: 0,
        offsetY: 0,
        trackable: false,
        index: entries.length,
        focusCache: '',
        opacityCache: ''
    });

    state.frameData = frameData;
    const firstTrackableFrame = frameData.find((item) => item.trackable);
    state.firstFrameDepth = firstTrackableFrame ? Math.abs(firstTrackableFrame.z) : ENTRY_OFFSET;
    state.maxDepth = Math.abs(finalZ) + 1700;
    frameTotal.textContent = String(entries.length).padStart(2, '0');
}

function portalArtworkTemplate(entry, index) {
    return `
        <article class="portal-artwork">
            <button class="portal-artwork-open" type="button" data-artwork-index="${index}" aria-label="Open ${entry.title}">
                <div class="portal-artwork-media">
                    <img class="portal-artwork-image ${entry.toneClass}" src="${entry.image}" alt="${entry.title}" loading="lazy" decoding="async">
                    <span class="chip chip-${entry.tagClass}">${entry.tag}</span>
                </div>
                <div class="portal-artwork-meta">
                    <h3>${entry.title}</h3>
                    <p>${entry.subtitle}</p>
                </div>
            </button>
        </article>
    `;
}

function renderPortalGallery() {
    if (!portalGallery) {
        return;
    }

    portalGallery.innerHTML = entries.map((entry, index) => portalArtworkTemplate(entry, index)).join('');
}

function openArtworkLightbox(index) {
    if (!artworkLightbox || !artworkLightboxImage || !artworkLightboxTitle || !artworkLightboxSubtitle || !artworkLightboxTag) {
        return;
    }

    const entry = entries[index];

    if (!entry) {
        return;
    }

    artworkLightboxImage.src = entry.image;
    artworkLightboxImage.alt = entry.title;
    artworkLightboxTitle.textContent = entry.title;
    artworkLightboxSubtitle.textContent = entry.subtitle;
    artworkLightboxTag.textContent = entry.tag;

    window.clearTimeout(lightboxHideTimer);
    artworkLightbox.hidden = false;
    requestAnimationFrame(() => {
        artworkLightbox.classList.add('is-open');
    });
}

function closeArtworkLightbox(immediate = false) {
    if (!artworkLightbox || artworkLightbox.hidden) {
        return;
    }

    artworkLightbox.classList.remove('is-open');
    window.clearTimeout(lightboxHideTimer);

    if (immediate) {
        artworkLightbox.hidden = true;
        return;
    }

    lightboxHideTimer = window.setTimeout(() => {
        artworkLightbox.hidden = true;
    }, 200);
}

function bindArtworkGallery() {
    if (portalGallery) {
        portalGallery.addEventListener('click', (event) => {
            const trigger = event.target.closest('[data-artwork-index]');

            if (!trigger) {
                return;
            }

            const index = Number(trigger.dataset.artworkIndex);

            if (Number.isNaN(index)) {
                return;
            }

            openArtworkLightbox(index);
        });
    }

    if (artworkLightboxClose) {
        artworkLightboxClose.addEventListener('click', () => {
            closeArtworkLightbox();
        });
    }

    if (artworkLightboxBackdrop) {
        artworkLightboxBackdrop.addEventListener('click', () => {
            closeArtworkLightbox();
        });
    }
}

function setPortalPage(page) {
    if (!portalViewArtworks || !portalViewContact) {
        return;
    }

    closeArtworkLightbox(true);

    const isContact = page === 'contact';

    portalViewArtworks.hidden = isContact;
    portalViewContact.hidden = !isContact;

    if (portalTabArtworks) {
        portalTabArtworks.classList.toggle('is-active', !isContact);
        portalTabArtworks.setAttribute('aria-selected', String(!isContact));
    }

    if (portalTabContact) {
        portalTabContact.classList.toggle('is-active', isContact);
        portalTabContact.setAttribute('aria-selected', String(isContact));
    }

    if (portalTitle) {
        portalTitle.textContent = isContact ? 'Contact Page' : 'Artwork Gallery';
    }

    if (isContact) {
        const firstField = portalViewContact.querySelector('input, select, textarea');

        if (firstField) {
            firstField.focus({ preventScroll: true });
        }
    }
}

function openPortal(page) {
    if (!portal) {
        return;
    }

    setPortalPage(page);
    window.clearTimeout(portalHideTimer);

    if (portal.hidden) {
        portal.hidden = false;
        requestAnimationFrame(() => {
            portal.classList.add('is-open');
        });
    } else {
        portal.classList.add('is-open');
    }

    document.body.classList.add('portal-open');
}

function closePortal() {
    if (!portal || portal.hidden) {
        return;
    }

    closeArtworkLightbox(true);
    portal.classList.remove('is-open');
    document.body.classList.remove('portal-open');

    window.clearTimeout(portalHideTimer);
    portalHideTimer = window.setTimeout(() => {
        portal.hidden = true;
    }, 220);
}

function bindPortalControls() {
    if (hudOpenArtworks) {
        hudOpenArtworks.addEventListener('click', () => {
            openPortal('artworks');
        });
    }

    if (hudOpenContact) {
        hudOpenContact.addEventListener('click', () => {
            openPortal('contact');
        });
    }

    if (portalTabArtworks) {
        portalTabArtworks.addEventListener('click', () => {
            setPortalPage('artworks');
        });
    }

    if (portalTabContact) {
        portalTabContact.addEventListener('click', () => {
            setPortalPage('contact');
        });
    }

    if (portalClose) {
        portalClose.addEventListener('click', closePortal);
    }

    if (portalBackdrop) {
        portalBackdrop.addEventListener('click', closePortal);
    }

    window.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            if (artworkLightbox && !artworkLightbox.hidden) {
                closeArtworkLightbox();
                return;
            }

            closePortal();
        }
    });
}

function positionFrames() {
    state.frameData.forEach((item) => {
        const path = getPathAtZ(item.z);
        const x = path.x + item.offsetX;
        const y = path.y + item.offsetY;
        const yaw = item.offsetX * -0.03;
        const pitch = item.offsetY * 0.017;

        item.node.style.transform = `translate3d(${x}px, ${y}px, ${item.z}px) rotateY(${yaw}deg) rotateX(${pitch}deg) rotateZ(${path.roll * 0.26}deg)`;
    });
}

function initTunnelSegments() {
    segmentsContainer.innerHTML = '';

    const rawCount = Math.ceil((state.maxDepth + SEGMENT_LOOKAHEAD) / SEGMENT_SPACING);
    const count = Math.max(26, Math.min(rawCount, MAX_SEGMENTS));

    for (let i = 0; i < count; i += 1) {
        const z = -i * SEGMENT_SPACING;
        const path = getPathAtZ(z);
        const segment = document.createElement('div');
        const scale = 1 + i * 0.011;

        segment.className = 'tunnel-segment';
        segment.style.opacity = `${0.06 + (1 - i / count) * 0.06}`;
        segment.style.transform = `translate3d(${path.x}px, ${path.y}px, ${z}px) rotateZ(${path.roll + i * 9}deg) scale(${scale})`;
        segmentsContainer.appendChild(segment);
    }
}

function setScrollProxyHeight() {
    const minHeight = Math.round(window.innerHeight * 8);
    const desiredHeight = Math.round(state.maxDepth * 1.22);
    scrollProxy.style.height = `${Math.max(minHeight, desiredHeight)}px`;
}

function updateFrameFocus(currentDepth) {
    let activeIndex = 0;
    let nearestDistance = Number.POSITIVE_INFINITY;

    state.frameData.forEach((item) => {
        const distance = Math.abs(currentDepth + item.z);
        const focus = Math.max(0, 1 - distance / 2100);
        const focusValue = focus.toFixed(3);
        const opacityValue = (0.28 + focus * 0.72).toFixed(3);

        if (item.focusCache !== focusValue) {
            item.node.style.setProperty('--focus', focusValue);
            item.focusCache = focusValue;
        }

        if (item.opacityCache !== opacityValue) {
            item.node.style.setProperty('--depth-opacity', opacityValue);
            item.opacityCache = opacityValue;
        }

        if (item.trackable && distance < nearestDistance) {
            nearestDistance = distance;
            activeIndex = item.index;
        }
    });

    frameCounter.textContent = String(activeIndex + 1).padStart(2, '0');
}

function render() {
    rafHandle = 0;

    state.currentScroll += (state.targetScroll - state.currentScroll) * SCROLL_SMOOTHING;
    state.pointerX += (state.pointerTargetX - state.pointerX) * POINTER_SMOOTHING;
    state.pointerY += (state.pointerTargetY - state.pointerY) * POINTER_SMOOTHING;

    const maxScroll = Math.max(1, scrollProxy.offsetHeight - window.innerHeight);
    const ratio = 1 - clamp(state.currentScroll / maxScroll, 0, 1);
    const currentDepth = ratio * state.maxDepth;
    const path = getPathAtZ(-currentDepth);

    const swayX = state.pointerX * SWAY_X_INTENSITY;
    const swayY = state.pointerY * SWAY_Y_INTENSITY;

    tunnelSystem.style.transform = `translate3d(${(-path.x + swayX).toFixed(2)}px, ${(-path.y + swayY).toFixed(2)}px, ${currentDepth.toFixed(2)}px) rotateX(${(state.pointerY * -2.8).toFixed(2)}deg) rotateY(${(state.pointerX * 3).toFixed(2)}deg) rotateZ(${(-path.roll * 0.21).toFixed(2)}deg)`;

    depthCounter.textContent = Math.floor(currentDepth).toString().padStart(5, '0');

    if (Number.isNaN(state.focusDepth) || Math.abs(currentDepth - state.focusDepth) > FOCUS_EPSILON) {
        updateFrameFocus(currentDepth);
        state.focusDepth = currentDepth;
    }

    const introFadeStart = state.firstFrameDepth * 0.22;
    const introFadeEnd = state.firstFrameDepth * 0.95;
    const introProgress = clamp((currentDepth - introFadeStart) / Math.max(1, introFadeEnd - introFadeStart), 0, 1);
    const introOpacity = 1 - introProgress;
    intro.style.opacity = introOpacity.toFixed(3);
    intro.style.transform = `translate(-50%, ${(-introProgress * 34).toFixed(2)}px)`;

    const scrollDelta = Math.abs(state.targetScroll - state.currentScroll);
    const pointerDelta = Math.abs(state.pointerTargetX - state.pointerX) + Math.abs(state.pointerTargetY - state.pointerY);

    if (scrollDelta > RENDER_EPSILON || pointerDelta > POINTER_EPSILON) {
        requestRender();
        return;
    }

    if (scrollDelta > 0 || pointerDelta > 0) {
        state.currentScroll = state.targetScroll;
        state.pointerX = state.pointerTargetX;
        state.pointerY = state.pointerTargetY;
        requestRender();
    }
}

function createAmbientMusic() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) {
        if (soundToggle) {
            soundToggle.textContent = 'NO AUDIO';
            soundToggle.disabled = true;
        }

        return;
    }

    const context = new AudioContextClass();
    const master = context.createGain();
    const lowPass = context.createBiquadFilter();
    const highPass = context.createBiquadFilter();

    master.gain.value = 0.0001;
    lowPass.type = 'lowpass';
    lowPass.frequency.value = 430;
    highPass.type = 'highpass';
    highPass.frequency.value = 28;

    master.connect(lowPass);
    lowPass.connect(highPass);
    highPass.connect(context.destination);

    const drones = [
        { freq: 43, type: 'sine', gain: 0.11 },
        { freq: 64, type: 'triangle', gain: 0.06 },
        { freq: 86, type: 'sawtooth', gain: 0.02 }
    ];

    drones.forEach((layer) => {
        const oscillator = context.createOscillator();
        const layerGain = context.createGain();

        oscillator.type = layer.type;
        oscillator.frequency.value = layer.freq;
        layerGain.gain.value = layer.gain;

        oscillator.connect(layerGain);
        layerGain.connect(master);
        oscillator.start();
    });

    const driftOscillator = context.createOscillator();
    const driftGain = context.createGain();

    driftOscillator.type = 'sine';
    driftOscillator.frequency.value = 0.07;
    driftGain.gain.value = 35;

    driftOscillator.connect(driftGain);
    driftGain.connect(lowPass.frequency);
    driftOscillator.start();

    const noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);

    for (let i = 0; i < data.length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * 0.35;
    }

    const noiseSource = context.createBufferSource();
    const noiseFilter = context.createBiquadFilter();
    const noiseGain = context.createGain();

    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 860;
    noiseFilter.Q.value = 0.65;
    noiseGain.gain.value = 0.012;

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(master);
    noiseSource.start();

    audioState.context = context;
    audioState.master = master;
    audioState.started = true;
}

async function toggleSound() {
    if (!audioState.started) {
        createAmbientMusic();
    }

    if (!audioState.context || !audioState.master) {
        return;
    }

    if (audioState.context.state === 'suspended') {
        try {
            await audioState.context.resume();
        } catch (error) {
            return;
        }
    }

    audioState.enabled = !audioState.enabled;

    const now = audioState.context.currentTime;
    const targetGain = audioState.enabled ? 0.14 : 0.0001;
    audioState.master.gain.cancelScheduledValues(now);
    audioState.master.gain.linearRampToValueAtTime(targetGain, now + 0.45);

    soundToggle.textContent = audioState.enabled ? 'SOUND ON' : 'SOUND OFF';
    soundToggle.setAttribute('aria-pressed', String(audioState.enabled));
}

function buildContactMailto(form) {
    const formData = new FormData(form);
    const name = (formData.get('name') || '').toString().trim();
    const email = (formData.get('email') || '').toString().trim();
    const projectType = (formData.get('projectType') || '').toString().trim();
    const timeline = (formData.get('timeline') || '').toString().trim();
    const message = (formData.get('message') || '').toString().trim();

    const subject = `[Work Inquiry] ${projectType || 'New Project'} - ${name || 'Client'}`;
    const body = [
        'New inquiry from the Red Tunnel portfolio',
        '',
        `Name / Studio: ${name}`,
        `Email: ${email}`,
        `Project Type: ${projectType}`,
        `Timeline: ${timeline}`,
        '',
        'Creative Brief:',
        message
    ].join('\n');

    return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function bindContactForms() {
    const forms = document.querySelectorAll('[data-contact-form]');
    const directLinks = document.querySelectorAll('.contact-direct');

    directLinks.forEach((link) => {
        link.href = `mailto:${CONTACT_EMAIL}`;
    });

    forms.forEach((form) => {
        const status = form.querySelector('[data-contact-status]');

        if (!status) {
            return;
        }

        if (CONTACT_EMAIL === DEFAULT_CONTACT_EMAIL) {
            status.textContent = 'Set your contact email in index.html to receive submissions.';
        }

        form.addEventListener('submit', (event) => {
            event.preventDefault();

            if (!form.reportValidity()) {
                return;
            }

            if (CONTACT_EMAIL === DEFAULT_CONTACT_EMAIL) {
                status.textContent = 'Update data-contact-email in index.html before sending.';
                return;
            }

            window.location.href = buildContactMailto(form);
            status.textContent = 'Draft opened in your mail app. Send it to lock the project.';
            form.reset();
        });
    });
}

function init() {
    buildFrames();
    renderPortalGallery();
    positionFrames();
    initTunnelSegments();
    setScrollProxyHeight();
    setPortalPage('artworks');

    const maxScroll = Math.max(0, scrollProxy.offsetHeight - window.innerHeight);
    window.scrollTo(0, maxScroll);

    updateFrameFocus(0);
    state.focusDepth = 0;

    state.targetScroll = window.scrollY;
    state.currentScroll = window.scrollY;
    state.pointerTargetX = 0;
    state.pointerTargetY = 0;

    if (soundToggle) {
        soundToggle.addEventListener('click', toggleSound);
    }

    bindArtworkGallery();
    bindPortalControls();
    bindContactForms();

    requestRender();
}

window.addEventListener('scroll', () => {
    state.targetScroll = window.scrollY;
    requestRender();
}, { passive: true });

window.addEventListener('mousemove', (event) => {
    state.pointerTargetX = event.clientX / window.innerWidth - 0.5;
    state.pointerTargetY = event.clientY / window.innerHeight - 0.5;
    requestRender();
}, { passive: true });

window.addEventListener('mouseleave', () => {
    state.pointerTargetX = 0;
    state.pointerTargetY = 0;
    requestRender();
});

window.addEventListener('resize', () => {
    setScrollProxyHeight();
    positionFrames();
    initTunnelSegments();
    requestRender();
});

init();
