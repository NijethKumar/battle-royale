import * as THREE from 'three';
import { Player } from './player.js';
import { WeaponSystem } from './weapons.js';
import { BlueZone } from './zone.js';
import { BotManager } from './bots.js';
import { BattleMap } from './map.js';

const canvas = document.querySelector('#game-canvas');
const loading = document.querySelector('#loading');
const startScreen = document.querySelector('#start-screen');
const endScreen = document.querySelector('#end-screen');
const hud = document.querySelector('#hud');
const $ = id => document.getElementById(id);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb4b8);
scene.fog = new THREE.Fog(0x9bb4b8, 85, 230);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, .1, 350);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

scene.add(new THREE.HemisphereLight(0xddeeff, 0x46533a, 1.6));
const sun = new THREE.DirectionalLight(0xffedcf, 2.2);
sun.position.set(-45, 80, 35);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -120; sun.shadow.camera.right = 120;
sun.shadow.camera.top = 120; sun.shadow.camera.bottom = -120;
scene.add(sun);

const battleMap = new BattleMap(scene);
const player = new Player(scene, camera, canvas);
const bots = new BotManager(scene, battleMap, 15);
const zone = new BlueZone(scene);
const weapons = new WeaponSystem(scene, camera, player, (bot, damage) => {
  if (bots.damage(bot, damage)) {
    kills++;
    weapons.maybeDropMedkit(bot.position);
  }
});
bots.onPlayerDamage = amount => player.takeDamage(amount);

let running = false, ended = false, kills = 0;
let previous = performance.now();
const clock = new THREE.Clock();

function requestLock() {
  try {
    Promise.resolve(canvas.requestPointerLock?.()).catch(() => {});
  } catch {}
}

function startGame() {
  if (running && !ended) return;
  if (ended) location.reload();
  running = true;
  startScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  requestLock();
  previous = performance.now();
}
$('start-button').addEventListener('click', startGame);
$('restart-button').addEventListener('click', () => location.reload());

window.addEventListener('keydown', e => {
  if (!running || ended) return;
  if (e.code === 'KeyR') weapons.reload();
  if (e.code === 'KeyF') weapons.pickup();
  if (e.code === 'KeyQ') weapons.activateSkill('q', bots.bots);
  if (e.code === 'KeyE') weapons.activateSkill('e', bots.bots);
  if (e.code === 'KeyH' && player.useMedkit()) {
    weapons.reloading = false;
    weapons.reloadTimer = 0;
  }
  if (e.code === 'Digit1') weapons.switchWeapon('rifle');
  if (e.code === 'Digit2') weapons.switchWeapon('sniper');
});
canvas.addEventListener('click', () => {
  if (running && !ended && document.pointerLockElement !== canvas) requestLock();
});
window.addEventListener('mousedown', e => {
  if (e.button === 0) player.keys.Mouse0 = true;
});
window.addEventListener('mouseup', e => {
  if (e.button === 0) player.keys.Mouse0 = false;
});

function updateHUD(zoneInfo) {
  $('alive-count').textContent = bots.aliveCount + (player.health > 0 ? 1 : 0);
  $('kill-count').textContent = kills;
  $('health-value').textContent = Math.ceil(player.health);
  $('health-fill').style.width = `${player.health}%`;
  $('weapon-name').textContent = weapons.weapon.name;
  $('ammo-current').textContent = weapons.weapon.ammo;
  $('ammo-reserve').textContent = weapons.weapon.reserve;
  $('zone-message').textContent = zoneInfo.outside ? 'RETURN TO SAFE ZONE' : 'SAFE ZONE';
  $('zone-timer').textContent = zoneInfo.remaining > 0
    ? `ZONE SHRINKS IN ${Math.ceil(zoneInfo.remaining)}`
    : `SAFE RADIUS ${Math.ceil(zoneInfo.radius)}M`;
  $('reload-message').classList.toggle('hidden', !weapons.reloading);
  const healMsg = $('heal-message');
  healMsg.classList.toggle('hidden', !player.healing);
  if (player.healing) healMsg.textContent = `USING MEDI KIT… ${player.healTimer.toFixed(1)}S`;

  $('medkit-count').textContent = `${player.medkits}/${player.maxMedkits}`;
  const medkitStatus = $('medkit-status');
  if (player.healing) medkitStatus.textContent = `HEALING ${player.healTimer.toFixed(1)}S`;
  else if (player.medkits <= 0) medkitStatus.textContent = 'EMPTY';
  else if (player.health >= player.maxHealth) medkitStatus.textContent = 'FULL HP';
  else medkitStatus.textContent = 'READY (+50 HP)';
  $('medkit-card').classList.toggle('active', player.healing);
  $('medkit-card').classList.toggle('depleted', player.medkits <= 0);

  const skills = weapons.getSkillState();
  for (const slot of ['q', 'e']) {
    const s = skills[slot];
    const card = $(`skill-${slot}-card`);
    $(`skill-${slot}-name`).textContent = s.name;
    $(`skill-${slot}-desc`).textContent = s.desc;
    const stateEl = $(`skill-${slot}-state`);
    if (s.active) {
      stateEl.textContent = `ACTIVE ${s.activeRemaining.toFixed(1)}S`;
      card.classList.add('active');
      card.classList.remove('cooling');
    } else if (s.remaining > 0) {
      stateEl.textContent = `${Math.ceil(s.remaining)}S`;
      card.classList.remove('active');
      card.classList.add('cooling');
    } else {
      stateEl.textContent = 'READY';
      card.classList.remove('active', 'cooling');
    }
  }

  $('slot-rifle').classList.toggle('active', weapons.current === 'rifle');
  $('slot-sniper').classList.toggle('active', weapons.current === 'sniper');
  $('slot-sniper').classList.toggle('locked', !weapons.unlocked.sniper);

  const pickup = weapons.nearestPickup();
  const promptEl = $('pickup-prompt');
  promptEl.classList.toggle('hidden', !pickup);
  if (pickup) {
    if (pickup.kind === 'medkit' && player.medkits >= player.maxMedkits) {
      promptEl.innerHTML = `MEDI KIT FULL (${player.medkits}/${player.maxMedkits})`;
    } else {
      promptEl.innerHTML = `PRESS <b>F</b> TO PICK UP ${pickup.label}`;
    }
  }
  drawMinimap();
}

function drawMinimap() {
  const c = $('minimap'), ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#1d302b'; ctx.fillRect(0, 0, c.width, c.height);
  const scale = c.width / 220;
  ctx.strokeStyle = '#4d9ee9'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(c.width / 2, c.height / 2, zone.radius * scale, 0, Math.PI * 2); ctx.stroke();
  for (const p of weapons.pickups) if (!p.taken && p.kind === 'medkit') {
    ctx.fillStyle = '#6fe38a';
    ctx.fillRect(c.width / 2 + p.mesh.position.x * scale - 1.5, c.height / 2 + p.mesh.position.z * scale - 1.5, 3, 3);
  }
  for (const b of bots.bots) if (b.alive) {
    ctx.fillStyle = '#e45c4e';
    ctx.beginPath(); ctx.arc(c.width / 2 + b.position.x * scale, c.height / 2 + b.position.z * scale, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#f4d15d';
  ctx.beginPath(); ctx.arc(c.width / 2 + player.position.x * scale, c.height / 2 + player.position.z * scale, 4, 0, Math.PI * 2); ctx.fill();
}

function finish(won) {
  if (ended) return;
  ended = true; running = false;
  document.exitPointerLock?.();
  hud.classList.add('hidden');
  endScreen.classList.remove('hidden');
  $('result-eyebrow').textContent = won ? 'CHAMPION' : 'MATCH COMPLETE';
  $('result-title').textContent = won ? 'WINNER WINNER' : 'GAME OVER';
  $('result-copy').textContent = won ? 'Chicken dinner. You are the last operator standing.' : 'You were eliminated. Regroup and deploy again.';
  $('final-kills').textContent = kills;
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min((now - previous) / 1000, .04);
  previous = now;
  if (running && !ended) {
    player.update(dt, battleMap.obstacles);
    bots.update(dt, player);
    weapons.update(dt, bots.bots);
    const zoneInfo = zone.update(dt, player, bots.bots);
    updateHUD(zoneInfo);
    if (player.health <= 0) finish(false);
    else if (bots.aliveCount === 0) finish(true);
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);

window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

loading.classList.add('hidden');
