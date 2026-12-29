import { Directive, ElementRef, effect, inject, input } from '@angular/core';
import { FRAGMENT_SHADER, VERTEX_SHADER } from './water-shader';

/** More pixels than this per CSS pixel cost a lot and can't be seen on moving water. */
const SHARPEST_SCALE = 1.5;

/** Slow water looks the same at 30 frames a second as at 60, for half the work. */
const FRAME_MS = 1000 / 30;

/** Long enough for the splash to be over. */
const SETTLED_SECONDS = 10;

type DrawWater = (time: number, sinceOpen: number) => void;

/** Draws moving water on a canvas while the gate is open. Without WebGL the canvas stays clear. */
@Directive({ selector: 'canvas[appWater]' })
export class Water {
  readonly open = input.required<boolean>({ alias: 'appWater' });

  private readonly canvas: HTMLCanvasElement = inject(ElementRef).nativeElement;
  private draw?: DrawWater | null;

  constructor() {
    effect((onCleanup) => {
      if (!this.open()) return;
      if (this.draw === undefined) this.draw = createWater(this.canvas);
      const draw = this.draw;
      if (!draw) return;

      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        draw(0, SETTLED_SECONDS);
        return;
      }

      const openedAt = performance.now();
      let drawnAt = 0;
      let frame = 0;
      const animate = () => {
        const now = performance.now();
        // The margin is for screens whose refreshes come slightly early
        if (now - drawnAt > FRAME_MS - 4) {
          draw(now / 1000, (now - openedAt) / 1000);
          drawnAt = now;
        }
        frame = requestAnimationFrame(animate);
      };
      animate();
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }
}

function createWater(canvas: HTMLCanvasElement): DrawWater | null {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const shaders = gl.getAttachedShaders(program) ?? [];
    console.error('The water shader failed.', ...shaders.map((s) => gl.getShaderInfoLog(s)));
    return null;
  }
  gl.useProgram(program);

  const time = gl.getUniformLocation(program, 'time');
  const sinceOpen = gl.getUniformLocation(program, 'sinceOpen');

  return (seconds, secondsOpen) => {
    const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, SHARPEST_SCALE));
    if (canvas.width !== size) {
      canvas.width = canvas.height = size;
      gl.viewport(0, 0, size, size);
    }
    gl.uniform1f(time, seconds);
    gl.uniform1f(sinceOpen, secondsOpen);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
