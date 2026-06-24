// App State
const state = {
    userName: '',
    currentFlowerIndex: 0,
    isMusicPlaying: false,
    mouse: { x: 0, y: 0, active: false }
};

const flowersList = [
    { name: 'Rose', color: '#ff0a54' }, // Solid colors instead of rgba for crispness
    { name: 'Sunflower', color: '#ffea00' },
    { name: 'Lotus', color: '#ff99c8' },
    { name: 'Lily', color: '#ffffff' }, 
    { name: 'Orchid', color: '#e0aaff' }
];

// DOM Elements
const loading = document.getElementById('loading');
const landing = document.getElementById('landing');
const garden = document.getElementById('garden');
const nameForm = document.getElementById('nameForm');
const nameInput = document.getElementById('nameInput');
const userNameDisplay = document.getElementById('userNameDisplay');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { alpha: false }); 
const musicBtn = document.getElementById('musicBtn');
const flowerBtns = document.querySelectorAll('.flower-btn');

// Initialization
window.addEventListener('load', () => {
    setTimeout(() => {
        loading.classList.add('hidden');
    }, 1000);
});

nameForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    if (name) {
        state.userName = name;
        userNameDisplay.textContent = name;
        landing.classList.remove('active');
        setTimeout(() => {
            garden.classList.add('active');
            resizeCanvas();
            initGarden();
        }, 1500);
    }
});

// --- Audio Control (YouTube IFrame API) ---
let ytPlayer;
function onYouTubeIframeAPIReady() {
    ytPlayer = new YT.Player('player', {
        height: '0',
        width: '0',
        videoId: 'Un7E_aqZCxA', // Dandelions Instrumental
        playerVars: {
            'autoplay': 0,
            'controls': 0,
            'loop': 1,
            'playlist': 'Un7E_aqZCxA'
        }
    });
}

musicBtn.addEventListener('click', () => {
    if (!ytPlayer || !ytPlayer.playVideo) return; // Wait for API to load
    
    if (state.isMusicPlaying) {
        ytPlayer.pauseVideo();
        musicBtn.textContent = '🎵 Play Romantic Music';
    } else {
        ytPlayer.playVideo();
        musicBtn.textContent = '⏸️ Pause Music';
    }
    state.isMusicPlaying = !state.isMusicPlaying;
});

// Flower Selection UI
flowerBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        flowerBtns.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        state.currentFlowerIndex = parseInt(e.target.dataset.flower);
        morphToFlower(state.currentFlowerIndex);
    });
});

// Canvas Setup
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);

// Mouse Interaction
window.addEventListener('mousemove', (e) => {
    state.mouse.x = e.clientX;
    state.mouse.y = e.clientY;
    state.mouse.active = true;
});
window.addEventListener('mouseout', () => { state.mouse.active = false; });

// --- Particle Engine ---
let particles = [];
let fireflies = [];
let hearts = [];

class Particle {
    constructor() {
        this.x = canvas.width / 2;
        this.y = canvas.height + 50;
        this.tx = 0;
        this.ty = 0;
        this.vx = 0;
        this.vy = 0;
        this.friction = 0.85 + Math.random() * 0.05;
        this.ease = 0.03 + Math.random() * 0.03;
        this.active = false;
        this.id = Math.random() * 10000;
        this.time = Math.random() * 100;
        this.color = '#ffffff';
        this.phase = 'idle'; 
        this.burstTimer = 0;
    }

    triggerBurst(tx, ty, color) {
        this.tx = tx;
        this.ty = ty;
        this.color = color;
        this.active = true;
        this.phase = 'burst';
        
        // Start at bottom
        this.x = canvas.width / 2 + (Math.random() - 0.5) * 50;
        this.y = canvas.height + 50;
        
        // Explosive upward force
        let angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
        let speed = Math.random() * 30 + 10;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        
        this.burstTimer = Math.random() * 35 + 20; // frames before combining
    }

    deactivate() {
        this.active = false;
        this.phase = 'idle';
        this.vx = (Math.random() - 0.5) * 8;
        this.vy = (Math.random() - 0.5) * 8 - 4;
    }

    update() {
        if (!this.active) {
            this.x += this.vx;
            this.y += this.vy;
            this.vy += 0.15; // gentle petal fall
            return;
        }

        if (this.phase === 'burst') {
            this.x += this.vx;
            this.y += this.vy;
            this.vy += 0.5; // strong gravity
            this.vx *= 0.98; // air resistance
            this.burstTimer--;
            
            if (this.burstTimer <= 0) {
                this.phase = 'combine';
            }
        } else if (this.phase === 'combine') {
            this.time += 0.015;
            // Elegant drifting effect around target
            let driftX = Math.sin(this.time + this.id) * 3;
            let driftY = Math.cos(this.time * 0.8 + this.id) * 3;

            // Magical mouse interaction (soft repel)
            let dxMouse = state.mouse.x - this.x;
            let dyMouse = state.mouse.y - this.y;
            let distMouse = Math.sqrt(dxMouse * dxMouse + dyMouse * dyMouse);
            
            if (state.mouse.active && distMouse < 150) {
                let force = (150 - distMouse) / 150;
                this.vx -= (dxMouse / distMouse) * force * 3;
                this.vy -= (dyMouse / distMouse) * force * 3;
            }

            let targetX = this.tx + driftX;
            let targetY = this.ty + driftY;
            
            let dx = targetX - this.x;
            let dy = targetY - this.y;
            
            this.vx += dx * this.ease;
            this.vy += dy * this.ease;
            this.vx *= this.friction;
            this.vy *= this.friction;

            this.x += this.vx;
            this.y += this.vy;
        }
    }

    draw() {
        if (!this.active && this.y > canvas.height + 20) return;
        
        ctx.beginPath();
        // Sharp, crisp circles instead of blurry gradients
        ctx.arc(this.x, this.y, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        
        // Add subtle bloom but keep it sharp
        ctx.shadowBlur = 8;
        ctx.shadowColor = this.color;
        
        ctx.fill();
        ctx.shadowBlur = 0; // reset
    }
}

// --- Hearts for Drama ---
class Heart {
    constructor(x, y, isBurst = false) {
        this.x = x || Math.random() * canvas.width;
        this.y = y || canvas.height + 50;
        
        if (isBurst) {
            this.vx = (Math.random() - 0.5) * 15;
            this.vy = -(Math.random() * 15 + 10);
            this.decay = Math.random() * 0.01 + 0.005;
        } else {
            // Ambient floating heart
            this.vx = (Math.random() - 0.5) * 2;
            this.vy = -(Math.random() * 2 + 2);
            this.decay = Math.random() * 0.005 + 0.002;
        }
        
        this.size = Math.random() * 10 + 5;
        this.life = 1;
        this.color = ['#ff0a54', '#ff4d6d', '#ffb3c6'][Math.floor(Math.random() * 3)];
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        // Float upwards naturally
        this.vx += Math.sin(this.life * 20) * 0.05;
        this.life -= this.decay;
    }
    draw() {
        if(this.life <= 0) return;
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.translate(this.x, this.y);
        ctx.scale(this.size, this.size);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-1, -1, -2, 1, 0, 2);
        ctx.bezierCurveTo(2, 1, 1, -1, 0, 0);
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fill();
        ctx.restore();
        ctx.shadowBlur = 0;
    }
}

function createHeartBurst() {
    for(let i=0; i<30; i++) {
        hearts.push(new Heart(canvas.width / 2, canvas.height, true));
    }
}

function spawnAmbientHeart() {
    hearts.push(new Heart(Math.random() * canvas.width, canvas.height + 50, false));
}

// --- Procedural Canvas Outlines for Perfect Flower Shapes ---
function drawPremiumFlowerPath(offCtx, type) {
    const cx = 300, cy = 300;
    offCtx.clearRect(0, 0, 600, 600);
    offCtx.strokeStyle = '#fff';
    offCtx.lineWidth = 1.5; 
    offCtx.lineJoin = 'round';
    offCtx.lineCap = 'round';
    offCtx.beginPath();
    
    if (type === 'Rose') {
        // Side-Profile Rose with stem
        
        // Stem
        offCtx.moveTo(cx, cy + 50);
        offCtx.quadraticCurveTo(cx - 20, cy + 150, cx, cy + 250);
        
        // Leaf 1
        offCtx.moveTo(cx - 10, cy + 120);
        offCtx.quadraticCurveTo(cx - 50, cy + 100, cx - 80, cy + 130);
        offCtx.quadraticCurveTo(cx - 40, cy + 150, cx - 10, cy + 140);
        
        // Leaf 2
        offCtx.moveTo(cx + 8, cy + 170);
        offCtx.quadraticCurveTo(cx + 40, cy + 150, cx + 70, cy + 170);
        offCtx.quadraticCurveTo(cx + 40, cy + 190, cx + 15, cy + 185);
        
        // Bud Base (Receptacle)
        offCtx.moveTo(cx - 30, cy + 30);
        offCtx.quadraticCurveTo(cx, cy + 80, cx + 30, cy + 30);
        
        // Outer Petals
        offCtx.moveTo(cx - 30, cy + 30);
        offCtx.bezierCurveTo(cx - 80, cy - 20, cx - 60, cy - 80, cx, cy - 100);
        offCtx.bezierCurveTo(cx + 60, cy - 80, cx + 80, cy - 20, cx + 30, cy + 30);
        
        // Inner swirl 1
        offCtx.moveTo(cx - 20, cy + 10);
        offCtx.quadraticCurveTo(cx - 40, cy - 40, cx, cy - 80);
        
        // Inner swirl 2
        offCtx.moveTo(cx + 20, cy + 10);
        offCtx.quadraticCurveTo(cx + 30, cy - 40, cx - 10, cy - 60);
        
    } else if (type === 'Sunflower') {
        offCtx.arc(cx, cy, 50, 0, Math.PI*2);
        for(let i=0; i<20; i++) {
            let a = (i/20) * Math.PI * 2;
            offCtx.save(); offCtx.translate(cx, cy); offCtx.rotate(a);
            offCtx.moveTo(0, 50);
            offCtx.quadraticCurveTo(20, 110, 0, 160);
            offCtx.quadraticCurveTo(-20, 110, 0, 50);
            offCtx.restore();
        }
    } else if (type === 'Lotus') {
        // Center
        offCtx.moveTo(cx, cy+60); offCtx.quadraticCurveTo(cx-40, cy-40, cx, cy-120); offCtx.quadraticCurveTo(cx+40, cy-40, cx, cy+60);
        // L1 & R1
        offCtx.moveTo(cx, cy+50); offCtx.quadraticCurveTo(cx-80, cy, cx-100, cy-60); offCtx.quadraticCurveTo(cx-50, cy-20, cx, cy+50);
        offCtx.moveTo(cx, cy+50); offCtx.quadraticCurveTo(cx+80, cy, cx+100, cy-60); offCtx.quadraticCurveTo(cx+50, cy-20, cx, cy+50);
        // L2 & R2
        offCtx.moveTo(cx, cy+40); offCtx.quadraticCurveTo(cx-120, cy+20, cx-140, cy-10); offCtx.quadraticCurveTo(cx-80, cy, cx, cy+40);
        offCtx.moveTo(cx, cy+40); offCtx.quadraticCurveTo(cx+120, cy+20, cx+140, cy-10); offCtx.quadraticCurveTo(cx+80, cy, cx, cy+40);
        // L3 & R3
        offCtx.moveTo(cx, cy+30); offCtx.quadraticCurveTo(cx-140, cy+40, cx-160, cy+20); offCtx.quadraticCurveTo(cx-100, cy+20, cx, cy+30);
        offCtx.moveTo(cx, cy+30); offCtx.quadraticCurveTo(cx+140, cy+40, cx+160, cy+20); offCtx.quadraticCurveTo(cx+100, cy+20, cx, cy+30);
    } else if (type === 'Lily') {
        for(let i=0; i<6; i++) {
            let a = (i/6) * Math.PI * 2;
            offCtx.save(); offCtx.translate(cx, cy); offCtx.rotate(a);
            offCtx.moveTo(0, 0);
            offCtx.quadraticCurveTo(20, -80, 0, -160);
            offCtx.quadraticCurveTo(-20, -80, 0, 0);
            offCtx.moveTo(0,0); offCtx.lineTo(0, -70); offCtx.arc(0, -70, 2, 0, Math.PI*2);
            offCtx.restore();
        }
    } else if (type === 'Orchid') {
        // Stem
        offCtx.moveTo(cx, cy + 20);
        offCtx.quadraticCurveTo(cx + 50, cy + 150, cx - 20, cy + 280);
        
        // Sepals
        for(let i=0; i<3; i++) {
            let a = (i/3) * Math.PI * 2 + Math.PI/2;
            offCtx.save(); offCtx.translate(cx, cy); offCtx.rotate(a);
            offCtx.moveTo(0,0); offCtx.quadraticCurveTo(30, 60, 0, 130); offCtx.quadraticCurveTo(-30, 60, 0, 0);
            offCtx.restore();
        }
        // Petals
        for(let i=0; i<2; i++) {
            let a = (i/2) * Math.PI + Math.PI/2;
            offCtx.save(); offCtx.translate(cx, cy); offCtx.rotate(a);
            offCtx.moveTo(0,0); offCtx.bezierCurveTo(90, -20, 90, -100, 0, -130); offCtx.bezierCurveTo(-90, -100, -90, -20, 0, 0);
            offCtx.restore();
        }
        // Lip
        offCtx.moveTo(cx, cy); offCtx.quadraticCurveTo(cx-50, cy+70, cx, cy+100); offCtx.quadraticCurveTo(cx+50, cy+70, cx, cy);
    }
    offCtx.stroke();
}

function getFlowerPixels(type) {
    const offCanvas = document.createElement('canvas');
    const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });
    offCanvas.width = 600;
    offCanvas.height = 600;
    
    drawPremiumFlowerPath(offCtx, type);
    
    const imgData = offCtx.getImageData(0, 0, 600, 600).data;
    const targets = [];
    
    // Sample pixels with a precise step
    for (let y = 0; y < 600; y += 4) {
        for (let x = 0; x < 600; x += 4) {
            const idx = (y * 600 + x) * 4;
            if (imgData[idx + 3] > 50) { 
                targets.push({
                    x: x - 300, 
                    y: y - 300
                });
            }
        }
    }
    return targets.sort(() => Math.random() - 0.5);
}

function morphToFlower(index) {
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const flower = flowersList[index];
    
    const targets = getFlowerPixels(flower.name);
    
    // Scale outline to perfectly fit screen
    const scale = Math.min(canvas.width, canvas.height) / 500;
    
    while (particles.length < targets.length) {
        particles.push(new Particle());
    }
    
    for(let i=0; i<particles.length; i++) {
        if (i < targets.length) {
            let tx = cx + targets[i].x * scale;
            let ty = cy + targets[i].y * scale;
            // Shift flowers with stems slightly up
            if (flower.name === 'Rose' || flower.name === 'Orchid') ty -= 50; 
            
            particles[i].triggerBurst(tx, ty, flower.color);
        } else {
            if (particles[i].active) {
                particles[i].deactivate();
            }
        }
    }
    
    // Add dramatic heart fountain on change
    createHeartBurst();
}

// --- Animation Loop ---
function initGarden() {
    particles = [];
    hearts = [];
    morphToFlower(state.currentFlowerIndex);
    animate();
}

function animate() {
    // Elegant dark fade
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(5, 5, 5, 0.4)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Magical ambient hearts
    if (Math.random() < 0.03) {
        spawnAmbientHeart();
    }
    
    ctx.globalCompositeOperation = 'source-over'; // Changed from lighter for crisp dots
    
    particles.forEach(p => { p.update(); p.draw(); });
    
    for(let i = hearts.length - 1; i >= 0; i--) {
        hearts[i].update();
        hearts[i].draw();
        if(hearts[i].life <= 0) hearts.splice(i, 1);
    }
    
    requestAnimationFrame(animate);
}
