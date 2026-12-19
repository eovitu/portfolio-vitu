import { useEffect, useRef } from 'react';
import {
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from 'three';

const frag = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2 uRes;
uniform vec2 uMouse;
uniform float uScroll;
varying vec2 vUv;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for(int i=0;i<5;i++){ v += a*noise(p); p *= 2.02; a *= 0.5; }
  return v;
}

void main(){
  vec2 uv = vUv;
  vec2 p = (uv - 0.5) * vec2(uRes.x/uRes.y, 1.0) * 2.2;
  vec2 m = (uMouse - 0.5) * vec2(uRes.x/uRes.y, 1.0) * 2.2;
  float t = uTime * 0.08;

  // tinta líquida: domain warping em duas camadas
  vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2,1.3) - t));
  float d = length(p - m);
  q += 0.35 * exp(-d*d*1.6) * normalize(p - m + 0.001);
  vec2 r = vec2(fbm(p + 3.0*q + vec2(1.7,9.2) + t*1.3), fbm(p + 3.0*q + vec2(8.3,2.8) - t));
  float f = fbm(p + 3.5*r + uScroll*1.5);

  // bandas metálicas
  float bands = sin(f*18.0 + uTime*0.4) * 0.5 + 0.5;
  bands = smoothstep(0.82, 1.0, bands);

  vec3 ink = vec3(0.039, 0.035, 0.031);
  vec3 bone = vec3(0.937, 0.910, 0.863);
  vec3 signal = vec3(1.0, 0.29, 0.11);

  vec3 col = mix(ink, vec3(0.11,0.09,0.08), f*1.2);
  col = mix(col, signal, smoothstep(0.55, 0.85, length(r)) * 0.85);
  col += bone * bands * 0.22 * smoothstep(0.3, 0.9, f);

  // vinheta
  float vig = smoothstep(1.6, 0.2, length(uv-0.5)*1.8);
  col *= mix(0.35, 1.0, vig);
  col = mix(col, ink, clamp(uScroll*1.2, 0.0, 0.85));

  gl_FragColor = vec4(col, 1.0);
}
`;

const vert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position, 1.0); }
`;

export default function HeroCanvas() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    } catch {
      el.classList.add('hero__canvas--fallback');
      return;
    }
    const mobile = window.innerWidth < 768;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1 : 1.5) * (mobile ? 0.6 : 0.75));
    el.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const uniforms = {
      uTime: { value: 0 },
      uRes: { value: new Vector2(1, 1) },
      uMouse: { value: new Vector2(0.5, 0.5) },
      uScroll: { value: 0 },
    };
    const mesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms }));
    scene.add(mesh);

    const target = new Vector2(0.5, 0.5);
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      renderer.setSize(w, h, false);
      uniforms.uRes.value.set(w, h);
    };
    const move = (e: PointerEvent) => target.set(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight);
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', move);

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const start = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      uniforms.uTime.value = still ? 12 : (performance.now() - start) / 1000;
      uniforms.uMouse.value.lerp(target, 0.05);
      uniforms.uScroll.value = Math.min(1, window.scrollY / window.innerHeight);
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move);
      mesh.geometry.dispose();
      (mesh.material as ShaderMaterial).dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className="hero__canvas" ref={host} aria-hidden="true" />;
}
