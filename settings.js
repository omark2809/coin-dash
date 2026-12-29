// Keep tuning separate from game behaviour so features can be developed independently.
window.COIN_DASH = {
  width: 800,
  height: 500,
  roundSeconds: 45,
  playerSpeed: 240,
  droneSpeed: 105,
  droneCount: 3,
  difficulties: {
    1: { name: 'Easy', droneCount: 2, droneSpeed: 80 },
    2: { name: 'Normal', droneCount: 3, droneSpeed: 105 },
    3: { name: 'Hard', droneCount: 5, droneSpeed: 150 }
  },
  shieldInterval: 10,
  shieldDuration: 5,
  colors: { background: 0x101c31, player: 0x71e8ce, coin: 0xffd166, drone: 0xff657a, shield: 0x4cc9f0 }
};
