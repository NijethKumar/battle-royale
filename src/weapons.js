import * as THREE from 'three';

export class WeaponSystem {
  constructor(scene, camera, player, onHit) {
    this.scene = scene;
    this.camera = camera;
    this.player = player;
    this.onHit = onHit;
    this.weapons = {
      rifle: {
        name: 'ASSAULT RIFLE', shortName: 'AR',
        magSize: 30, ammo: 30, reserve: 120, damage: 22, interval: .105, reload: 1.8, range: 100,
        skills: {
          q: { id: 'overdrive', name: 'OVERDRIVE', key: 'Q', cooldown: 12, duration: 4.5, desc: '2x Fire Rate · Free Mag' },
          e: { id: 'frag', name: 'FRAG BLAST', key: 'E', cooldown: 10, duration: 0, desc: '55 Splash Damage' }
        }
      },
      sniper: {
        name: 'SNIPER RIFLE', shortName: 'SNIPER',
        magSize: 5, ammo: 5, reserve: 30, damage: 85, interval: .9, reload: 2.6, range: 180,
        skills: {
          q: { id: 'pierce', name: 'PIERCING SHOT', key: 'Q', cooldown: 10, duration: 0, desc: '150 Dmg · Pierces Bots' },
          e: { id: 'dash', name: 'TACTICAL DASH', key: 'E', cooldown: 7, duration: 0, desc: 'Quick Evade Dash' }
        }
      }
    };
    this.unlocked = { rifle: true, sniper: false };
    this.current = 'rifle';
    this.lastShot = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.flashTimer = 0;
    this.overdriveTimer = 0;
    this.cooldowns = {
      rifle: { q: 0, e: 0 },
      sniper: { q: 0, e: 0 }
    };
    this.pickups = [];
    this.effects = [];
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 200;
    this.flash = new THREE.PointLight(0xffb44d, 0, 5);
    this.scene.add(this.flash);
    this.createLoot();
  }

  get weapon() { return this.weapons[this.current]; }
  get isOverdrive() { return this.current === 'rifle' && this.overdriveTimer > 0; }

  createLoot() {
    for (let i = 0; i < 12; i++) {
      const type = i % 3 === 0 ? 'sniper' : 'rifle';
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(.8, .18, .22),
        new THREE.MeshStandardMaterial({ color: type === 'sniper' ? 0x8a9ca1 : 0xc39b52, metalness: .45, roughness: .5 })
      );
      const x = (Math.random() - .5) * 170, z = (Math.random() - .5) * 170;
      mesh.position.set(x, .35, z);
      mesh.rotation.y = Math.random() * Math.PI;
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.pickups.push({
        mesh, kind: 'weapon', type,
        label: this.weapons[type].name,
        baseY: .35, taken: false
      });
    }
    for (let i = 0; i < 10; i++) {
      const x = (Math.random() - .5) * 170, z = (Math.random() - .5) * 170;
      this.spawnMedkit(x, z);
    }
  }

  spawnMedkit(x, z) {
    const group = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(.55, .28, .42),
      new THREE.MeshStandardMaterial({ color: 0xf2f6f8, roughness: .35, metalness: .1 })
    );
    const crossMat = new THREE.MeshStandardMaterial({
      color: 0xe23d3d, emissive: 0x6b1010, emissiveIntensity: .6, roughness: .4
    });
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(.28, .05, .09), crossMat);
    crossH.position.y = .15;
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(.09, .05, .28), crossMat);
    crossV.position.y = .15;
    group.add(box, crossH, crossV);
    group.traverse(o => { if (o.isMesh) o.castShadow = true; });
    group.position.set(x, .35, z);
    this.scene.add(group);
    this.pickups.push({
      mesh: group, kind: 'medkit', type: 'medkit',
      label: 'MEDI KIT', baseY: .35, taken: false
    });
  }

  maybeDropMedkit(position) {
    if (Math.random() < .65) this.spawnMedkit(position.x, position.z);
  }

  switchWeapon(type) {
    if (!this.unlocked[type] || this.current === type) return false;
    this.current = type;
    this.reloading = false;
    this.reloadTimer = 0;
    return true;
  }

  update(dt, bots) {
    for (const key of ['rifle', 'sniper']) {
      this.cooldowns[key].q = Math.max(0, this.cooldowns[key].q - dt);
      this.cooldowns[key].e = Math.max(0, this.cooldowns[key].e - dt);
    }
    if (this.overdriveTimer > 0) this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const w = this.weapon, needed = w.magSize - w.ammo, amount = Math.min(needed, w.reserve);
        w.ammo += amount; w.reserve -= amount; this.reloading = false;
      }
    }

    const pulse = performance.now() * .003;
    for (const p of this.pickups) {
      if (p.taken || p.kind !== 'medkit') continue;
      p.mesh.position.y = p.baseY + Math.sin(pulse + p.mesh.position.x) * .08;
      p.mesh.rotation.y += dt * 1.4;
    }

    for (let i = this.effects.length - 1; i >= 0; i--) {
      const fx = this.effects[i];
      fx.age += dt;
      const t = Math.min(1, fx.age / fx.duration);
      fx.onUpdate(t);
      if (fx.age >= fx.duration) {
        this.scene.remove(fx.mesh);
        this.effects.splice(i, 1);
      }
    }

    this.flashTimer = Math.max(0, this.flashTimer - dt);
    this.flash.intensity = this.flashTimer > 0 ? 3 : 0;
    this.flash.position.copy(this.camera.position).add(this.player.forward.clone().multiplyScalar(1.4));
    if (this.player.keys.Mouse0 && !this.reloading && !this.player.healing) this.shoot(bots);
  }

  muzzleOrigin() {
    return this.player.position.clone()
      .add(new THREE.Vector3(0, this.player.isCrouching ? 1.15 : 1.45, 0))
      .add(this.player.forward.clone().multiplyScalar(.75));
  }

  findBotFromHit(object, bots) {
    let cur = object;
    while (cur.parent && !bots.some(b => b.mesh === cur)) cur = cur.parent;
    return bots.find(b => b.mesh === cur || b.mesh === object.parent);
  }

  shoot(bots) {
    const now = performance.now() / 1000, w = this.weapon;
    const overdrive = this.isOverdrive;
    const interval = overdrive ? w.interval * .5 : w.interval;
    if (now - this.lastShot < interval || this.reloading) return;
    this.lastShot = now;
    if (!overdrive && w.ammo <= 0) { this.reload(); return; }
    if (!overdrive) w.ammo--;
    this.flashTimer = .055;
    this.camera.rotation.z += (Math.random() - .5) * .008;

    this.raycaster.far = w.range;
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const targets = bots.filter(b => b.alive).map(b => b.mesh);
    const hits = this.raycaster.intersectObjects(targets, true);
    const start = this.muzzleOrigin();
    const end = hits.length
      ? hits[0].point.clone()
      : this.raycaster.ray.origin.clone().addScaledVector(this.raycaster.ray.direction, Math.min(w.range, 65));

    if (overdrive || this.current === 'sniper') {
      this.spawnTracer(start, end, overdrive ? 0xffc84a : 0xffe8a3, overdrive ? .04 : .025, .1);
    }

    if (hits.length) {
      const bot = this.findBotFromHit(hits[0].object, bots);
      const dmg = overdrive ? Math.round(w.damage * 1.35) : w.damage;
      if (bot) this.onHit(bot, dmg);
    }
  }

  activateSkill(slot, bots) {
    if (this.player.health <= 0 || this.player.healing) return false;
    const skill = this.weapon.skills[slot];
    if (!skill || this.cooldowns[this.current][slot] > 0) return false;
    this.cooldowns[this.current][slot] = skill.cooldown;

    if (skill.id === 'overdrive') {
      this.overdriveTimer = skill.duration;
      this.reloading = false;
      this.reloadTimer = 0;
      this.spawnShockRing(this.player.position.clone().add(new THREE.Vector3(0, .18, 0)), 2.8, 0xffc44d, .35);
      return true;
    }

    if (skill.id === 'frag') {
      this.raycaster.far = 48;
      this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
      const targets = bots.filter(b => b.alive).map(b => b.mesh);
      const hits = this.raycaster.intersectObjects(targets, true);
      let impact;
      if (hits.length) {
        impact = hits[0].point.clone();
      } else if (this.raycaster.ray.direction.y < -.02) {
        const dist = Math.min(48, Math.max(4, -this.raycaster.ray.origin.y / this.raycaster.ray.direction.y));
        impact = this.raycaster.ray.origin.clone().addScaledVector(this.raycaster.ray.direction, dist);
      } else {
        impact = this.raycaster.ray.origin.clone().addScaledVector(this.raycaster.ray.direction, 32);
      }
      impact.y = Math.max(.2, impact.y);
      this.spawnTracer(this.muzzleOrigin(), impact, 0xff7b29, .055, .18);
      this.spawnExplosion(impact, 6.5, 0xff6e24, .45);
      for (const b of bots) {
        if (!b.alive) continue;
        if (b.position.distanceTo(impact) <= 6.5) this.onHit(b, 55);
      }
      return true;
    }

    if (skill.id === 'pierce') {
      this.flashTimer = .09;
      this.raycaster.far = 190;
      this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
      const targets = bots.filter(b => b.alive).map(b => b.mesh);
      const hits = this.raycaster.intersectObjects(targets, true);
      const start = this.muzzleOrigin();
      const end = this.raycaster.ray.origin.clone().addScaledVector(this.raycaster.ray.direction, 185);
      this.spawnTracer(start, end, 0x4de8ff, .075, .28);
      const damaged = new Set();
      for (const hit of hits) {
        const bot = this.findBotFromHit(hit.object, bots);
        if (bot && !damaged.has(bot)) {
          damaged.add(bot);
          this.onHit(bot, 150);
        }
      }
      return true;
    }

    if (skill.id === 'dash') {
      this.player.applyDash(this.player.moveInputDirection, 28);
      this.spawnShockRing(this.player.position.clone().add(new THREE.Vector3(0, .18, 0)), 3.2, 0x52d6ff, .35);
      return true;
    }

    return false;
  }

  spawnTracer(start, end, color, radius = .035, duration = .14) {
    const dir = end.clone().sub(start);
    const len = Math.max(.1, dir.length());
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .92 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 6), mat);
    mesh.position.copy(start).addScaledVector(dir, .5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    this.scene.add(mesh);
    this.effects.push({
      mesh, age: 0, duration,
      onUpdate: t => { mat.opacity = .92 * (1 - t); }
    });
  }

  spawnExplosion(center, maxRadius, color, duration) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .65, wireframe: false });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat);
    mesh.position.copy(center);
    this.scene.add(mesh);
    this.effects.push({
      mesh, age: 0, duration,
      onUpdate: t => {
        const s = THREE.MathUtils.lerp(.6, maxRadius, 1 - Math.pow(1 - t, 2));
        mesh.scale.setScalar(s);
        mat.opacity = .65 * (1 - t);
      }
    });
    this.spawnShockRing(new THREE.Vector3(center.x, .15, center.z), maxRadius, 0xffc14d, duration);
  }

  spawnShockRing(center, maxRadius, color, duration) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(.72, 1, 32), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(center);
    this.scene.add(mesh);
    this.effects.push({
      mesh, age: 0, duration,
      onUpdate: t => {
        const s = THREE.MathUtils.lerp(.5, maxRadius, t);
        mesh.scale.set(s, s, 1);
        mat.opacity = .85 * (1 - t);
      }
    });
  }

  getSkillState() {
    const w = this.weapon;
    const cds = this.cooldowns[this.current];
    return {
      q: {
        ...w.skills.q,
        remaining: cds.q,
        active: this.isOverdrive,
        activeRemaining: this.isOverdrive ? this.overdriveTimer : 0
      },
      e: {
        ...w.skills.e,
        remaining: cds.e,
        active: false,
        activeRemaining: 0
      }
    };
  }

  reload() {
    if (this.reloading || this.player.healing || this.weapon.ammo === this.weapon.magSize || this.weapon.reserve <= 0) return;
    this.reloading = true;
    this.reloadTimer = this.weapon.reload;
  }

  nearestPickup() {
    let nearest = null, best = 3;
    for (const p of this.pickups) {
      if (p.taken) continue;
      const d = p.mesh.position.distanceTo(this.player.position);
      if (d < best) { best = d; nearest = p; }
    }
    return nearest;
  }

  pickup() {
    const item = this.nearestPickup();
    if (!item) return false;
    if (item.kind === 'medkit') {
      if (!this.player.addMedkit(1)) return false;
      item.taken = true;
      this.scene.remove(item.mesh);
      return true;
    }
    if (this.unlocked[item.type]) {
      this.weapons[item.type].reserve += this.weapons[item.type].magSize * 2;
    } else {
      this.unlocked[item.type] = true;
    }
    this.switchWeapon(item.type);
    item.taken = true;
    this.scene.remove(item.mesh);
    return true;
  }
}
