/* global Phaser, COIN_DASH */
let difficulty = 2;
const HIGH_SCORE_KEY = 'coinDash.highScore';

function loadHighScore() {
  try {
    return Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0;
  } catch (e) {
    return 0;
  }
}

function saveHighScore(value) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(value));
  } catch (e) {
    // storage unavailable; ignore
  }
}

class CoinDash extends Phaser.Scene {
  constructor() { super('CoinDash'); }

  create() {
    const c = COIN_DASH;
    const level = c.difficulties[difficulty];
    this.score = 0;
    this.highScore = loadHighScore();
    this.finished = false;
    this.shieldUntil = 0;
    this.powerup = null;
    this.deadline = this.time.now + c.roundSeconds * 1000;
    this.physics.world.setBounds(0, 44, c.width, c.height - 44);
    this.add.grid(c.width / 2, c.height / 2, c.width, c.height, 40, 40,
      c.colors.background, 1, 0x24334b, 0.45);
    this.hud = this.add.text(18, 12, '', { font: '18px monospace', color: '#ffffff' });
    this.player = this.add.rectangle(c.width / 2, c.height / 2, 24, 24, c.colors.player);
    this.physics.add.existing(this.player);
    this.player.body.setCollideWorldBounds(true);
    this.coin = this.add.circle(100, 100, 9, c.colors.coin);
    this.physics.add.existing(this.coin);
    this.coin.body.setCircle(9);
    this.placeCoin();
    this.drones = this.physics.add.group();
    for (let i = 0; i < level.droneCount; i++) {
      const drone = this.add.rectangle((i + 0.5) * c.width / level.droneCount, 100, 26, 26, c.colors.drone);
      this.drones.add(drone);
      drone.body.setCollideWorldBounds(true).setBounce(1, 1);
      const angle = (35 + i * 105) * Math.PI / 180;
      drone.body.setVelocity(Math.cos(angle) * level.droneSpeed, Math.sin(angle) * level.droneSpeed);
    }
    this.physics.add.overlap(this.player, this.coin, () => {
      if (this.finished) return;
      this.score++;
      this.placeCoin();
    });
    this.physics.add.overlap(this.player, this.drones, () => {
      if (this.time.now < this.shieldUntil) return;
      this.finish('A drone caught you!');
    });
    this.time.addEvent({ delay: c.shieldInterval * 1000, loop: true, callback: () => this.spawnPowerup() });
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,R');
    this.input.keyboard.on('keydown-R', () => this.scene.restart());
    Object.keys(c.difficulties).forEach((key) => {
      this.input.keyboard.on(`keydown-${['', 'ONE', 'TWO', 'THREE'][key]}`, () => {
        difficulty = Number(key);
        this.scene.restart();
      });
    });
    this.paused = false;
    this.pauseText = null;
    this.input.keyboard.on('keydown-P', () => this.togglePause());
    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
  }

  togglePause() {
    if (this.finished) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.pauseStart = this.time.now;
      this.physics.pause();
      this.time.paused = true; // freeze power-up spawn timer too
      const c = COIN_DASH;
      this.pauseText = this.add.text(c.width / 2, c.height / 2,
        'PAUSED - press P to resume',
        { font: '24px monospace', color: '#ffffff', align: 'center' }
      ).setOrigin(0.5);
    } else {
      const pausedFor = this.time.now - this.pauseStart;
      this.deadline += pausedFor;
      this.shieldUntil += pausedFor; // shield does not drain while paused
      this.time.paused = false;
      this.physics.resume();
      this.pauseText.destroy();
      this.pauseText = null;
    }
  }

  placeCoin() {
    const c = COIN_DASH;
    // Avoid spawning the next coin directly underneath the player.
    let x, y;
    do {
      x = Phaser.Math.Between(25, c.width - 25);
      y = Phaser.Math.Between(70, c.height - 25);
    } while (Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) < 60);
    this.coin.setPosition(x, y);
    this.coin.body.reset(x, y);
  }

  spawnPowerup() {
    const c = COIN_DASH;
    if (this.finished || this.powerup) return;
    let x, y;
    do {
      x = Phaser.Math.Between(25, c.width - 25);
      y = Phaser.Math.Between(70, c.height - 25);
    } while (Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) < 60);
    this.powerup = this.add.rectangle(x, y, 14, 14, c.colors.shield).setAngle(45);
    this.physics.add.existing(this.powerup);
    this.physics.add.overlap(this.player, this.powerup, () => {
      this.shieldUntil = this.time.now + c.shieldDuration * 1000;
      this.powerup.destroy();
      this.powerup = null;
    });
  }

  update() {
    if (this.finished || this.paused) return;
    const dx = Number(this.cursors.right.isDown || this.keys.D.isDown)
      - Number(this.cursors.left.isDown || this.keys.A.isDown);
    const dy = Number(this.cursors.down.isDown || this.keys.S.isDown)
      - Number(this.cursors.up.isDown || this.keys.W.isDown);
    const direction = new Phaser.Math.Vector2(dx, dy).normalize().scale(COIN_DASH.playerSpeed);
    this.player.body.setVelocity(direction.x, direction.y);
    const seconds = Math.max(0, Math.ceil((this.deadline - this.time.now) / 1000));
    const level = COIN_DASH.difficulties[difficulty];
    const shield = Math.max(0, Math.ceil((this.shieldUntil - this.time.now) / 1000));
    this.player.setStrokeStyle(shield > 0 ? 3 : 0, COIN_DASH.colors.shield);
    this.hud.setText(`Coins: ${this.score}   Best: ${this.highScore}   ${level.name}   Time: ${seconds}s`
      + (shield > 0 ? `   Shield: ${shield}s` : ''));
    if (seconds === 0) this.finish('Time is up!');
  }

  finish(reason) {
    if (this.finished) return;
    this.finished = true;
    this.physics.pause();
    const c = COIN_DASH;
    const isNewHighScore = this.score > this.highScore;
    if (isNewHighScore) {
      this.highScore = this.score;
      saveHighScore(this.highScore);
    }
    this.add.rectangle(c.width / 2, c.height / 2, 460, 150, 0x0a1120, 0.95);
    const newHighScoreLine = isNewHighScore ? '\nNew high score!' : '';
    this.add.text(c.width / 2, c.height / 2,
      `${reason}\n${this.score} coins collected${newHighScoreLine}\nPress R to try again`,
      { font: '24px monospace', color: '#ffffff', align: 'center', lineSpacing: 12 }
    ).setOrigin(0.5);
  }
}
window.coinDashGame = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: COIN_DASH.width,
  height: COIN_DASH.height,
  backgroundColor: COIN_DASH.colors.background,
  physics: { default: 'arcade', arcade: { debug: false } },
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
  scene: CoinDash
});
