const emojis = ['🍎','🍌','🍇','🍒','🍍','🥝','🍑','🍉','🍓','🍊','🥭','🍈','🍐','🍏','🍋','🥥','🍅','🌽','🥕','🥒'];

let players = [];
let scores = [];
let current = 0;
let flipped = [];
let matched = [];
let cards = [];
let timer;
let time = 0;
let gridSize = { easy: 8, medium: 16, hard: 24 };

// Audio context for sound effects
let audioContext;

function initAudio() {
  try {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }
  } catch (e) {
    console.warn('Web Audio API not supported:', e);
  }
}

function playSound(frequency, duration, type = 'sine') {
  if (!audioContext) return;
  try {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = type;
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
  } catch (e) {
    console.warn('Error playing sound:', e);
  }
}

function playFlipSound() {
  playSound(800, 0.1, 'square');
}

function playMatchSound() {
  playSound(600, 0.2);
  setTimeout(() => playSound(800, 0.2), 100);
}

function playMismatchSound() {
  playSound(200, 0.3, 'sawtooth');
}

function playWinSound() {
  const notes = [523, 659, 784, 1047]; // C, E, G, C
  notes.forEach((freq, i) => {
    setTimeout(() => playSound(freq, 0.3), i * 150);
  });
}

const grid = document.getElementById('grid');
const turn = document.getElementById('turn');
const timerEl = document.getElementById('timer');
const scoresDiv = document.getElementById('scores');
const winnerText = document.getElementById('winner');
const numPlayersInput = document.getElementById('numPlayers');
const playerInputsDiv = document.getElementById('playerInputs');
const difficultySelect = document.getElementById('difficulty');
const startBtn = document.getElementById('start');

if (!grid || !turn || !timerEl || !scoresDiv || !winnerText || !numPlayersInput || !playerInputsDiv || !difficultySelect || !startBtn) {
  console.error('Some DOM elements not found. Check HTML IDs.');
}

// Generate player inputs
numPlayersInput.addEventListener('input', updatePlayerInputs);

function updatePlayerInputs() {
  const num = parseInt(numPlayersInput.value);
  playerInputsDiv.innerHTML = '';
  for (let i = 1; i <= num; i++) {
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = `Player ${i}`;
    input.id = `p${i}`;
    playerInputsDiv.appendChild(input);
  }
}

updatePlayerInputs(); // Initial call

// Start game
startBtn.addEventListener('click', startGame);

function startGame() {
  initAudio();
  const numPlayers = parseInt(numPlayersInput.value);
  players = [];
  for (let i = 1; i <= numPlayers; i++) {
    const name = document.getElementById(`p${i}`).value.trim() || `Player ${i}`;
    players.push(name);
  }
  scores = new Array(numPlayers).fill(0);
  current = 0;
  flipped = [];
  matched = [];
  time = 0;

  const difficulty = difficultySelect.value;
  const numCards = gridSize[difficulty];
  cards = generateCards(numCards);

  renderGrid(numCards);
  updateTurn();
  updateScores();
  document.querySelector('.setup').classList.add('hidden');
  document.getElementById('game').classList.remove('hidden');

  timer = setInterval(() => {
    time++;
    timerEl.innerText = `Time: ${time}`;
  }, 1000);
}

function generateCards(num) {
  const selectedEmojis = emojis.slice(0, num / 2);
  const deck = [...selectedEmojis, ...selectedEmojis];
  return deck.sort(() => Math.random() - 0.5);
}

function renderGrid(num) {
  grid.innerHTML = '';
  const cols = difficultySelect.value === 'easy' ? 4 : difficultySelect.value === 'medium' ? 4 : 6;
  grid.style.gridTemplateColumns = `repeat(${cols}, 70px)`;
  for (let i = 0; i < num; i++) {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.index = i;
    card.innerHTML = `
      <div class="card-front">?</div>
      <div class="card-back">${cards[i]}</div>
    `;
    card.addEventListener('click', () => flipCard(i));
    grid.appendChild(card);
  }
}

function flipCard(index) {
  if (flipped.length === 2 || flipped.includes(index) || matched.includes(index)) return;
  flipped.push(index);
  playFlipSound();
  grid.children[index].classList.add('flipped');
  if (flipped.length === 2) {
    setTimeout(check, 1000);
  }
}


function check(){
  let [a,b]=flipped;
  if(cards[a]==cards[b]){
    matched.push(a,b);
    scores[current]++;
    playMatchSound();
    grid.children[a].classList.add('matched');
    grid.children[b].classList.add('matched');
  } else {
    playMismatchSound();
    // Add shake animation
    grid.children[a].classList.add('shake');
    grid.children[b].classList.add('shake');
    setTimeout(() => {
      grid.children[a].classList.remove('shake');
      grid.children[b].classList.remove('shake');
      // Then flip back
      setTimeout(() => {
        grid.children[a].classList.remove('flipped');
        grid.children[b].classList.remove('flipped');
      }, 100); // Small delay to ensure shake is removed
    }, 500); // Shake duration
    current=(current+1)%players.length;
  }
  flipped=[];
  updateScores();
  updateTurn();
  checkWinner();
}

function updateTurn(){
  turn.innerText = players[current]+"'s Turn";
}

function updateScores(){
  scoresDiv.innerHTML = players.map((p,i)=>p+": "+scores[i]).join(" | ");
}

function checkWinner(){
  if(matched.length===cards.length){
    clearInterval(timer);
    playWinSound();
    let max=Math.max(...scores);
    let winner=players[scores.indexOf(max)];
    winnerText.innerText = winner+" Wins! 🎉";
    startConfetti();
  }
}

// reset
document.getElementById("reset").onclick=()=>location.reload();

// confetti
const canvas=document.getElementById("confetti");
const ctx=canvas.getContext("2d");
canvas.width=window.innerWidth;
canvas.height=window.innerHeight;
let confetti=[];

function startConfetti(){
  for(let i=0;i<150;i++){
    confetti.push({
      x:Math.random()*canvas.width,
      y:Math.random()*canvas.height - canvas.height,
      r:Math.random()*5 + 2,
      color: `hsl(${Math.random()*360}, 100%, 50%)`,
      speed: Math.random()*3 + 1,
      angle: Math.random()*Math.PI*2,
      spin: Math.random()*0.1 - 0.05
    });
  }
  animate();
}

function animate(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  confetti.forEach(p=>{
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
    p.y += p.speed;
    p.angle += p.spin;
    if(p.y > canvas.height) p.y = -10;
  });
  if(confetti.length) requestAnimationFrame(animate);
}