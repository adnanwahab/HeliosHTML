// Local modules are copied from the project's pinned Three.js package at build time.
import {
  WebGPURenderer, Scene, OrthographicCamera, DataTexture, RepeatWrapping,
  LinearMipmapLinearFilter, LinearFilter, SphereGeometry, MeshBasicNodeMaterial,
  InstancedMesh, InstancedBufferAttribute, Mesh, Color, Object3D, TSL
} from './three.webgpu.min.js';

const {vec3, float, normalView, texture, mix, smoothstep, uv, pow, uniform, attribute} = TSL;

function planetMaterial(atlas, accent, population) {
  const mat = new MeshBasicNodeMaterial();
  const sample = texture(atlas, uv());
  const n = normalView.normalize();
  const sun = n.dot(vec3(-.68, .68, .27));
  const h = sample.r, clouds = sample.g, ridge = sample.a;
  const land = smoothstep(.493, .507, h);
  const coast = pow(h.mul(2).clamp(), 6);
  const ice = smoothstep(.78,.98,h).mul(.76);
  const ground = mix(accent.mul(ridge.mul(.7).add(.24)).add(vec3(.032,.033,.02)), vec3(.82,.91,.92), ice);
  const sea = accent.mul(vec3(.16,.46,.85)).mul(coast.mul(.68).add(.18)).add(vec3(.001,.009,.042));
  const surface = mix(sea, ground, land);
  const light = pow(sun.max(.0001), .91).mul(1.22).add(.012);
  const albedo = mix(surface, vec3(.9,.97,1), clouds.mul(.87));
  const spec = pow(n.dot(vec3(-.429,.429,.795)).max(0), 55).mul(.36).mul(land.oneMinus());
  const night = smoothstep(-.15,.25,sun).oneMinus();
  const cities = pow(sample.b,1.82).mul(vec3(2.85,1.42,.4)).mul(night).mul(population);
  const fresnel = float(1).sub(n.z.clamp());
  const atmosphere = accent.mul(pow(fresnel,2.3)).mul(sun.add(.6).max(.14)).mul(1.6)
    .add(vec3(.66,.86,1).mul(pow(fresnel,8)).mul(sun.add(.6).max(.14)).mul(2));
  mat.colorNode = albedo.mul(light).add(spec).add(cities).add(atmosphere).add(vec3(.0006,.0014,.006));
  return mat;
}

export async function makeRenderer(canvas, source, count) {
  // Three selects its WebGL 2 backend when WebGPU is unavailable.
  const renderer = new WebGPURenderer({canvas, alpha:true, antialias:true});
  await renderer.init();
  renderer.setClearColor(0,0);
  const scene = new Scene(), camera = new OrthographicCamera(0,1,1,0,.1,5000);
  camera.position.z = 2500;
  const map = new DataTexture(source.data, source.width, source.height);
  map.flipY = true;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.wrapS = RepeatWrapping;
  map.needsUpdate = true;
  const tint = uniform(new Color()), lights = uniform(1);
  const focus = new Mesh(new SphereGeometry(1,104,72),planetMaterial(map,tint,lights));
  const geometry = new SphereGeometry(1,28,18);
  const hues = new InstancedBufferAttribute(new Float32Array(3*(count-1)),3);
  geometry.setAttribute('hue',hues);
  const moons = new InstancedMesh(geometry,planetMaterial(map,attribute('hue','vec3'),float(1)),count-1);
  moons.frustumCulled = false;
  scene.add(moons,focus);
  const ghost = new Object3D(), color = new Color();
  let oldKey;
  return {
    backend: renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2',
    resize(w,h,dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w,h,false);
      camera.right = w; camera.top = h;
      camera.updateProjectionMatrix();
    },
    draw(points, time, key) {
      const p = points[0];
      focus.position.set(p.x,camera.top-p.y,400);
      focus.rotation.set(.08,p.turn*2*Math.PI + time*.031,-.22);
      focus.scale.setScalar(p.r);
      tint.value.set(p.color);
      lights.value = p.lights;
      if (key !== oldKey) {
        for(let i=1;i<points.length;i++) {
          const m = points[i];
          ghost.position.set(m.x,camera.top-m.y,m.r);
          ghost.scale.setScalar(m.r);
          ghost.rotation.set(Math.sin(m.id*32)*1.2,m.turn*2*Math.PI,1.3*Math.sin(m.id));
          ghost.updateMatrix();
          moons.setMatrixAt(i-1,ghost.matrix);
          color.set(m.color);
          hues.setXYZ(i-1,color.r,color.g,color.b);
        }
        moons.instanceMatrix.needsUpdate = hues.needsUpdate = true;
        oldKey = key;
      }
      renderer.render(scene,camera);
    }
  };
}
