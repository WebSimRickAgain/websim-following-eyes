const eyes = document.querySelectorAll('.eye');
const pupils = document.querySelectorAll('.pupil');
const mouth = document.querySelector('.mouth');
const head = document.querySelector('.head');
const leftEyebrow = document.getElementById('left-eyebrow');
const rightEyebrow = document.getElementById('right-eyebrow');
const cheeks = document.querySelectorAll('.cheek');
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
let neuralNet = null;

// Simple Neural Network for facial control
class FacialControlNN {
    constructor() {
        this.weights = {
            emotion: this.randomWeights(12, 20),
            hidden: this.randomWeights(20, 15),
            output: this.randomWeights(15, 8)
        };
        this.learningRate = 0.01;
        this.emotionHistory = [];
    }

    randomWeights(inputs, outputs) {
        const weights = [];
        for (let i = 0; i < outputs; i++) {
            weights[i] = [];
            for (let j = 0; j < inputs; j++) {
                weights[i][j] = Math.random() * 2 - 1;
            }
        }
        return weights;
    }

    sigmoid(x) {
        return 1 / (1 + Math.exp(-x));
    }

    forward(emotionVector, intensity, timeFeatures) {
        // Combine inputs
        const input = [...emotionVector, intensity, ...timeFeatures];
        
        // First layer
        const hidden1 = this.weights.emotion.map(w => 
            this.sigmoid(w.reduce((sum, weight, i) => sum + weight * input[i], 0))
        );
        
        // Second layer
        const hidden2 = this.weights.hidden.map(w =>
            this.sigmoid(w.reduce((sum, weight, i) => sum + weight * hidden1[i], 0))
        );
        
        // Output layer (8 outputs for facial features)
        const output = this.weights.output.map(w =>
            this.sigmoid(w.reduce((sum, weight, i) => sum + weight * hidden2[i], 0))
        );
        
        return output;
    }

    predict(emotion, intensity) {
        const emotionMap = {
            neutral: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            happy: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            excited: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
            surprised: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
            sad: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
            worried: [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
            confused: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
            curious: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
            thinking: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
            angry: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
            loving: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
            sleepy: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]
        };
        
        const emotionVector = emotionMap[emotion] || emotionMap.neutral;
        const time = Date.now() / 1000;
        const timeFeatures = [
            Math.sin(time / 10),
            Math.cos(time / 10),
            Math.sin(time / 3),
            Math.cos(time / 3)
        ];
        
        return this.forward(emotionVector, intensity, timeFeatures);
    }

    learn(emotion, intensity, feedback) {
        // Simple learning based on feedback
        this.emotionHistory.push({ emotion, intensity, feedback, time: Date.now() });
        if (this.emotionHistory.length > 100) {
            this.emotionHistory.shift();
        }
        
        // Adjust weights slightly based on positive/negative feedback
        const adjustment = feedback > 0 ? this.learningRate : -this.learningRate;
        this.weights.output = this.weights.output.map(row =>
            row.map(w => w + adjustment * (Math.random() - 0.5) * 0.1)
        );
    }
}

const expressions = {
    neutral: { eyelidHeight: -100, mouthShape: 'small', mouthCurve: 0, eyebrowLeft: -5, eyebrowRight: 5, eyebrowY: 0, blush: false },
    happy: { eyelidHeight: -70, mouthShape: 'wide', mouthCurve: 30, eyebrowLeft: -8, eyebrowRight: 8, eyebrowY: 2, blush: false },
    excited: { eyelidHeight: -110, mouthShape: 'wide', mouthCurve: 35, eyebrowLeft: -15, eyebrowRight: 15, eyebrowY: -3, blush: false },
    surprised: { eyelidHeight: -120, mouthShape: 'circle', mouthCurve: 0, eyebrowLeft: -20, eyebrowRight: 20, eyebrowY: -5, blush: false },
    sad: { eyelidHeight: -60, mouthShape: 'small', mouthCurve: -20, eyebrowLeft: 8, eyebrowRight: -8, eyebrowY: 3, blush: false },
    worried: { eyelidHeight: -80, mouthShape: 'small', mouthCurve: -15, eyebrowLeft: 10, eyebrowRight: -10, eyebrowY: 2, blush: false },
    confused: { eyelidHeight: -85, mouthShape: 'small', mouthCurve: 5, eyebrowLeft: -12, eyebrowRight: 3, eyebrowY: 1, blush: false },
    sleepy: { eyelidHeight: -50, mouthShape: 'small', mouthCurve: -10, eyebrowLeft: -3, eyebrowRight: 3, eyebrowY: 5, blush: false },
    curious: { eyelidHeight: -90, mouthShape: 'small', mouthCurve: 5, eyebrowLeft: -10, eyebrowRight: 10, eyebrowY: -2, blush: false },
    thinking: { eyelidHeight: -75, mouthShape: 'small', mouthCurve: 8, eyebrowLeft: -8, eyebrowRight: 2, eyebrowY: 1, blush: false },
    angry: { eyelidHeight: -65, mouthShape: 'small', mouthCurve: -25, eyebrowLeft: 15, eyebrowRight: -15, eyebrowY: -2, blush: false },
    loving: { eyelidHeight: -65, mouthShape: 'wide', mouthCurve: 25, eyebrowLeft: -5, eyebrowRight: 5, eyebrowY: 3, blush: true }
};

function setExpression(expr, duration = 0, nnAdjustments = null) {
    currentExpression = expr;
    let settings = expressions[expr] || expressions.neutral;
    
    // Apply neural network adjustments if provided
    if (nnAdjustments && neuralNet) {
        settings = { ...settings };
        settings.eyelidHeight += (nnAdjustments[0] - 0.5) * 40;
        settings.mouthCurve += (nnAdjustments[1] - 0.5) * 30;
        settings.eyebrowLeft += (nnAdjustments[2] - 0.5) * 20;
        settings.eyebrowRight += (nnAdjustments[3] - 0.5) * 20;
        settings.eyebrowY += (nnAdjustments[4] - 0.5) * 10;
    }
    
    // Update eyelids
    eyes.forEach(eye => {
        const eyelid = eye.querySelector('.eyelid');
        eyelid.style.top = `${settings.eyelidHeight}%`;
    });
    
    // Update eyebrows
    leftEyebrow.style.transform = `rotate(${settings.eyebrowLeft}deg) translateY(${settings.eyebrowY}px)`;
    rightEyebrow.style.transform = `rotate(${settings.eyebrowRight}deg) translateY(${settings.eyebrowY}px)`;
    
    // Update mouth
    mouth.className = 'mouth ' + settings.mouthShape;
    mouth.style.setProperty('--curve', settings.mouthCurve + 'px');
    
    // Update cheeks (blush)
    cheeks.forEach(cheek => {
        if (settings.blush) {
            cheek.classList.add('blush');
        } else {
            cheek.classList.remove('blush');
        }
    });
    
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

function animateHead(animation) {
    head.classList.remove('tilt-left', 'tilt-right', 'nod', 'shake');
    void head.offsetWidth;
    head.classList.add(animation);
    
    setTimeout(() => {
        head.classList.remove(animation);
    }, 600);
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
    
    // Show thinking expression with head tilt
    isThinking = true;
    setExpression('thinking');
    triggerBlink('squint');
    if (Math.random() > 0.5) {
        animateHead('tilt-left');
    } else {
        animateHead('tilt-right');
    }
    
    // Analyze emotion
    const analysis = await analyzeEmotion(message);
    
    isThinking = false;
    
    // Set the emotional state
    currentEmotion = analysis.emotion;
    
    // React with appropriate expression
    const intensity = analysis.intensity / 10;
    
    // Get neural network adjustments
    const nnOutput = neuralNet.predict(analysis.emotion, intensity);
    
    // Determine head animation based on emotion
    let headAnim = null;
    if (['happy', 'excited', 'loving'].includes(analysis.emotion)) {
        headAnim = 'nod';
    } else if (['confused', 'worried'].includes(analysis.emotion)) {
        headAnim = 'shake';
    }
    
    // Surprise reaction first if intensity is high
    if (intensity > 0.7 && analysis.emotion !== 'neutral') {
        setExpression('surprised', 800);
        triggerBlink('normal');
        await new Promise(resolve => setTimeout(resolve, 800));
    }
    
    // Set main emotion with NN adjustments
    setExpression(analysis.emotion, 0, nnOutput);
    
    // Animate head
    if (headAnim) {
        setTimeout(() => animateHead(headAnim), 300);
    }
    
    // Blink based on emotion
    if (['happy', 'excited', 'loving'].includes(analysis.emotion)) {
        triggerBlink('slow');
    } else if (['sad', 'worried'].includes(analysis.emotion)) {
        setTimeout(() => triggerBlink('slow'), 500);
    }
    
    // Learn from interaction (simple positive feedback for engagement)
    neuralNet.learn(analysis.emotion, intensity, 1);
    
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

// Idle micro-expressions with NN variation
function scheduleExpressionChange() {
    const delay = 8000 + Math.random() * 15000;
    setTimeout(() => {
        if (!isThinking && currentEmotion === 'neutral' && Math.random() < 0.25) {
            const exprs = ['curious', 'thinking', 'confused'];
            const expr = exprs[Math.floor(Math.random() * exprs.length)];
            const nnOutput = neuralNet.predict(expr, 0.3);
            setExpression(expr, 1500, nnOutput);
            
            // Random subtle head movements
            if (Math.random() < 0.3) {
                const headAnims = ['tilt-left', 'tilt-right'];
                setTimeout(() => {
                    head.classList.add(headAnims[Math.floor(Math.random() * headAnims.length)]);
                    setTimeout(() => {
                        head.classList.remove('tilt-left', 'tilt-right');
                    }, 1500);
                }, 500);
            }
        }
        scheduleExpressionChange();
    }, delay);
}

// Subtle breathing and organic movement
function organicMovement() {
    if (!isThinking) {
        const time = Date.now() / 1000;
        const breathe = Math.sin(time / 3) * 2;
        const sway = Math.sin(time / 5) * 1;
        
        if (!head.classList.contains('nod') && !head.classList.contains('shake') && 
            !head.classList.contains('tilt-left') && !head.classList.contains('tilt-right')) {
            head.style.transform = `translateY(${breathe}px) translateX(${sway}px)`;
        }
        
        // Subtle eyebrow movements
        if (currentEmotion === 'neutral' && !isThinking) {
            const eyebrowWiggle = Math.sin(time / 4) * 2;
            const leftMatch = leftEyebrow.style.transform.match(/-?\d+/);
            const currentLeft = leftMatch ? parseFloat(leftMatch[0]) : -5;
            const rightMatch = rightEyebrow.style.transform.match(/-?\d+/);
            const currentRight = rightMatch ? parseFloat(rightMatch[0]) : 5;
            
            leftEyebrow.style.transform = `rotate(${currentLeft + eyebrowWiggle}deg) translateY(0px)`;
            rightEyebrow.style.transform = `rotate(${currentRight - eyebrowWiggle}deg) translateY(0px)`;
        }
    }
    requestAnimationFrame(organicMovement);
}

// Initialize neural network
neuralNet = new FacialControlNN();

// Initial state
loadBlinkSound();
scheduleBlink();
scheduleExpressionChange();
organicMovement();
setExpression('neutral');
addMessage("Hi there! I can sense emotions. How are you feeling?", 'face');

// Initial head nod
setTimeout(() => animateHead('nod'), 1000);