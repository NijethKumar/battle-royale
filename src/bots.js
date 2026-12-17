import * as THREE from 'three';

export class BotManager {
  constructor(scene, battleMap, count = 15) {
    this.scene = scene;
    this.map = battleMap;
    this.bots = [];
    this.onPlayerDamage = null;
    for (let i = 0; i < count; i++) this.bots.push(this.createBot(i));
  }

  createBot(index) {
    const group = new THREE.Group();
    const color = new THREE.Color().setHSL(Math.random() * .12 + .25, .25, .32);
    const body = new THREE.Mesh(new THREE.BoxGeometry(.75, 1.1, .42), new THREE.MeshStandardMaterial({ color, roughness: .9 }));
    body.position.y = 1.25;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.25, 10, 8), new THREE.MeshStandardMaterial({ color: 0xb58b6a }));
    head.position.y = 2;
    const pack = new THREE.Mesh(new THREE.BoxGeometry(.48, .65, .2), new THREE.MeshStandardMaterial({ color: 0x252c2c }));
    pack.position.set(0, 1.35, .3);
    group.add(body, head, pack);
    group.traverse(o => { if (o.isMesh) o.castShadow = true; });
    const p = this.map.randomPoint(82);
    group.position.copy(p);
    this.scene.add(group);
    return {
      id: index, mesh: group, position: p.clone(), health: 100, alive: true,
      speed: 2.2 + Math.random() * 1.2, think: Math.random() * 2,
      target: this.map.randomPoint(75), fireCooldown: Math.random() * 2,
      state: 'patrol', kills: 0
    };
  }

  update(dt, player) {
    for (const bot of this.bots) {
      if (!bot.alive) continue;
      if (bot.health <= 0) { this.eliminate(bot); continue; }
      bot.think -= dt;
      bot.fireCooldown -= dt;
      const distance = bot.position.distanceTo(player.position);
      if (distance < 34 && player.health > 0) {
        bot.state = distance < 13 ? 'engage' : 'approach';
        if (distance > 11) {
          const dir = player.position.clone().sub(bot.position).setY(0).normalize();
          bot.position.addScaledVector(dir, bot.speed * dt);
        } else if (bot.fireCooldown <= 0) {
          bot.fireCooldown = 1.1 + Math.random() * 1.3;
          if (this.onPlayerDamage) this.onPlayerDamage(3 + Math.random() * 5);
        }
      } else {
        bot.state = 'patrol';
        if (bot.think <= 0 || bot.position.distanceTo(bot.target) < 2) {
          bot.think = 2 + Math.random() * 4;
          bot.target = this.map.randomPoint(78);
        }
        const dir = bot.target.clone().sub(bot.position).setY(0);
        if (dir.length() > 1) bot.position.addScaledVector(dir.normalize(), bot.speed * .55 * dt);
      }
      bot.position.x = THREE.MathUtils.clamp(bot.position.x, -105, 105);
      bot.position.z = THREE.MathUtils.clamp(bot.position.z, -105, 105);
      bot.mesh.position.copy(bot.position);
      const look = bot.target.clone().sub(bot.position);
      if (look.lengthSq() > .1) bot.mesh.rotation.y = Math.atan2(look.x, look.z);
    }
  }

  eliminate(bot) {
    bot.alive = false;
    this.scene.remove(bot.mesh);
  }

  damage(bot, amount) {
    if (!bot || !bot.alive) return false;
    bot.health -= amount;
    if (bot.health <= 0) this.eliminate(bot);
    return !bot.alive;
  }

  get aliveCount() { return this.bots.filter(b => b.alive).length; }
}
