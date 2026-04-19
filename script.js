const tunnelSystem = document.getElementById('tunnel-system');
const segmentsContainer = document.getElementById('tunnel-segments');
const framesContainer = document.getElementById('frames-container');
const scrollProxy = document.getElementById('scroll-proxy');
const intro = document.getElementById('intro');
const depthCounter = document.getElementById('depth-counter');
const frameCounter = document.getElementById('frame-counter');
const frameTotal = document.getElementById('frame-total');
const soundToggle = document.getElementById('sound-toggle');

const FRAME_SPACING = 2350;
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

function frameTemplate(entry) {
    return `
        <article class="frame-card frame-card--image">
            <div class="media">
                <img class="image ${entry.toneClass}" src="${entry.image}" alt="${entry.title}" loading="lazy" decoding="async">
                <span class="chip chip-${entry.tagClass}">${entry.tag}</span>
            </div>
            <div class="meta">
                <div class="meta-head">
                    <h2 class="meta-title">${entry.title}</h2>
                    <span class="meta-code">${entry.code}</span>
                </div>
                <p class="meta-sub">${entry.subtitle}</p>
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
        const offsetX = side * (140 + (index % 4) * 50);
        const offsetY = Math.sin(index * 0.9) * 105 + Math.cos(index * 0.57) * 36;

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
        <div class="finale">
            <p class="finale-kicker">Transmission Complete</p>
            <h2 class="finale-title">THE CATALYST</h2>
            <p class="finale-note">All frames captured inside the tunnel</p>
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
    state.maxDepth = Math.abs(finalZ) + 1700;
    frameTotal.textContent = String(entries.length).padStart(2, '0');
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
        segment.style.opacity = `${0.1 + (1 - i / count) * 0.1}`;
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
        const opacityValue = (0.18 + focus * 0.82).toFixed(3);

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

    const introOpacity = Math.max(0, 1 - ratio * 2.1);
    intro.style.opacity = introOpacity.toFixed(3);
    intro.style.transform = `translate(-50%, ${(-ratio * 36).toFixed(2)}px)`;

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

function init() {
    buildFrames();
    positionFrames();
    initTunnelSegments();
    setScrollProxyHeight();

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
