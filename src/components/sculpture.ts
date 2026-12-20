import {
  BufferGeometry, Float32BufferAttribute, Mesh, OrthographicCamera,
  Scene, ShaderMaterial, TextureLoader, Vector3, WebGLRenderer,
} from 'three';

// A closed trefoil. The moving frame locks the flutes to the strand as it turns.
function strand(t: number) {
  const r = 1.12 + 0.51 * Math.cos(3 * t);
  return new Vector3(r * Math.cos(2 * t), r * Math.sin(2 * t), 0.63 * Math.sin(3 * t));
}

function cast() {
  const geometry = new BufferGeometry();
  const vertices = [], indices = [], shade = [], uv = [];
  const sections = 360, sides = 96, tau = Math.PI * 2;
  const samples = Array.from({ length: 48 }, (_, i) => strand(tau * i / 48));
  const z = new Vector3(0, 0, 1);
  for (let i = 0; i <= sections; i++) {
    const t = i * tau / sections;
    const p = strand(t);
    const tangent = strand(t + 0.001).sub(strand(t - 0.001)).normalize();
    const x = tangent.clone().cross(z).normalize();
    const y = x.clone().cross(tangent);
    for (let j = 0; j <= sides; j++) {
      const a = j * tau / sides;
      const normal = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a));
      const radius = 0.405 + 0.073 * Math.sin(3 * t + 1.6) + 0.026 * Math.cos(2 * a + 6 * t);
      const point = p.clone().addScaledVector(normal, radius);
      vertices.push(...point.toArray());
      uv.push(i / sections, j / sides);
      // Estimate occlusion by the other two lobes once, outside the render loop.
      let occlusion = 0;
      const delta = new Vector3();
      for (const sample of samples) {
        delta.subVectors(sample, point);
        const d2 = delta.lengthSq();
        occlusion += Math.max(0, normal.dot(delta) + 0.1) / (d2 * Math.sqrt(d2) + 0.02);
      }
      shade.push(Math.exp(-0.113 * occlusion));
      if (i < sections && j < sides) {
        const v = i * (sides + 1) + j;
        indices.push(v, v + sides + 1, v + 1, v + 1, v + sides + 1, v + sides + 2);
      }
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('shade', new Float32BufferAttribute(shade, 1));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // The duplicated UV edges share a single surface normal.
  const n = geometry.getAttribute('normal');
  function weld(a: number, b: number) {
    const v = new Vector3().fromBufferAttribute(n, a).add(new Vector3().fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  for (let j = 0; j <= sides; j++) weld(j, sections * (sides + 1) + j);
  for (let i = 0; i <= sections; i++) weld(i * (sides + 1), i * (sides + 1) + sides);
  return geometry;
}

const vertexShader = `
  attribute float shade;
  varying vec3 N, P;
  varying float ao;
  varying vec2 coord;
  void main(){
    coord = uv;
    ao = shade;
    N = normalMatrix * normal;
    vec4 v = modelViewMatrix * vec4(position, 1.);
    P = v.xyz;
    gl_Position = projectionMatrix * v;
  }
`;

// Studio strip lights, landscape reflections and anti-aliased turned grooves.
const fragmentShader = `
  varying vec3 N, P;
  varying vec2 coord;
  varying float ao;
  uniform sampler2D landscape;
  uniform vec3 finish;
  float softbox(float d, float w, float s) {
    return 1. - smoothstep(w, w+s, abs(d));
  }
  void main() {
    vec3 n = normalize(N);
    vec3 across = normalize(dFdx(P)*dFdy(coord.x)-dFdy(P)*dFdx(coord.x));
    float phase = coord.y*56. + coord.x*6.;
    float visible = 1. - smoothstep(.12,.54,fwidth(phase));
    float groove = .5 + .5*cos(6.283185*phase);
    float k = pow(groove,4.) * visible;
    n = normalize(n + across * (.12 + .15*groove)*sin(6.283185*phase)*visible);
    vec3 eye = normalize(vec3(P.xy*.046,-1.));
    vec3 r = reflect(eye,n);
    float fresnel = pow(1.-max(dot(-eye,n),0.),4.);
    float sky = smoothstep(-.12,.4,r.y);
    float u = .5 + atan(r.x,r.z)*.159155;
    vec3 view = texture2D(landscape, vec2(1.-abs(u*2.-1.),clamp(.29 + .65*r.y,.02,.98))).rgb;
    float rim = softbox(r.y+.28*r.x-.36,.024,.033);
    float strip = softbox(r.x-.26*r.z+.13*r.y,.07,.08)*smoothstep(-.56,.25,r.y);
    float window = softbox(r.y-.3*r.x+.55,.12,.06);
    float l = .045 + .79*sky + .28*window + .3*softbox(r.y-.89,.07,.13);
    l *= 1.-.94*softbox(r.y+.28*r.x-.57,.045,.09);
    l *= 1.-.88*softbox(r.x-.24*r.y+.64,.09,.08);
    vec3 env = l*mix(vec3(.7,.79,.9),vec3(1.,.98,.955),sky);
    env += (.07+.19*window)*view;
    env += pow(view,vec3(3.))*.44*softbox(r.y+.21,.14,.14);
    vec3 metal = finish.x*env + finish.y*env*vec3(1.28,.62,.29) + finish.z*(env*.26+vec3(.018,.024,.03));
    metal += (strip*.68 + rim*.73 + pow(max(0.,dot(r,normalize(vec3(-.64,.72,.33)))),60.)*.87) * mix(vec3(1), vec3(1,.78,.6),finish.y);
    metal = mix(metal, vec3(.93,.9,.84), .55*fresnel);
    metal *= mix(1., .62,k) * (.16 + .84*ao);
    gl_FragColor = vec4(metal,1.);
  }
`;

export function mountSculpture(canvas: HTMLCanvasElement, hero: HTMLElement, mirror: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const water = mirror.getContext('2d');
  // Mirror the lower part of the actual frame in narrow ripples on the lake.
  function reflect(clock: number) {
    if (!water) return;
    const { width, height } = mirror;
    const pixel = canvas.width / width;
    water.clearRect(0, 0, width, height);
    for (let y = 0; y < height; y += 2) {
      const wave = Math.sin(y * 4.1 + clock * 2.8) + .6 * Math.sin(2.3 * y - clock * 3.1);
      const offset = 1 + .024*y;
      const sample = (width*.935 - y*1.35 + wave*offset) * pixel;
      water.drawImage(canvas, 0, sample, canvas.width, pixel*3, wave*offset*1.6, y, width, 2);
    }
  }
  const scene = new Scene();
  const camera = new OrthographicCamera(-2.35, 2.35, 2.35, -2.35, .01, 24);
  camera.position.z = 8;
  const landscape = new TextureLoader().load('/artist/reflection.webp', () => { dirty = true; wake(); });
  const finish = new Vector3(1, 0, 0);
  const target = finish.clone();
  const geometry = cast();
  const material = new ShaderMaterial({ vertexShader, fragmentShader,
    uniforms: { landscape: { value: landscape }, finish: { value: finish } },
  });
  const mesh = new Mesh(geometry, material);
  scene.add(mesh);
  const abort = new AbortController();
  const { signal } = abort;
  let x = 0, y = 0, angle = 0, start = 0, drag = false;
  let last = 0, time = 0, frame = 0, visible = false, dirty = true, paused = false;
  const size = new ResizeObserver(() => {
    const side = Math.min(Math.ceil(canvas.clientWidth * Math.min(2, window.devicePixelRatio)), 1440);
    renderer.setSize(side, side, false);
    dirty = true;
    wake();
  });
  size.observe(canvas);
  function draw(now: number) {
    if (!visible || document.hidden) return;
    const elapsed = Math.min(50, now - last);
    const moving = !paused || drag || finish.distanceToSquared(target) > 0.00001;
    if (dirty || (moving && elapsed >= 1000 / 45)) {
      if (!paused) time += elapsed * .00055;
      last = now;
      const scroll = paused ? 0 : Math.min(1, Math.max(0,-hero.getBoundingClientRect().top / hero.offsetHeight));
      finish.lerp(target, .16);
      const speed = dirty ? 1 : .105;
      const tilt = paused ? 0 : y*.22;
      mesh.rotation.x += (0.42 + .21*Math.sin(time) + tilt + scroll*1.4 - mesh.rotation.x)*speed;
      mesh.rotation.y += (0.16 + .29*Math.sin(time*.62) + (paused ? 0 : x*.37) + angle + scroll*1.15 - mesh.rotation.y)*speed;
      mesh.rotation.z = -0.40 + .14*Math.cos(time*.86) + scroll*.46;
      mesh.position.set(-.1, .06*Math.sin(time*1.8), 0);
      mesh.scale.setScalar(1.04 - scroll*.095);
      if (renderer.getContext().isContextLost()) return;
      renderer.render(scene, camera);
      reflect(time);
      canvas.dataset.ready = 'true';
      dirty = false;
    }
    if (moving || dirty) frame = requestAnimationFrame(draw);
  }
  function wake() {
    cancelAnimationFrame(frame);
    if (!document.hidden && visible) frame = requestAnimationFrame(draw);
  }
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); });
  observer.observe(hero);
  document.addEventListener('visibilitychange', wake, { signal });
  hero.addEventListener('pointermove', e => {
    if (drag) angle = start + e.clientX * .009;
    if (e.pointerType === 'mouse') {
      x = e.clientX / hero.clientWidth - .5;
      y = e.clientY / hero.clientHeight - .5;
    }
  }, { signal });
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = true;
    start = angle - e.clientX * .009;
    canvas.setPointerCapture(e.pointerId);
    wake();
  }, { signal });
  canvas.addEventListener('lostpointercapture', () => { drag = false; }, { signal });
  return {
    change(index: number, freeze: boolean) {
      target.set(+(index === 0), +(index === 1), +(index === 2));
      paused = freeze;
      dirty = true;
      wake();
    },
    dispose() {
      abort.abort();
      size.disconnect();
      observer.disconnect();
      cancelAnimationFrame(frame);
      geometry.dispose();
      material.dispose();
      landscape.dispose();
      renderer.dispose();
    },
  };
}
