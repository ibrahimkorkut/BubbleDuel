// ------------- Audio Setup -------------
// We use the Web Audio API to create simple synthesized sound effects without external files.
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playPopSound() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    // Sliding frequency for a "pop" sound
    osc.frequency.setValueAtTime(600, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.1);

    // Quick fade out
    gain.gain.setValueAtTime(1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
}

function playWrongSound() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';

    // Lower frequency, longer slide
    osc.frequency.setValueAtTime(300, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.2);

    gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.2);
}

// ------------- Game State -------------
const MAX_ROUNDS = 10;
let currentRound = 1;
let isFinalRound = false;

// Player Data
const p1 = { name: "Player 1", avatar: "🐶", score: 0, combo: 0, answered: false };
const p2 = { name: "Player 2", avatar: "🐱", score: 0, combo: 0, answered: false };

// Round Data
let questionAnswer = 0;
let firstPopAwarded = false; // Tracks if speed bonus is given

// ------------- DOM Elements -------------
// Screens
const screenNames = document.getElementById('screen-name-input');
const screenAvatars = document.getElementById('screen-avatar-selection');
const screenGame = document.getElementById('screen-game');
const screenGameOver = document.getElementById('screen-game-over');

// Inputs and Buttons
const p1NameInput = document.getElementById('p1-name');
const p2NameInput = document.getElementById('p2-name');
const btnNextAvatars = document.getElementById('btn-next-avatars');
const p1Avatars = document.querySelectorAll('#p1-avatars .avatar-btn');
const p2Avatars = document.querySelectorAll('#p2-avatars .avatar-btn');
const btnStartGame = document.getElementById('btn-start-game');
const btnRestart = document.getElementById('btn-restart');

// Game UI Elements
const mathQuestionEl = document.getElementById('math-question');
const roundIndicatorEl = document.getElementById('round-indicator');
const roundBanner = document.getElementById('round-banner');
const p1Zone = document.getElementById('p1-zone');
const p2Zone = document.getElementById('p2-zone');

const p1DisplayScore = document.getElementById('p1-score');
const p2DisplayScore = document.getElementById('p2-score');
const p1DisplayCombo = document.getElementById('p1-combo');
const p2DisplayCombo = document.getElementById('p2-combo');

// ------------- Navigation & Initialization -------------
function switchScreen(hideScreen, showScreen) {
    hideScreen.classList.add('hidden');
    setTimeout(() => {
        showScreen.classList.remove('hidden');
    }, 500); // Wait for transition
}

// 1. First Screen -> Next button
btnNextAvatars.addEventListener('click', () => {
    // Collect names, default to 'Player 1' / 'Player 2' if empty
    p1.name = p1NameInput.value.trim() || 'Player 1';
    p2.name = p2NameInput.value.trim() || 'Player 2';

    document.getElementById('p1-avatar-name').textContent = p1.name;
    document.getElementById('p2-avatar-name').textContent = p2.name;

    switchScreen(screenNames, screenAvatars);
});

// 2. Avatar Selection logic
let p1AvatarSelected = false;
let p2AvatarSelected = false;

p1Avatars.forEach(btn => {
    btn.addEventListener('click', () => {
        p1Avatars.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        p1.avatar = btn.dataset.avatar;
        p1AvatarSelected = true;
        checkStartReady();
    });
});

p2Avatars.forEach(btn => {
    btn.addEventListener('click', () => {
        p2Avatars.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        p2.avatar = btn.dataset.avatar;
        p2AvatarSelected = true;
        checkStartReady();
    });
});

function checkStartReady() {
    if (p1AvatarSelected && p2AvatarSelected) {
        btnStartGame.disabled = false;
    }
}

// 3. Start Game Button
btnStartGame.addEventListener('click', () => {
    switchScreen(screenAvatars, screenGame);
    initGame();
});

// ------------- Main Game Logic -------------
function initGame() {
    // Reset Data
    currentRound = 1;
    isFinalRound = false;

    p1.score = 0; p1.combo = 0;
    p2.score = 0; p2.combo = 0;

    // Update Header
    document.getElementById('p1-display-name').textContent = p1.name;
    document.getElementById('p2-display-name').textContent = p2.name;
    document.getElementById('p1-display-avatar').textContent = p1.avatar;
    document.getElementById('p2-display-avatar').textContent = p2.avatar;

    updateHUD();
    generateRound();
}

function updateHUD() {
    p1DisplayScore.textContent = p1.score;
    p2DisplayScore.textContent = p2.score;
    p1DisplayCombo.textContent = p1.combo >= 2 ? `🔥 Combo x${p1.combo}` : '';
    p2DisplayCombo.textContent = p2.combo >= 2 ? `🔥 Combo x${p2.combo}` : '';
    roundIndicatorEl.textContent = `Round ${currentRound} / ${MAX_ROUNDS}`;
}

// Generates an age-appropriate math question
function generateQuestion() {
    const types = ['+', 'x', '-']; // Operators
    const ops = types[Math.floor(Math.random() * types.length)];
    let n1, n2, ans, text;

    if (ops === '+') {
        n1 = Math.floor(Math.random() * 20) + 1; // 1 ~ 20
        n2 = Math.floor(Math.random() * 20) + 1; // 1 ~ 20
        ans = n1 + n2;
        text = `${n1} + ${n2} = ?`;
    } else if (ops === 'x') {
        n1 = Math.floor(Math.random() * 10) + 1; // 1 ~ 10
        n2 = Math.floor(Math.random() * 10) + 1; // 1 ~ 10
        ans = n1 * n2;
        text = `${n1} × ${n2} = ?`;
    } else {
        // Subtraction: Ensure no negative answers
        n1 = Math.floor(Math.random() * 20) + 5;
        n2 = Math.floor(Math.random() * n1) + 1;
        ans = n1 - n2;
        text = `${n1} − ${n2} = ?`;
    }

    return { text, answer: ans };
}

// Prepares the bubbles for the current round
function generateRound() {
    // Clean zones
    p1Zone.innerHTML = '';
    p2Zone.innerHTML = '';

    p1.answered = false;
    p2.answered = false;
    firstPopAwarded = false;

    // Check Final Round
    if (currentRound === MAX_ROUNDS) {
        isFinalRound = true;
        showBanner("FINAL ROUND!\nDouble Points!");
        mathQuestionEl.style.background = "linear-gradient(#FF0000, #8B0000)";
        mathQuestionEl.style.color = "#FFF";
    } else {
        mathQuestionEl.style.background = "linear-gradient(#FFD700, #FFA500)";
        mathQuestionEl.style.color = "#8B0000";
    }

    // Generate Math Details
    const qData = generateQuestion();
    mathQuestionEl.textContent = qData.text;
    questionAnswer = qData.answer;

    // We will spawn 3 bubbles per player
    // One is correct, two are random fake answers
    let options = [questionAnswer];
    while (options.length < 3) {
        // Generate a convincing fake answer (within +/- 5 of the real answer)
        let fake = questionAnswer + (Math.floor(Math.random() * 11) - 5);
        if (fake !== questionAnswer && fake >= 0 && !options.includes(fake)) {
            options.push(fake);
        }
    }

    // Shuffle options for both players so they appear randomly
    options.sort(() => Math.random() - 0.5);
    const p1Options = [...options].sort(() => Math.random() - 0.5);
    const p2Options = [...options].sort(() => Math.random() - 0.5);

    // Spawn bubbles
    p1Options.forEach((opt, idx) => spawnBubble(opt, p1Zone, 1, idx));
    p2Options.forEach((opt, idx) => spawnBubble(opt, p2Zone, 2, idx));
}

// Creates a single bubble element dynamically
function spawnBubble(value, zone, playerNum, index) {
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.textContent = value;

    // Spread the bubbles horizontally so they don't overlap easily (0 to 60%)
    const leftPos = 5 + (index * 25) + (Math.random() * 10 - 5);
    bubble.style.left = leftPos + '%';

    // Set a falling speed based on current round
    let minSpeed = 4;
    let maxRandomAdd = 2; // e.g. 4 to 6 seconds

    if (currentRound >= 7) {
        minSpeed = 2;
        maxRandomAdd = 1; // 2 to 3 seconds
    } else if (currentRound >= 4) {
        minSpeed = 3;
        maxRandomAdd = 1.5; // 3 to 4.5 seconds
    }

    const duration = minSpeed + Math.random() * maxRandomAdd;
    bubble.style.animationDuration = duration + 's';

    // Interaction Events
    bubble.addEventListener('mousedown', (e) => handleBubblePop(value, bubble, playerNum, e.clientX, e.clientY));
    bubble.addEventListener('touchstart', (e) => {
        // Prevent generic click after touch
        e.preventDefault();
        const touch = e.touches[0];
        handleBubblePop(value, bubble, playerNum, touch.clientX, touch.clientY);
    }, { passive: false });

    // Check if missed
    bubble.addEventListener('animationend', () => {
        if (!bubble.classList.contains('popped')) {
            bubble.style.display = 'none'; // disappear
            if (playerNum === 1 && !p1.answered) handleMiss(p1);
            if (playerNum === 2 && !p2.answered) handleMiss(p2);
        }
    });

    zone.appendChild(bubble);
}

// Processing popping logic
function handleBubblePop(value, bubbleElement, playerNum, clientX, clientY) {
    const player = playerNum === 1 ? p1 : p2;

    // Block clicks if player already answered
    if (player.answered) return;

    player.answered = true;
    const isCorrect = (value === questionAnswer);

    // Disable remaining bubbles visually for this player
    const zone = playerNum === 1 ? p1Zone : p2Zone;
    zone.querySelectorAll('.bubble:not(.popped)').forEach(b => {
        if (b !== bubbleElement) b.style.opacity = '0.3';
    });

    let earnedPoints = 0;
    let pointText = "";

    if (isCorrect) {
        playPopSound();
        bubbleElement.classList.add('popped');

        // Base points
        earnedPoints = 10;

        // Speed points
        if (!firstPopAwarded) {
            firstPopAwarded = true;
            earnedPoints += 5;
            pointText += "Speed +5\n";
        }

        // Combo points
        player.combo++;
        if (player.combo >= 3) {
            earnedPoints += 20;
            pointText += "Combo +20\n";
            player.combo = 0; // Reset combo after claiming bonus
        }

        // Final round points
        if (isFinalRound) {
            earnedPoints *= 2;
        }

        player.score += earnedPoints;
        pointText = `+${earnedPoints}\n` + pointText;

        showFloatingText(clientX, clientY, pointText, false);

    } else {
        // Wrong answer
        playWrongSound();
        bubbleElement.classList.add('popped');
        bubbleElement.style.background = "radial-gradient(circle, #FFB6C1, #DC143C)"; // Turn red

        player.combo = 0; // Break combo
        pointText = "Wrong! 0\n";
        showFloatingText(clientX, clientY, pointText, true);
    }

    updateHUD();
    checkRoundEnd();
}

function handleMiss(player) {
    player.answered = true;
    player.combo = 0; // Break combo due to timeout
    updateHUD();
    checkRoundEnd();
}

function checkRoundEnd() {
    if (p1.answered && p2.answered) {
        setTimeout(() => {
            currentRound++;
            if (currentRound > MAX_ROUNDS) {
                endGame();
            } else {
                generateRound();
            }
        }, 1500); // 1.5 seconds wait time between rounds
    }
}

// Visual Effects Functions
function showFloatingText(x, y, text, isWrong) {
    const el = document.createElement('div');
    el.className = 'floating-points';
    if (isWrong) el.classList.add('wrong');
    // Format text with line breaks
    el.innerHTML = text.replace(/\n/g, '<br>');
    el.style.left = x + 'px';
    el.style.top = y + 'px';

    document.body.appendChild(el);

    // Clean up DOM after animation
    setTimeout(() => {
        el.remove();
    }, 1500);
}

function showBanner(text) {
    roundBanner.innerHTML = text.replace('\n', '<br>');
    roundBanner.classList.remove('hidden');

    // Reset animation state
    roundBanner.classList.remove('banner-anim');
    void roundBanner.offsetWidth; // trigger reflow
    roundBanner.classList.add('banner-anim');
}

// ------------- Game Over -------------
function endGame() {
    // Determine Winner
    let winner = null;
    if (p1.score > p2.score) winner = p1;
    else if (p2.score > p1.score) winner = p2;
    // else Draw

    if (winner) {
        document.getElementById('winner-name').textContent = winner.name;
        document.getElementById('winner-avatar').textContent = winner.avatar;
    } else {
        document.getElementById('winner-name').textContent = "It's a Tie!";
        document.getElementById('winner-avatar').textContent = "🤝";
    }

    document.getElementById('p1-final-name').textContent = p1.name;
    document.getElementById('p1-final-score').textContent = p1.score;
    document.getElementById('p2-final-name').textContent = p2.name;
    document.getElementById('p2-final-score').textContent = p2.score;

    switchScreen(screenGame, screenGameOver);
}

btnRestart.addEventListener('click', () => {
    switchScreen(screenGameOver, screenAvatars);
});
