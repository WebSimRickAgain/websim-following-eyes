const eyes = document.querySelectorAll('.eye');
const pupils = document.querySelectorAll('.pupil');
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

let blinkBuffer = null;

// Tears particle system
const canvas = document.getElementById('tears-canvas');
const ctx = canvas.getContext('2d');
const tears = [];

class Tear {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 0.2; // Less horizontal movement
        this.vy = 0;
        this.size = 2 + Math.random() * 3;
        this.opacity = 0.6 + Math.random() * 0.4;
        this.gravity = 0.3 + Math.random() * 0.2;
        this.life = 1;
        this.decay = 0.0005 + Math.random() * 0.001; // Slower decay for longer trails
    }
    
    update() {
        this.vy += this.gravity;
        this.vy *= 0.99; // air resistance
        this.x += this.vx;
        this.y += this.vy;
        this.life -= this.decay;
        
        // Slight horizontal oscillation
        this.vx += (Math.random() - 0.5) * 0.1;
        this.vx *= 0.95;
    }
    
    draw() {
        ctx.save();
        
        // Main droplet
        const gradient = ctx.createRadialGradient(
            this.x, this.y, 0,
            this.x, this.y, this.size
        );
        gradient.addColorStop(0, `rgba(180, 200, 230, ${this.opacity * this.life * 0.8})`);
        gradient.addColorStop(0.5, `rgba(140, 170, 210, ${this.opacity * this.life * 0.5})`);
        gradient.addColorStop(1, `rgba(100, 140, 190, ${this.opacity * this.life * 0.2})`);
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        
        // Highlight
        ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity * this.life * 0.6})`;
        ctx.beginPath();
        ctx.arc(this.x - this.size * 0.3, this.y - this.size * 0.3, this.size * 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        // Wall drip trail - vertical streak
        ctx.strokeStyle = `rgba(150, 180, 220, ${this.opacity * this.life * 0.15})`;
        ctx.lineWidth = this.size * 0.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - this.size);
        ctx.lineTo(this.x, this.y + this.size * 3);
        ctx.stroke();
        
        ctx.restore();
    }
}

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

function getTearDuctPositions() {
    const leftEye = document.getElementById('left-eye');
    const rightEye = document.getElementById('right-eye');
    
    const leftRect = leftEye.getBoundingClientRect();
    const rightRect = rightEye.getBoundingClientRect();
    
    // Tears spawn from outer edges
    return [
        { x: leftRect.left + leftRect.width * 0.1, y: leftRect.top + leftRect.height * 0.5 },
        { x: rightRect.right - rightRect.width * 0.1, y: rightRect.top + rightRect.height * 0.5 }
    ];
}

function updateEyeOpacity() {
    const maxTears = 200;
    const opacity = Math.max(0.3, 1 - (tears.length / maxTears));
    eyes.forEach(eye => {
        eye.style.opacity = opacity;
    });
}

function spawnTears() {
    const positions = getTearDuctPositions();
    
    // Spawn tears from each eye
    positions.forEach(pos => {
        if (Math.random() < 0.3) { // 30% chance per frame
            tears.push(new Tear(
                pos.x + (Math.random() - 0.5) * 5,
                pos.y + (Math.random() - 0.5) * 5
            ));
        }
    });
    
    updateEyeOpacity();
}

function animateTears() {
    // Fade effect instead of clearing - creates drip trails
    ctx.fillStyle = 'rgba(240, 240, 240, 0.02)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Spawn new tears
    spawnTears();
    
    // Update and draw tears
    for (let i = tears.length - 1; i >= 0; i--) {
        const tear = tears[i];
        tear.update();
        tear.draw();
        
        // Remove dead tears or those that fell off screen
        if (tear.life <= 0 || tear.y > canvas.height) {
            tears.splice(i, 1);
        }
    }
    
    requestAnimationFrame(animateTears);
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);
animateTears();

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