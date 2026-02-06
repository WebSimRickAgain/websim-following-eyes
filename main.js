const eyes = document.querySelectorAll('.eye');
const pupils = document.querySelectorAll('.pupil');
const mouth = document.querySelector('.mouth');
const head = document.querySelector('.head');
const audioContext = new (window.AudioContext || window.webkitAudioContext)();
const messagesDiv = document.getElementById('messages');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');

let blinkBuffer = null;
let currentExpression = 'neutral';
let currentEmotion = 'neutral';
let mouseX = window.innerWidth / 2;
let mouseY = window.innerHeight / 2;
let conversationHistory = [];
let isThinking = false;

const expressions = {
    neutral: { eyelidHeight: -100, mouthShape: 'small', mouthCurve: 0 },
    happy: { eyelidHeight: -70, mouthShape: 'wide', mouthCurve: 30 },
    excited: { eyelidHeight: -110, mouthShape: 'wide', mouthCurve: 35 },
    surprised: { eyelidHeight: -120, mouthShape: 'circle', mouthCurve: 0 },
    sad: { eyelidHeight: -60, mouthShape: 'small', mouthCurve: -20 },
    worried: { eyelidHeight: -80, mouthShape: 'small', mouthCurve: -15 },
    confused: { eyelidHeight: -85, mouthShape: 'small', mouthCurve: 5 },
    sleepy: { eyelidHeight: -50, mouthShape: 'small', mouthCurve: -10 },
    curious: { eyelidHeight: -90, mouthShape: 'small', mouthCurve: 5 },
    thinking: { eyelidHeight: -75, mouthShape: 'small', mouthCurve: 8 },
    angry: { eyelidHeight: -65, mouthShape: 'small', mouthCurve: -25 },
    loving: { eyelidHeight: -65, mouthShape: 'wide', mouthCurve: 25 }
};

function setExpression(expr, duration = 0) {
    currentExpression = expr;
    const settings = expressions[expr] || expressions.neutral;
    
    // Update eyelids
    eyes.forEach(eye => {
        const eyelid = eye.querySelector('.eyelid');
        eyelid.style.top = `${settings.eyelidHeight}%`;
    });
    
    // Update mouth
    mouth.className = 'mouth ' + settings.mouthShape;
    mouth.style.setProperty('--curve', settings.mouthCurve + 'px');
    
    // If duration is set, return to neutral after
    if (duration > 0) {
        setTimeout(() => {
            if (currentEmotion === 'neutral') {
                setExpression('neutral');
            } else {
                setExpression(currentEmotion);
            }
        }, duration);
    }
}

function addMessage(text, sender) {
    const msg = document.createElement('div');
    msg.className = `message ${sender}`;
    msg.textContent = text;
    messagesDiv.appendChild(msg);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

async function analyzeEmotion(userMessage) {
    try {
        const completion = await websim.chat.completions.create({
            messages: [
                {
                    role: "system",
                    content: `You are an emotional intelligence system analyzing text to determine the emotional context and intent.
Analyze the user's message and respond with JSON following this schema:
{
  emotion: string (one of: neutral, happy, excited, surprised, sad, worried, confused, curious, angry, loving),
  intensity: number (0-10),
  response: string (a brief, empathetic response to the user)
}
Be sensitive to emotional nuance. Match the energy and tone of the user.`
                },
                {
                    role: "user",
                    content: userMessage
                }
            ],
            json: true
        });

        return JSON.parse(completion.content);
    } catch (e) {
        console.error("Error analyzing emotion:", e);
        return { emotion: 'neutral', intensity: 5, response: "I'm here with you." };
    }
}

async function handleUserMessage() {
    const message = userInput.value.trim();
    if (!message) return;
    
    // Add user message
    addMessage(message, 'user');
    userInput.value = '';
    
    // Show thinking expression
    isThinking = true;
    setExpression('thinking');
    triggerBlink('squint');
    
    // Analyze emotion
    const analysis = await analyzeEmotion(message);
    
    isThinking = false;
    
    // Set the emotional state
    currentEmotion = analysis.emotion;
    
    // React with appropriate expression
    const intensity = analysis.intensity / 10;
    
    // Surprise reaction first if intensity is high
    if (intensity > 0.7 && analysis.emotion !== 'neutral') {
        setExpression('surprised', 800);
        triggerBlink('normal');
        await new Promise(resolve => setTimeout(resolve, 800));
    }
    
    // Set main emotion
    setExpression(analysis.emotion);
    
    // Blink based on emotion
    if (['happy', 'excited', 'loving'].includes(analysis.emotion)) {
        triggerBlink('slow');
    } else if (['sad', 'worried'].includes(analysis.emotion)) {
        setTimeout(() => triggerBlink('slow'), 500);
    }
    
    // Add response
    setTimeout(() => {
        addMessage(analysis.response, 'face');
    }, 600);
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
    
    // Subtle pupil tracking only
    eyes.forEach((eye, index) => {
        const pupil = pupils[index];
        const rect = eye.getBoundingClientRect();
        
        const eyeX = rect.left + rect.width / 2;
        const eyeY = rect.top + rect.height / 2;
        
        const angle = Math.atan2(y - eyeY, x - eyeX);
        
        const dx = x - eyeX;
        const dy = y - eyeY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // Very subtle movement
        const maxDist = (rect.width / 2) - (pupil.offsetWidth / 2) - 5;
        const moveDist = Math.min(dist / 15, maxDist * 0.3);
        
        const moveX = Math.cos(angle) * moveDist;
        const moveY = Math.sin(angle) * moveDist;
        
        pupil.style.transform = `translate(${moveX}px, ${moveY}px)`;
    });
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

window.addEventListener('touchmove', (e) => {
    if (e.touches.length > 0) {
        updateEyes(e.touches[0].clientX, e.touches[0].clientY);
    }
}, { passive: true });

sendBtn.addEventListener('click', handleUserMessage);

userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleUserMessage();
    }
});

// Autonomous breathing-like idle animation
function autonomousMovement() {
    if (!isThinking && currentEmotion === 'neutral') {
        const time = Date.now() / 3000;
        const breathe = Math.sin(time) * 2;
        head.style.transform = `translateY(${breathe}px)`;
    }
    requestAnimationFrame(autonomousMovement);
}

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

// Idle micro-expressions
function scheduleExpressionChange() {
    const delay = 8000 + Math.random() * 15000;
    setTimeout(() => {
        if (!isThinking && currentEmotion === 'neutral' && Math.random() < 0.2) {
            const exprs = ['curious', 'thinking'];
            const expr = exprs[Math.floor(Math.random() * exprs.length)];
            setExpression(expr, 1500);
        }
        scheduleExpressionChange();
    }, delay);
}

// Initial state
loadBlinkSound();
scheduleBlink();
scheduleExpressionChange();
autonomousMovement();
setExpression('neutral');
addMessage("Hi there! I can sense emotions. How are you feeling?", 'face');