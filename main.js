const eyes = document.querySelectorAll('.eye');
const pupils = document.querySelectorAll('.pupil');
const mouth = document.querySelector('.mouth');
const head = document.querySelector('.head');
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

let blinkBuffer = null;
let currentExpression = 'neutral';
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;

const expressions = {
    neutral: { eyelidHeight: 0, mouthShape: 'small', mouthCurve: 0 },
    happy: { eyelidHeight: 30, mouthShape: 'wide', mouthCurve: 30 },
    surprised: { eyelidHeight: -20, mouthShape: 'circle', mouthCurve: 0 },
    sleepy: { eyelidHeight: 50, mouthShape: 'small', mouthCurve: -10 },
    curious: { eyelidHeight: 10, mouthShape: 'small', mouthCurve: 5 }
};

function setExpression(expr) {
    currentExpression = expr;
    const settings = expressions[expr];
    
    // Update eyelids
    eyes.forEach(eye => {
        const eyelid = eye.querySelector('.eyelid');
        eyelid.style.transform = `translateY(${settings.eyelidHeight}%)`;
    });
    
    // Update mouth
    mouth.className = 'mouth ' + settings.mouthShape;
    mouth.style.setProperty('--curve', settings.mouthCurve + 'px');
}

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
    mouseX = x;
    mouseY = y;
    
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
        const maxDist = (rect.width / 2) - (pupil.offsetWidth / 2) - 5;
        const moveDist = Math.min(dist / 5, maxDist);
        
        const moveX = Math.cos(angle) * moveDist;
        const moveY = Math.sin(angle) * moveDist;
        
        pupil.style.transform = `translate(${moveX}px, ${moveY}px)`;
    });
    
    // React to mouse position
    const headRect = head.getBoundingClientRect();
    const headCenterX = headRect.left + headRect.width / 2;
    const headCenterY = headRect.top + headRect.height / 2;
    
    const distFromCenter = Math.sqrt(
        Math.pow(x - headCenterX, 2) + Math.pow(y - headCenterY, 2)
    );
    
    // Change expression based on proximity
    if (distFromCenter < 150) {
        if (currentExpression !== 'surprised') {
            setExpression('surprised');
        }
    } else if (y < headCenterY - 100) {
        if (currentExpression !== 'curious') {
            setExpression('curious');
        }
    } else if (currentExpression === 'surprised' || currentExpression === 'curious') {
        setExpression('neutral');
    }
}

function triggerBlink(type = 'normal') {
    eyes.forEach(eye => {
        eye.classList.remove('blinking', 'slow-blink', 'squint');
        void eye.offsetWidth;
        eye.classList.add(type === 'slow' ? 'slow-blink' : type === 'squint' ? 'squint' : 'blinking');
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

window.addEventListener('click', (e) => {
    const expressions = ['happy', 'surprised', 'sleepy', 'curious'];
    const randomExpr = expressions[Math.floor(Math.random() * expressions.length)];
    setExpression(randomExpr);
    triggerBlink();
    
    setTimeout(() => setExpression('neutral'), 1500);
});

// Automatic random blinking with variety
function scheduleBlink() {
    const delay = 2000 + Math.random() * 5000;
    setTimeout(() => {
        const rand = Math.random();
        if (rand < 0.7) {
            triggerBlink('normal');
        } else if (rand < 0.9) {
            triggerBlink('slow');
        } else {
            triggerBlink('squint');
        }
        scheduleBlink();
    }, delay);
}

// Idle expression changes
function scheduleExpressionChange() {
    const delay = 5000 + Math.random() * 10000;
    setTimeout(() => {
        if (Math.random() < 0.3) {
            const exprs = ['sleepy', 'curious', 'happy'];
            const expr = exprs[Math.floor(Math.random() * exprs.length)];
            setExpression(expr);
            setTimeout(() => setExpression('neutral'), 2000);
        }
        scheduleExpressionChange();
    }, delay);
}

// Initial state
loadBlinkSound();
scheduleBlink();
scheduleExpressionChange();
setExpression('neutral');