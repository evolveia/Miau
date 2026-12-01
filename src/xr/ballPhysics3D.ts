import type * as RAPIERType from '@dimforge/rapier3d-simd-compat';
import * as THREE from 'three';

type RapierModule = typeof RAPIERType;

export interface BallPhysicsStepResult {
  x: number;
  y: number;
  z: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
  active: boolean;
  justBounced: boolean;
  bounceSpeed: number;
}

export interface BallPhysicsOptions {
  homePosition: { x: number; y: number; z: number };
  floorTopY?: number;
  ballRadius?: number;
  maxRugRadius?: number;
  restitution?: number;
}

const DEFAULT_FLOOR_TOP_Y = 0.024;
const DEFAULT_BALL_RADIUS = 0.056;
const DEFAULT_MAX_RUG_RADIUS = 0.86;
const DEFAULT_RESTITUTION = 0.76;

const _kinematicEuler = new THREE.Euler();
const _kinematicDq = new THREE.Quaternion();

let rapierModule: RapierModule | null = null;
let rapierInitPromise: Promise<RapierModule> | null = null;

async function ensureRapierInitialized(): Promise<RapierModule> {
  if (rapierModule) return rapierModule;
  if (!rapierInitPromise) {
    rapierInitPromise = import('@dimforge/rapier3d-simd-compat')
      .then(async (mod) => {
        const RAPIER = ((mod as unknown as { default?: RapierModule }).default ??
          mod) as RapierModule;
        await RAPIER.init();
        rapierModule = RAPIER;
        return RAPIER;
      })
      .catch((err) => {
        rapierInitPromise = null;
        throw err;
      });
  }
  return rapierInitPromise;
}

/**
 * Gerenciador de física 3D da bolinha do Miau usando Rapier3D (WASM).
 * Mantém fallback cinemático suave nos primeiros milissegundos antes do WASM inicializar.
 */
export class BallPhysics3D {
  private readonly floorTopY: number;
  private readonly ballRadius: number;
  private readonly restingCenterY: number;
  private readonly maxRugRadius: number;
  private readonly restitution: number;

  private world: RAPIERType.World | null = null;
  private ballBody: RAPIERType.RigidBody | null = null;
  private initialized = false;
  private disposed = false;

  // Fallback & mirrored kinematic state
  private pos = new THREE.Vector3();
  private vel = new THREE.Vector3();
  private quat = new THREE.Quaternion();
  private angVel = new THREE.Vector3();
  private active = false;
  private prevVy = 0;

  constructor(options: BallPhysicsOptions) {
    this.floorTopY = options.floorTopY ?? DEFAULT_FLOOR_TOP_Y;
    this.ballRadius = options.ballRadius ?? DEFAULT_BALL_RADIUS;
    this.restingCenterY = this.floorTopY + this.ballRadius;
    this.maxRugRadius = options.maxRugRadius ?? DEFAULT_MAX_RUG_RADIUS;
    this.restitution = options.restitution ?? DEFAULT_RESTITUTION;
    this.pos.set(
      options.homePosition.x,
      this.restingCenterY,
      options.homePosition.z
    );
  }

  public async init(): Promise<boolean> {
    if (this.disposed) return false;
    if (this.initialized && this.world && this.ballBody) return true;

    try {
      const RAPIER = await ensureRapierInitialized();
      if (this.disposed) return false;

      const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });

      // Static floor collider aligned so top face matches rugTopY (default y = 0.024)
      const halfFloorThickness = 0.05;
      const floorCollider = RAPIER.ColliderDesc.cuboid(
        1.6,
        halfFloorThickness,
        1.6
      )
        .setTranslation(0, this.floorTopY - halfFloorThickness, 0)
        .setRestitution(this.restitution)
        .setFriction(0.5);
      world.createCollider(floorCollider);

      // Dynamic sphere body for the bouncing ball
      const bodyDesc = rapierModule!.RigidBodyDesc.dynamic()
        .setTranslation(
          this.pos.x,
          Math.max(this.restingCenterY, this.pos.y),
          this.pos.z
        )
        .setLinvel(this.vel.x, this.vel.y, this.vel.z)
        .setLinearDamping(0.38)
        .setAngularDamping(0.75)
        .setCcdEnabled(true);
      const ballBody = world.createRigidBody(bodyDesc);
      ballBody.setRotation(
        { x: this.quat.x, y: this.quat.y, z: this.quat.z, w: this.quat.w },
        false
      );

      const ballCollider = rapierModule!.ColliderDesc.ball(this.ballRadius)
        .setRestitution(this.restitution)
        .setFriction(0.45)
        .setDensity(1.2);
      world.createCollider(ballCollider, ballBody);

      if (!this.active) {
        ballBody.setLinvel({ x: 0, y: 0, z: 0 }, false);
        ballBody.setAngvel({ x: 0, y: 0, z: 0 }, false);
        ballBody.sleep();
      }

      this.world = world;
      this.ballBody = ballBody;
      this.initialized = true;
      return true;
    } catch (err) {
      console.warn('Rapier 3D indisponível, usando física cinemática:', err);
      return false;
    }
  }

  public getEngineName(): 'rapier3d' | 'kinematic' {
    return this.initialized && this.world && this.ballBody
      ? 'rapier3d'
      : 'kinematic';
  }

  public isActive(): boolean {
    return this.active;
  }

  public getPosition(out = new THREE.Vector3()): THREE.Vector3 {
    return out.copy(this.pos);
  }

  public throwToward(
    targetX: number,
    targetZ: number,
    upSpeed = 2.65
  ): void {
    const r = Math.hypot(targetX, targetZ);
    let clampedX = targetX;
    let clampedZ = targetZ;
    if (r > this.maxRugRadius && r > 0.0001) {
      const scale = this.maxRugRadius / r;
      clampedX *= scale;
      clampedZ *= scale;
    }

    const dx = clampedX - this.pos.x;
    const dz = clampedZ - this.pos.z;
    const dist = Math.hypot(dx, dz);

    let vx = dx * 2.4;
    let vz = dz * 2.4;
    const horizSpeed = Math.hypot(vx, vz);
    if (horizSpeed < 0.85) {
      if (dist > 0.001) {
        vx = (dx / dist) * 1.35;
        vz = (dz / dist) * 1.35;
      } else {
        vx = 1.2;
        vz = 0.4;
      }
    }

    this.applyImpulseVelocity(vx, upSpeed, vz);
  }

  public kickAlong(
    dirX: number,
    dirZ: number,
    horizontalSpeed = 1.5,
    upSpeed = 2.1
  ): void {
    const len = Math.hypot(dirX, dirZ) || 1;
    const vx = (dirX / len) * horizontalSpeed;
    const vz = (dirZ / len) * horizontalSpeed;
    this.applyImpulseVelocity(vx, upSpeed, vz);
  }

  private applyImpulseVelocity(vx: number, vy: number, vz: number): void {
    this.active = true;
    this.vel.set(vx, vy, vz);
    this.prevVy = vy;
    // Spin perpendicular to travel direction so stripes roll convincingly
    this.angVel.set(vz * 8.5, (Math.random() - 0.5) * 4, -vx * 8.5);

    if (this.ballBody) {
      this.ballBody.wakeUp();
      const t = this.ballBody.translation();
      if (t.y < this.restingCenterY) {
        this.ballBody.setTranslation(
          { x: t.x, y: this.restingCenterY + 0.004, z: t.z },
          true
        );
      }
      this.ballBody.setLinvel({ x: vx, y: vy, z: vz }, true);
      this.ballBody.setAngvel(
        { x: this.angVel.x, y: this.angVel.y, z: this.angVel.z },
        true
      );
    }
  }

  public step(dt: number): BallPhysicsStepResult {
    const safeDt = Math.max(0.001, Math.min(dt, 0.05));
    let justBounced = false;
    let bounceSpeed = 0;

    if (!this.active) {
      return {
        x: this.pos.x,
        y: this.pos.y,
        z: this.pos.z,
        qx: this.quat.x,
        qy: this.quat.y,
        qz: this.quat.z,
        qw: this.quat.w,
        active: false,
        justBounced: false,
        bounceSpeed: 0,
      };
    }

    if (this.world && this.ballBody) {
      this.world.timestep = safeDt;
      this.world.step();

      const t = this.ballBody.translation();
      const lv = this.ballBody.linvel();
      const rot = this.ballBody.rotation();

      let x = t.x;
      let y = Math.max(this.restingCenterY, t.y);
      let z = t.z;
      let vx = lv.x;
      let vy = lv.y;
      let vz = lv.z;

      // Detect bounce on floor (downward -> upward velocity transition near floor)
      if (
        this.prevVy < -0.55 &&
        vy > 0.2 &&
        y <= this.restingCenterY + 0.035
      ) {
        justBounced = true;
        bounceSpeed = Math.abs(this.prevVy);
      }

      // Circular rug perimeter containment wall
      const r = Math.hypot(x, z);
      if (r > this.maxRugRadius && r > 0.0001) {
        const nx = x / r;
        const nz = z / r;
        x = nx * this.maxRugRadius;
        z = nz * this.maxRugRadius;
        const dot = vx * nx + vz * nz;
        if (dot > 0) {
          vx -= 1.72 * dot * nx;
          vz -= 1.72 * dot * nz;
        }
        this.ballBody.setTranslation({ x, y, z }, true);
        this.ballBody.setLinvel({ x: vx, y: vy, z: vz }, true);
      }

      // Floor damping / resting snap
      if (y <= this.restingCenterY + 0.002 && Math.abs(vy) < 0.08) {
        const rollDamp = Math.exp(-1.5 * safeDt);
        vx *= rollDamp;
        vz *= rollDamp;
        this.ballBody.setLinvel({ x: vx, y: vy, z: vz }, true);
      }

      this.pos.set(x, y, z);
      this.vel.set(vx, vy, vz);
      this.quat.set(rot.x, rot.y, rot.z, rot.w).normalize();
      this.prevVy = vy;

      const speedSq = vx * vx + vy * vy + vz * vz;
      if (y <= this.restingCenterY + 0.003 && speedSq < 0.008) {
        this.active = false;
        this.vel.set(0, 0, 0);
        this.pos.y = this.restingCenterY;
        this.ballBody.setTranslation(
          { x: this.pos.x, y: this.restingCenterY, z: this.pos.z },
          false
        );
        this.ballBody.setLinvel({ x: 0, y: 0, z: 0 }, false);
        this.ballBody.setAngvel({ x: 0, y: 0, z: 0 }, false);
        this.ballBody.sleep();
      }
    } else {
      // Smooth kinematic fallback before WASM completes loading
      this.vel.y -= 9.81 * safeDt;
      this.pos.addScaledVector(this.vel, safeDt);

      if (this.pos.y <= this.restingCenterY) {
        this.pos.y = this.restingCenterY;
        if (Math.abs(this.vel.y) > 0.55) {
          justBounced = true;
          bounceSpeed = Math.abs(this.vel.y);
          this.vel.y = -this.vel.y * this.restitution;
        } else {
          this.vel.y = 0;
        }
        const damp = Math.exp(-2.1 * safeDt);
        this.vel.x *= damp;
        this.vel.z *= damp;
      }

      const r = Math.hypot(this.pos.x, this.pos.z);
      if (r > this.maxRugRadius && r > 0.0001) {
        const nx = this.pos.x / r;
        const nz = this.pos.z / r;
        this.pos.x = nx * this.maxRugRadius;
        this.pos.z = nz * this.maxRugRadius;
        const dot = this.vel.x * nx + this.vel.z * nz;
        if (dot > 0) {
          this.vel.x -= 1.72 * dot * nx;
          this.vel.z -= 1.72 * dot * nz;
        }
      }

      // Spin quaternion smoothly (zero GC allocations)
      const spinX = this.vel.z * safeDt * 12;
      const spinZ = -this.vel.x * safeDt * 12;
      _kinematicEuler.set(spinX, 0, spinZ);
      _kinematicDq.setFromEuler(_kinematicEuler);
      this.quat.premultiply(_kinematicDq).normalize();

      if (
        this.pos.y <= this.restingCenterY + 0.002 &&
        this.vel.lengthSq() < 0.008
      ) {
        this.active = false;
        this.vel.set(0, 0, 0);
      }
    }

    return {
      x: this.pos.x,
      y: this.pos.y,
      z: this.pos.z,
      qx: this.quat.x,
      qy: this.quat.y,
      qz: this.quat.z,
      qw: this.quat.w,
      active: this.active,
      justBounced,
      bounceSpeed,
    };
  }

  public dispose(): void {
    this.disposed = true;
    this.active = false;
    if (this.world) {
      this.world.free();
      this.world = null;
    }
    this.ballBody = null;
    this.initialized = false;
  }
}
