import * as THREE from 'three';

export class BlueZone {
  constructor(scene) {
    this.scene = scene;
    this.center = new THREE.Vector2(0, 0);
    this.radius = 100;
    this.startRadius = 100;
    this.targetRadius = 12;
    this.delay = 90;
    this.shrinkDuration = 150;
    this.elapsed = 0;
    this.phase = 'waiting';
    const geometry = new THREE.CylinderGeometry(1, 1, 35, 96, 1, true);
    const material = new THREE.MeshBasicMaterial({ color: 0x278dff, transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false });
    this.wall = new THREE.Mesh(geometry, material);
    this.wall.position.y = 17;
    this.scene.add(this.wall);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.985, 1, 96), new THREE.MeshBasicMaterial({ color: 0x49aaff, side: THREE.DoubleSide, transparent: true, opacity: .85 }));
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = .08;
    this.scene.add(this.ring);
    this.syncVisuals();
  }

  update(dt, player, bots) {
    this.elapsed += dt;
    if (this.elapsed > this.delay) this.phase = 'shrinking';
    if (this.phase === 'shrinking') {
      const t = THREE.MathUtils.clamp((this.elapsed - this.delay) / this.shrinkDuration, 0, 1);
      this.radius = THREE.MathUtils.lerp(this.startRadius, this.targetRadius, t);
    }
    this.syncVisuals();
    const outside = Math.hypot(player.position.x - this.center.x, player.position.z - this.center.y) > this.radius;
    if (outside) player.takeDamage(8 * dt);
    for (const bot of bots) {
      if (bot.alive && Math.hypot(bot.position.x - this.center.x, bot.position.z - this.center.y) > this.radius) bot.health -= 5 * dt;
    }
    return { outside, remaining: Math.max(0, this.delay - this.elapsed), radius: this.radius };
  }

  syncVisuals() {
    this.wall.scale.set(this.radius, 1, this.radius);
    this.ring.scale.set(this.radius, this.radius, 1);
  }
}
