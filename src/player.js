import * as THREE from 'three';

export class Player {
  constructor(scene, camera, domElement) {
    this.scene = scene;
    this.camera = camera;
    this.dom = domElement;
    this.position = new THREE.Vector3(0, 0, 0);
    this.velocityY = 0;
    this.health = 100;
    this.maxHealth = 100;
    this.medkits = 1;
    this.maxMedkits = 5;
    this.healing = false;
    this.healTimer = 0;
    this.healDuration = 1.2;
    this.healAmount = 50;
    this.dashVelocity = new THREE.Vector3();
    this.yaw = Math.PI;
    this.pitch = .12;
    this.speed = 8;
    this.isAiming = false;
    this.isCrouching = false;
    this.keys = {};
    this.onGround = true;
    this.body = this.createCharacter();
    this.scene.add(this.body);
    this.bindInput();
  }

  createCharacter() {
    const group = new THREE.Group();
    const uniform = new THREE.MeshStandardMaterial({ color: 0x43534a, roughness: .8 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x20282a, roughness: .8 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xb98b69 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(.8, 1.05, .42), uniform);
    torso.position.y = 1.35;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.27, 12, 10), skin);
    head.position.y = 2.05;
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(.29, 12, 8), dark);
    helmet.scale.y = .65; helmet.position.y = 2.2;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(.65, .85, .38), dark);
    legs.position.y = .45;
    group.add(torso, head, helmet, legs);
    group.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return group;
  }

  bindInput() {
    window.addEventListener('keydown', e => {
      this.keys[e.code] = true;
      if (['Space','ArrowUp','ArrowDown'].includes(e.code)) e.preventDefault();
      if (e.code === 'ControlLeft' || e.code === 'KeyC') this.isCrouching = true;
    });
    window.addEventListener('keyup', e => {
      this.keys[e.code] = false;
      if (e.code === 'ControlLeft' || e.code === 'KeyC') this.isCrouching = false;
    });
    this.dom.addEventListener('contextmenu', e => e.preventDefault());
    this.dom.addEventListener('mousedown', e => {
      if (e.button === 2) this.isAiming = true;
    });
    window.addEventListener('mouseup', e => { if (e.button === 2) this.isAiming = false; });
    window.addEventListener('mousemove', e => {
      if (document.pointerLockElement === this.dom) {
        this.yaw -= e.movementX * .0022;
        this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * .0018, -.35, .65);
      }
    });
  }

  update(dt, obstacles = []) {
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const move = new THREE.Vector3();
    if (this.keys.KeyW) move.add(forward);
    if (this.keys.KeyS) move.sub(forward);
    if (this.keys.KeyD) move.add(right);
    if (this.keys.KeyA) move.sub(right);
    if (move.lengthSq()) move.normalize();

    const sprinting = this.keys.ShiftLeft || this.keys.ShiftRight;
    const baseSpeed = this.isCrouching ? 3 : (sprinting ? 13 : this.speed);
    const speed = this.healing ? Math.min(baseSpeed, 4.5) : baseSpeed;
    const vx = move.x * speed + this.dashVelocity.x;
    const vz = move.z * speed + this.dashVelocity.z;
    const nextX = this.position.x + vx * dt;
    const nextZ = this.position.z + vz * dt;
    const blocked = (x, z) => obstacles.some(o => Math.hypot(x - o.x, z - o.z) < o.radius + .65);
    if (!blocked(nextX, this.position.z)) this.position.x = nextX;
    if (!blocked(this.position.x, nextZ)) this.position.z = nextZ;
    this.dashVelocity.multiplyScalar(Math.exp(-10 * dt));
    if (this.dashVelocity.lengthSq() < .01) this.dashVelocity.set(0, 0, 0);
    this.position.x = THREE.MathUtils.clamp(this.position.x, -106, 106);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -106, 106);

    if (this.healing) {
      this.healTimer -= dt;
      if (this.healTimer <= 0) {
        this.healing = false;
        this.healTimer = 0;
        if (this.medkits > 0) {
          this.medkits--;
          this.heal(this.healAmount);
        }
      }
    }

    if (this.keys.Space && this.onGround) { this.velocityY = 8; this.onGround = false; }
    this.velocityY -= 20 * dt;
    this.position.y += this.velocityY * dt;
    if (this.position.y <= 0) { this.position.y = 0; this.velocityY = 0; this.onGround = true; }

    this.body.position.copy(this.position);
    this.body.rotation.y = this.yaw;
    this.body.scale.y = this.isCrouching ? .78 : 1;

    const target = this.position.clone().add(new THREE.Vector3(0, this.isCrouching ? 1.5 : 1.9, 0));
    const distance = this.isAiming ? 3.2 : 6.5;
    const offset = new THREE.Vector3(Math.sin(this.yaw) * distance, 2.2 + this.pitch * 4, Math.cos(this.yaw) * distance);
    const desired = target.clone().add(offset);
    this.camera.position.lerp(desired, 1 - Math.exp(-9 * dt));
    this.camera.lookAt(target.clone().add(new THREE.Vector3(-Math.sin(this.yaw) * 2, this.pitch * 2, -Math.cos(this.yaw) * 2)));
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, this.isAiming ? 48 : 70, 1 - Math.exp(-8 * dt));
    this.camera.updateProjectionMatrix();
  }

  takeDamage(amount) { this.health = Math.max(0, this.health - amount); }
  heal(amount) { this.health = Math.min(this.maxHealth, this.health + amount); }
  addMedkit(count = 1) {
    if (this.medkits >= this.maxMedkits) return false;
    this.medkits = Math.min(this.maxMedkits, this.medkits + count);
    return true;
  }
  useMedkit() {
    if (this.healing || this.medkits <= 0 || this.health >= this.maxHealth || this.health <= 0) return false;
    this.healing = true;
    this.healTimer = this.healDuration;
    return true;
  }
  applyDash(direction, speed = 28) {
    const dir = direction.clone().setY(0);
    if (dir.lengthSq() < .001) dir.copy(this.forward).negate();
    dir.normalize();
    this.dashVelocity.copy(dir.multiplyScalar(speed));
  }
  get moveInputDirection() {
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const move = new THREE.Vector3();
    if (this.keys.KeyW) move.add(forward);
    if (this.keys.KeyS) move.sub(forward);
    if (this.keys.KeyD) move.add(right);
    if (this.keys.KeyA) move.sub(right);
    return move.lengthSq() ? move.normalize() : forward.negate();
  }
  get forward() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
}
