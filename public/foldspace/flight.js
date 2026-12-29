import {Vector3,Euler,MathUtils} from './vendor/three.module.min.js';

export const flightKeys = ['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE'];

// A world-space camera, independent of the tour clock and the city's deformation.
export class Flight {
  position = new Vector3();
  rotation = new Euler(0,0,0,'YXZ');
  velocity = new Vector3();
  target = new Vector3();
  keys = new Set();
  stick = {x:0, y:0};
  lift = 0;
  active = false;

  enter(camera){
    this.position.copy(camera.position);
    this.rotation.setFromQuaternion(camera.quaternion,'YXZ');
    this.active = true;
    this.stop();
  }
  stop(){
    this.keys.clear();
    this.velocity.set(0,0,0);
    this.stick.x=this.stick.y=this.lift=0;
  }
  home(){
    this.stop();
    this.position.set(-9,22,61);
    this.rotation.set(-.095,-.29,0,'YXZ');
  }
  look(dx,dy,zoom){
    const r=this.rotation;
    r.y -= dx*.004/zoom;
    r.x = MathUtils.clamp(r.x-dy*.004/zoom,-1.55,1.55);
  }
  step(camera,seconds){
    const dt=MathUtils.clamp(seconds,0,.1);
    const k=this.keys, r=this.rotation;
    const forward=k.has('KeyW')-k.has('KeyS')-this.stick.y;
    const right=k.has('KeyD')-k.has('KeyA')+this.stick.x;
    const up=k.has('KeyE')-k.has('KeyQ')+this.lift;
    const cos=Math.cos(r.y),sin=Math.sin(r.y),horizontal=Math.cos(r.x)*forward;
    // Pitch affects forward flight. Strafing stays level and lift uses world up.
    this.target.set(right*cos-horizontal*sin,up+Math.sin(r.x)*forward,-right*sin-horizontal*cos);
    const fast=k.has('ShiftLeft')||k.has('ShiftRight');
    this.target.clampLength(0,1).multiplyScalar(fast?43:15);
    const moving=this.target.lengthSq()>0||this.velocity.lengthSq()>.0001||Math.abs(r.z)>.0001;
    if(moving){
      const decay=Math.exp(-12*dt);
      // Integrate exponential easing exactly so a slow frame travels the same distance.
      this.position.addScaledVector(this.velocity,(1-decay)/12)
        .addScaledVector(this.target,dt-(1-decay)/12);
      this.velocity.lerp(this.target,1-decay);
      const p=this.position;
      p.x=MathUtils.clamp(p.x,-125,230);
      p.y=MathUtils.clamp(p.y,.6,205);
      p.z=MathUtils.clamp(p.z,-155,135);
      r.z*=Math.exp(-6*dt);
    }else this.velocity.set(0,0,0);
    camera.position.copy(this.position);
    camera.quaternion.setFromEuler(r);
    return moving;
  }
}
