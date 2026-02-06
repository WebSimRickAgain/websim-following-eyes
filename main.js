const eyes = document.querySelectorAll('.eye');
const pupils = document.querySelectorAll('.pupil');
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

let blinkBuffer = null;

// Load blink sound
async function loadBlinkSound() {
    try {
        const response = await fetch('blink.mp3');
        const arrayBuffer = await response.arrayBuffer();
        blinkBuffer = await audioContext.decodeAudioData(arrayBuffer);
    } catch (e) {
        console.error("Failed to load sound", e);
    }
}

function playBlinkSound() {
    if (!blinkBuffer) return;
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
    const source = audioContext.createBufferSource();
    source.buffer = blinkBuffer;
    source.connect(audioContext.destination);
    source.start(0);
}

function updateEyes(x, y) {
    eyes.forEach((eye, index) => {
        const pupil = pupils[index];
        const rect = eye.getBoundingClientRect();
        
        // Center of the eye
        const eyeX = rect.left + rect.width / 2;
        const eyeY = rect.top + rect.height / 2;
        
        // Angle from eye center to cursor
        const angle = Math.atan2(y - eyeY, x - eyeX);
        
        // Distance calculation
        const dx = x - eyeX;
        const dy = y - eyeY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // Limit pupil movement to stay inside eyeball
        // Max distance is (eye radius - pupil radius)
        const maxDist = (rect.width / 2) - (pupil.offsetWidth / 2) - 5;
        const moveDist = Math.min(dist / 5, maxDist); // sensitivity divisor
        
        const moveX = Math.cos(angle) * moveDist;
        const moveY = Math.sin(angle) * moveDist;
        
        pupil.style.transform = `translate(${moveX}px, ${moveY}px)`;
    });
}

function triggerBlink() {
    eyes.forEach(eye => {
        eye.classList.remove('blinking');
        void eye.offsetWidth; // trigger reflow
        eye.classList.add('blinking');
    });
    playBlinkSound();
}

// Event Listeners
window.addEventListener('mousemove', (e) => {
    updateEyes(e.clientX, e.clientY);
});

window.addEventListener('touchstart', (e) => {
    if (e.touches.length > 0) {
        updateEyes(e.touches[0].clientX, e.touches[0].clientY);
    }
    // Mobile users often tap to blink
    triggerBlink();
});

window.addEventListener('touchmove', (e) => {
    if (e.touches.length > 0) {
        updateEyes(e.touches[0].clientX, e.touches[0].clientY);
    }
    e.preventDefault();
}, { passive: false });

window.addEventListener('click', () => {
    triggerBlink();
});

// Automatic random blinking
function scheduleBlink() {
    const delay = 2000 + Math.random() * 5000;
    setTimeout(() => {
        triggerBlink();
        scheduleBlink();
    }, delay);
}

// Initial state
loadBlinkSound();
scheduleBlink();

// Handle resizing
window.addEventListener('resize', () => {
    // Reset positions if needed
});