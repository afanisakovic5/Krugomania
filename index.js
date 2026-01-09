    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    const hud = document.getElementById('hud');
    const scoreEl = document.getElementById('score');
    const levelEl = document.getElementById('level');
    const speedEl = document.getElementById('speed'); //povezivanje sa html dokumentom
    const startScreen = document.getElementById('start');
    const overScreen = document.getElementById('over');
    const finalScoreEl = document.getElementById('finalScore');
    const flash = document.getElementById('flash');
  const select1 = document.getElementById("difficulty");
  const select2 = document.getElementById("difficulty2");
  const soundtrack=new Audio('./sound/game-soundtrack.mp3');
  const gameOverSound=new Audio('./sound/game-over.mp3');
  const coinCollect=new Audio('./sound/coin-collect.mp3');
  const levelUp=new Audio('./sound/level-up.mp3');
  const soundBtn1 = document.getElementById("soundBtn1");
  const soundBtn2 = document.getElementById("soundBtn2");
let playingSound=true;
function soundPlaying(){
  if (playingSound){
    soundBtn1.innerHTML = '<img src="./images/sound-mute.svg" height="24px" width="24px"/>'
    soundBtn2.innerHTML = '<img src="./images/sound-mute.svg" height="24px" width="24px"/>'
    playingSound=false;// switch to muted
  } else {
    soundBtn1.innerHTML = '<img src="./images/sound-max.svg" height="24px" width="24px"/>';
    soundBtn2.innerHTML = '<img src="./images/sound-max.svg" height="24px" width="24px"/>';
    playingSound=true;// switch back to sound
  }}
soundBtn1.addEventListener("click", soundPlaying);
soundBtn2.addEventListener("click", soundPlaying);
soundtrack.loop=true;
  // When select1 changes, update select2
  select1.addEventListener("change", () => {
    select2.value = select1.value;
  });

  // When select2 changes, update select1
  select2.addEventListener("change", () => {
    select1.value = select2.value;
  });
    const overlay = document.getElementById('overlay');
    const openBtn = document.getElementById('open');
    const closeBtn = document.getElementById('close');

    function openModal() {
      overlay.setAttribute('aria-hidden', 'false');
      closeBtn.focus();
      document.addEventListener('keydown', onKeydown);
    }
    function closeModal() {
      overlay.setAttribute('aria-hidden', 'true');
      openBtn.focus();
      document.removeEventListener('keydown', onKeydown);
    }
    function onKeydown(e) {
      if (e.key === 'Escape') closeModal();
    }

    openBtn.addEventListener('click', openModal);
    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });

    // Parametri (tuning)
    const CONFIG = {
      initialPlayerRadius: 18,
      playerBaseSpeed: 125,         //definisanje varijabli u vidu rječnika
      playerSpeedBuff: 1.2,     // crveni buff multiplikator
      growthPerEat: 2.5,
      shrinkOnYellow: 4.0,
      enemyCount: 24,
      enemyMinRadius: 8,
      enemyMaxRadius: 42,
      enemyBaseSpeed: 1.8,
      enemyBlueBoost: 1.35,
      enemyDifficultyBoost: 1.25,
      directionChangeIntervalMin: 1200, // ms
      directionChangeIntervalMax: 2800, // ms
      eatScore: 2,
      greenBonus: 5,
      buffDurationMs: 4000,
      globalBoostDurationMs: 3500
    };
 function setEnemyCount() {
if (window.innerWidth <= 600) {
  CONFIG.enemyCount = 15;
} else {
  CONFIG.enemyCount = 24;
}
}

// Run on load
setEnemyCount();
window.addEventListener("resize", setEnemyCount);


    const COLORS = {
      red: '#ff4d4d',
      yellow: '#ffd24d',
      blue: '#66a3ff',
      green: '#53e68c',
      player: '#e6e7ee',
      outline: 'rgba(0,0,0,0.35)'
    };

    const ClassType = ['red', 'yellow', 'blue', 'green'];

    let W = 0, H = 0;
    let running = false;
    let objects = [];
    let player = null;
    let mouse = { x: 0, y: 0 };
    let score = 0;
    let level=1;
    let playerSpeedMultiplier = 1.0;
    let enemiesSpeedMultiplier = 1.0;
    let buffTimeout = null, boostTimeout = null;
    let lastTime = 0;

    function resize() {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
      // Ako player postoji, ostaje gdje je (koordinate su u pixels)
    }
    window.addEventListener('resize', resize);

    // Utility
    const rand = (min, max) => Math.random() * (max - min) + min; //generiše nasumičan broj između min i max
    const randInt = (min, max) => Math.floor(rand(min, max + 1)); 
    /*slično samo generiše nasumičan cijeli broj od min do max uključujući i min i max*/
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));/*osigurava da v nije manje od a ili veće od b*/

    function spawnEnemies(n) {
      const arr = [];
      for (let i = 0; i < n; i++) {
        const r = rand(CONFIG.enemyMinRadius, CONFIG.enemyMaxRadius);
        const type = ClassType[randInt(0, ClassType.length - 1)];
        let x = rand(r, W - r);
        let y = rand(r, H - r);
        const angle = rand(0, Math.PI * 2);
        const speed = CONFIG.enemyBaseSpeed;
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;
        const nextChange = Date.now() + rand(CONFIG.directionChangeIntervalMin, CONFIG.directionChangeIntervalMax);
        arr.push({ x, y, r, vx, vy, speed, type, nextChange });
      }
      return arr;
    }
function initialPlayerRadius(){
      let difficulty=document.getElementById('difficulty').value ;
      radius=
      difficulty==='easy' ? CONFIG.initialPlayerRadius*2:
      difficulty==='medium' ? CONFIG.initialPlayerRadius*1.5:
      CONFIG.initialPlayerRadius;
      return radius;

}
    function spawnPlayer() {

      const r = initialPlayerRadius();
      return {
        x: W * 0.5,
        y: H * 0.5,
        r,
        speed: CONFIG.playerBaseSpeed,
        // glatko praćenje miša: velocity prema kursora
        update(dirX, dirY, dt) {
          const maxSpeed = this.speed * playerSpeedMultiplier;
          this.x += dirX * maxSpeed * dt;
          this.y += dirY * maxSpeed * dt;     //this se koristi umjesto imena objekta
          // granice
          if (this.x < this.r) this.x = this.r;
          if (this.x > W - this.r) this.x = W - this.r;
          if (this.y < this.r) this.y = this.r;         //osigurava da čitav krug ostane u ekranu
          if (this.y > H - this.r) this.y = H - this.r;
        },
        draw() {
          ctx.beginPath();
          ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
          ctx.fillStyle = COLORS.player;
          ctx.fill();         //fill popunjava krug, stroke popunjava kružnicu
          ctx.lineWidth = 2;
          ctx.strokeStyle = COLORS.outline;
          ctx.stroke();
        }
      };
    }
const imgSpeed = new Image();
imgSpeed.src='./images/speed.png'
const imgPlus=new Image();
imgPlus.src='./images/plus.png'
const imgToxic=new Image();
imgToxic.src='./images/toxic.png'
const imgSlow=new Image();
imgSlow.src='./images/slow.png'
    function drawCircle(o) {
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      const color =
        o.type === 'red' ? COLORS.red :
        o.type === 'yellow' ? COLORS.yellow :        //Ovo je alternativni način pisanja if else strukture
        o.type === 'blue' ? COLORS.blue :
        COLORS.green;
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
      ctx.fill();
       // Draw transparent image on top
  ctx.globalAlpha = 0.5; // adjust blend strength
   const img =
        o.type === 'red' ? imgSpeed :
        o.type === 'yellow' ? imgToxic :        
        o.type === 'blue' ? imgSlow :
        imgPlus;
  ctx.drawImage(img, o.x - o.r, o.y - o.r, o.r * 2, o.r * 2);

  // Reset alpha
  ctx.globalAlpha = 1.0;

  // Outline
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.outline;
  ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLORS.outline;
      ctx.stroke();
    }

    function bounce(o) {
      if (o.x - o.r < 0 && o.vx < 0) o.vx *= -1;
      if (o.x + o.r > W && o.vx > 0) o.vx *= -1;  //osigurava da i neprijateljski krugovi ostanu u ekranu
      if (o.y - o.r < 0 && o.vy < 0) o.vy *= -1;  //odnosno da se odbiju kad dođu do ivice
      if (o.y + o.r > H && o.vy > 0) o.vy *= -1; 
      // clamp pozicije
      o.x = clamp(o.x, o.r, W - o.r);   //zbog načina na koji smo ranije definisali clamp ovo osigurava da ni u jednom
      o.y = clamp(o.y, o.r, H - o.r);    // neprijateljski krugovi ne napuste ekran
    }

    function maybeChangeDirection(o) {
      const now = Date.now();  //Date.now() vraća vrijeme u sekundama od 1.1.1970. godine UTC
      if (now >= o.nextChange) { //provjerava je li prošlo dovoljno vremena za promjenu smjera
        const angle = rand(0, Math.PI * 2);
        const s = o.speed * enemiesSpeedMultiplier;
        o.vx = Math.cos(angle) * s;
        o.vy = Math.sin(angle) * s;
        o.nextChange = now + rand(CONFIG.directionChangeIntervalMin, CONFIG.directionChangeIntervalMax);
      }
    }

    function distance(ax, ay, bx, by) {
      const dx = ax - bx, dy = ay - by;
      return Math.sqrt(dx*dx + dy*dy); //alternativno sam mogao koristiti Math.hypot
    }

    function onEatEffect(enemy, hitX, hitY) {
      // vizuelni flash
      if (playingSound){
        coinCollect.play();
      }
      flash.style.setProperty('--fx-x', (hitX / W * 100) + '%');//Da se pobrine da je flash na ispravnoj poziciji
      flash.style.setProperty('--fx-y', (hitY / H * 100) + '%');
      flash.classList.add('show');
      setTimeout(() => flash.classList.remove('show'), 120);

      // univerzalno: rast i +2 score
      score += CONFIG.eatScore;
      player.r += CONFIG.growthPerEat;

      // klase
      switch (enemy.type) {
        case 'red': {
          // buff brzine igrača
          clearTimeout(buffTimeout);//ovaj dio je potreban da ne bi došlo do preklapanja efekata
          playerSpeedMultiplier = CONFIG.playerSpeedBuff;
          buffTimeout = setTimeout(() => playerSpeedMultiplier = 1.0, CONFIG.buffDurationMs);
          break;
        }
        case 'yellow': {
          player.r = Math.max(initialPlayerRadius() * 0.6, player.r - CONFIG.shrinkOnYellow);
          break;
        }
        case 'blue': {
          clearTimeout(boostTimeout);
          enemiesSpeedMultiplier = CONFIG.enemyBlueBoost;
          boostTimeout = setTimeout(() => enemiesSpeedMultiplier = 1.0, CONFIG.globalBoostDurationMs);
          break;
        }
        case 'green': {
          score += CONFIG.greenBonus;
          break;
        }
      }

      // težinski skok: reset i ubrzanje neprijatelja
      const threshold = initialPlayerRadius() * 4;
      if (player.r >= threshold) {
        player.r = initialPlayerRadius();
        enemiesSpeedMultiplier *= CONFIG.enemyDifficultyBoost;
        if (playingSound){
          levelUp.play();
        }
        
        // kratki globalni flash da signalizira težinu
        level=level+1;
        document.body.style.filter = 'contrast(1.15) saturate(1.1)';
        setTimeout(() => document.body.style.filter = '', 250);
      }
    }

    function removeEnemyAt(idx) {
      objects.splice(idx, 1);//splice uklanja 1 element od pozicije idx 
      // respawn da broj ostane stabilan
      const [replacement] = spawnEnemies(1);
      objects.push(replacement);
    }

    function gameOver() {
      if (playingSound){      
        soundtrack.pause();
      soundtrack.currentTime=0;
      gameOverSound.play();}
      running = false;
      canvas.classList.add('hidden');
      hud.classList.add('hidden');
      overScreen.classList.remove('hidden');
      finalScoreEl.textContent = score;
    }

    function reset() {
      if (playingSound){
      gameOverSound.pause();
      gameOverSound.currentTime=0;
      soundtrack.play();
      }
      score = 0;
      level=1;
      playerSpeedMultiplier = 1.0;
      enemiesSpeedMultiplier = 1.0;
      clearTimeout(buffTimeout);
      clearTimeout(boostTimeout);
      setEnemyCount();
      objects = spawnEnemies(CONFIG.enemyCount);
      player = spawnPlayer();
      scoreEl.textContent = score;
      levelEl.textContent = level;
      speedEl.textContent = (player.speed * playerSpeedMultiplier).toFixed(2);
    }

    // Input: pozicija miša
    window.addEventListener('mousemove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });

    function loop(ts) {
      if (!running) return;
      const dt = Math.min(0.033, (ts - lastTime) / 1000) || 0.016; // capping dt
      lastTime = ts;

      // clear
      ctx.fillStyle = '#0b0e19';
      ctx.fillRect(0, 0, W, H);

      // update enemies
      for (let i = 0; i < objects.length; i++) {
        const o = objects[i];
        // dinamika brzine
        const s = o.speed * enemiesSpeedMultiplier;
        const velLen = Math.sqrt(o.vx*o.vx + o.vy*o.vy) || 1;
        o.vx = (o.vx / velLen) * s;
        o.vy = (o.vy / velLen) * s;

        o.x += o.vx;
        o.y += o.vy;
        bounce(o);
        maybeChangeDirection(o);
      }

      // update player prema mišu
      const dx = mouse.x - player.x;
      const dy = mouse.y - player.y;
      const d = Math.sqrt(dx*dx + dy*dy) || 1;
      const dirX = dx / d, dirY = dy / d;
      player.update(dirX, dirY, dt);

      // kolizije: player vs enemies
      for (let i = objects.length - 1; i >= 0; i--) {
        const o = objects[i];
        const dist = distance(player.x, player.y, o.x, o.y);
        if (dist <= player.r + o.r) {
          if (player.r >= o.r) {
            onEatEffect(o, o.x, o.y);
            removeEnemyAt(i);
          } else {
            // poraz efekat
            const shake = 10;
            canvas.style.transform = `translate(${rand(-shake, shake)}px, ${rand(-shake, shake)}px)`;
            setTimeout(() => canvas.style.transform = '', 180);
            gameOver();
            return;
          }
        }
      }

      // draw
      for (const o of objects) drawCircle(o);
      player.draw();

      // HUD update
      scoreEl.textContent = score;
      levelEl.textContent = level;
      speedEl.textContent = (player.speed * playerSpeedMultiplier).toFixed(2);

      requestAnimationFrame(loop);
    }

    // UI state
    document.getElementById('btnStart').addEventListener('click', () => {
      startScreen.classList.add('hidden');
      overScreen.classList.add('hidden');
      hud.classList.remove('hidden');
      canvas.classList.remove('hidden');
      resize();
      reset();
      running = true;
      lastTime = performance.now();
      requestAnimationFrame(loop);
    });

    document.getElementById('btnRestart').addEventListener('click', () => {
      overScreen.classList.add('hidden');
      hud.classList.remove('hidden');
      canvas.classList.remove('hidden');
      resize();
      reset();
      running = true;
      lastTime = performance.now();
      requestAnimationFrame(loop);
    });


    // init layout size
    resize();