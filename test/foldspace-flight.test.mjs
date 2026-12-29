import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from '../public/foldspace/vendor/three.module.min.js';
import {Flight} from '../public/foldspace/flight.js';

function pilot(){
 const camera=new PerspectiveCamera();
 camera.position.set(0,30,0);
 const flight=new Flight();
 flight.enter(camera);
 return {camera,flight};
}
function fly(keys,fps=60){
 const {camera,flight}=pilot();
 keys.forEach(k=>flight.keys.add(k));
 for(let i=0;i<fps;i++)flight.step(camera,1/fps);
 return camera.position.sub(new Vector3(0,30,0));
}
test('flight starts at the exact tour pose and follows the viewing direction',()=>{
 const {camera,flight}=pilot();
 camera.rotation.set(.5,.9,.6,'YXZ');
 const initial=camera.clone();
 flight.enter(camera);
 flight.step(camera,0);
 assert.ok(camera.quaternion.angleTo(initial.quaternion)<1e-6);
 assert.ok(camera.position.equals(initial.position));
 flight.keys.add('KeyW');
 flight.step(camera,.1);
 const motion=camera.position.clone().sub(initial.position).normalize();
 assert.ok(motion.dot(initial.getWorldDirection(new Vector3()))>.99999);
});
test('WASD, independent lift, normalized diagonals and speed boost',()=>{
 const w=fly(['KeyW']),d=fly(['KeyD']),up=fly(['KeyE']);
 assert.ok(w.z<-10&&d.x>10&&up.y>10);
 assert.ok(w.clone().add(fly(['KeyS'])).length()<1e-6);
 assert.ok(d.clone().add(fly(['KeyA'])).length()<1e-6);
 assert.ok(up.clone().add(fly(['KeyQ'])).length()<1e-6);
 assert.ok(Math.abs(w.length()-fly(['KeyW','KeyD']).length())<1e-6);
 assert.ok(fly(['KeyW','ShiftLeft']).length()>w.length()*2);
 assert.ok(w.distanceTo(fly(['KeyW'],15))<1e-6);
});
test('look can turn all the way around and losing focus stops the camera',()=>{
 const {camera,flight}=pilot();
 flight.look(Math.PI/.004,0,1);
 flight.keys.add('KeyW');
 flight.step(camera,.08);
 assert.ok(camera.position.z>0);
 flight.stop();
 const before=camera.position.clone();
 flight.step(camera,.1);
 assert.ok(camera.position.equals(before));
 flight.look(0,10000,1);
 assert.ok(flight.rotation.x>-Math.PI/2);
});
