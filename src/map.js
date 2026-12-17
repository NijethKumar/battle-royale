import * as THREE from 'three';

export class BattleMap {
  constructor(scene) {
    this.scene = scene;
    this.size = 220;
    this.obstacles = [];
    this.lootSpawns = [];
    this.build();
  }

  build() {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(this.size, this.size, 32, 32),
      new THREE.MeshStandardMaterial({ color: 0x526b42, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Subtle procedural terrain variation using vertex heights.
    const pos = ground.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, Math.sin(x * .055) * Math.cos(y * .06) * .75);
    }
    pos.needsUpdate = true;
    ground.geometry.computeVertexNormals();

    const roadMat = new THREE.MeshStandardMaterial({ color: 0x343b38, roughness: 1 });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(13, this.size), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.y = .025;
    this.scene.add(road);

    const buildingMat = new THREE.MeshStandardMaterial({ color: 0x77786c, roughness: .9 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x343b3d, roughness: .9 });
    for (let i = 0; i < 12; i++) {
      const x = (Math.random() - .5) * 150;
      const z = (Math.random() - .5) * 150;
      if (Math.abs(x) < 18 && Math.abs(z) < 18) continue;
      const w = 7 + Math.random() * 7, h = 4 + Math.random() * 3, d = 7 + Math.random() * 8;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMat);
      body.position.set(x, h / 2, z);
      body.castShadow = body.receiveShadow = true;
      this.scene.add(body);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + .3, .5, d + .3), roofMat);
      roof.position.set(x, h + .2, z);
      this.scene.add(roof);
      this.obstacles.push({ x, z, radius: Math.max(w, d) * .55, mesh: body });
      this.lootSpawns.push(new THREE.Vector3(x + 2, 0, z + 2));
    }

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x77715e });
    for (let i = 0; i < 28; i++) {
      const x = (Math.random() - .5) * 180, z = (Math.random() - .5) * 180;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(5 + Math.random() * 4, 1.5, .7), wallMat);
      wall.position.set(x, .75, z);
      wall.rotation.y = Math.random() * Math.PI;
      wall.castShadow = true;
      this.scene.add(wall);
      this.obstacles.push({ x, z, radius: 2.8, mesh: wall });
    }

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x55402b });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x294b2b, roughness: 1 });
    for (let i = 0; i < 95; i++) {
      const x = (Math.random() - .5) * 205, z = (Math.random() - .5) * 205;
      if (Math.abs(x) < 13 && Math.abs(z) < 13) continue;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.25, .38, 2.5, 7), trunkMat);
      trunk.position.set(x, 1.25, z);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(2, 5, 7), leafMat);
      crown.position.set(x, 4.2, z);
      trunk.castShadow = crown.castShadow = true;
      this.scene.add(trunk, crown);
      this.obstacles.push({ x, z, radius: 1.15, mesh: trunk });
    }

    // Low rocky ridges add silhouette and visual variety.
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x65704c, roughness: 1 });
    for (let i = 0; i < 9; i++) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), hillMat);
      hill.scale.set(10 + Math.random() * 12, 2 + Math.random() * 3, 9 + Math.random() * 12);
      hill.position.set((Math.random() - .5) * 190, -1.2, (Math.random() - .5) * 190);
      this.scene.add(hill);
    }
  }

  randomPoint(radius = 90) {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius;
    return new THREE.Vector3(Math.cos(angle) * r, 0, Math.sin(angle) * r);
  }

  isBlocked(x, z, padding = 1) {
    return this.obstacles.some(o => Math.hypot(x - o.x, z - o.z) < o.radius + padding);
  }
}
