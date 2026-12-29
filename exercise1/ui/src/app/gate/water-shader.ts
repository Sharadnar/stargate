/** Covers the canvas with one triangle and passes on positions where the water's edge is at 1. */
export const VERTEX_SHADER = `#version 300 es
out vec2 position;

void main() {
  position = vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1);
  gl_Position = vec4(position, 0, 1);
}`;

/**
 * Calculates the height of the water at each pixel, then lights it by its slope and curvature.
 *
 * Every part of the height is smooth, including at the center, where a plain sin(k * r) or
 * sin(m * angle) has a kink that lighting would show as a pinched dot.
 */
export const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 position;
out vec4 color;

uniform float time;      // Seconds, for the constant movement
uniform float sinceOpen; // Seconds since the gate opened, for the splash

// Rings spreading from the center
const float RING_STEEPNESS = 0.16;
const float RING_WAVENUMBER = 22.0; // 2 pi / wavelength
const float RING_DECAY = 1.2;

// Waves from four slowly circling points, which interfere with each other
const int SOURCES = 4;
const float SOURCE_STEEPNESS = 0.11;
const float SOURCE_WAVENUMBERS[SOURCES] = float[](11.3, 16.9, 23.7, 31.1);

// Three wide lobes turning around the center
const float LOBE_HEIGHT = 0.012;
const float LOBE_SPEED = 0.23;

// Noise, both as height and to bend the waves so their circles aren't perfect
const float NOISE_HEIGHT = 0.05;
const float NOISE_SCALE = 2.6;
const float NOISE_SPEED = 0.16;
const float BEND = 0.3;

const float WAVE_SPEED = 0.3;
const float FOCUS = 0.13; // How strongly the surface gathers light into bright lines
const vec3 LIGHT = normalize(vec3(-0.45, 0.65, 0.9));

// In deep water a wave's frequency follows from its length: long waves travel faster.
float frequency(float wavenumber) {
  return WAVE_SPEED * sqrt(wavenumber);
}

// Distance, rounded off near zero so that waves have no kink at their source
float distanceFrom(vec2 offset) {
  return sqrt(dot(offset, offset) + 0.004);
}

vec3 randomDirection(ivec3 cell) {
  uvec3 v = uvec3(cell) * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return vec3(v >> 8u) / 8388607.5 - 1.0;
}

// Perlin noise. Its fade curve has a smooth second derivative, which the curvature below needs.
float noise(vec3 p) {
  ivec3 cell = ivec3(floor(p));
  vec3 f = fract(p);
  vec3 fade = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float total = 0.0;
  for (int i = 0; i < 8; i++) {
    ivec3 corner = ivec3(i & 1, (i >> 1) & 1, i >> 2);
    vec3 weight = mix(1.0 - fade, fade, vec3(corner));
    total += weight.x * weight.y * weight.z
      * dot(randomDirection(cell + corner), f - vec3(corner));
  }
  return total;
}

// The splash when the gate opens: a bulge that rises, falls back past level and settles
float bulge(float r) {
  float rise = (1.0 - exp(-14.0 * sinceOpen)) * exp(-2.4 * sinceOpen) * cos(3.6 * sinceOpen);
  float width = 0.15 + 0.6 * (1.0 - exp(-4.0 * sinceOpen));
  return rise * exp(-r * r / (width * width));
}

// The wave it sends out to the ring
float shockwave(float r) {
  float behind = r - 0.75 * sinceOpen;
  return exp(-1.1 * sinceOpen) * exp(-behind * behind * 45.0) * cos(behind * 20.0);
}

float height(vec2 p, vec2 bend) {
  vec2 q = p + bend;

  float r = distanceFrom(q);
  float z = RING_STEEPNESS / RING_WAVENUMBER * exp(-RING_DECAY * r)
    * sin(RING_WAVENUMBER * r - frequency(RING_WAVENUMBER) * time);

  for (int i = 0; i < SOURCES; i++) {
    float n = float(i);
    float k = SOURCE_WAVENUMBERS[i];
    float angle = n * 2.4 + time * (0.05 + 0.013 * n) * (i % 2 == 0 ? 1.0 : -1.0);
    vec2 source = (0.45 + 0.13 * n) * vec2(cos(angle), sin(angle));
    z += SOURCE_STEEPNESS / k * sin(k * distanceFrom(q - source) - frequency(k) * time + n * 1.7);
  }

  // r^3 * sin(3 * angle + turn), written without the angle
  vec2 cube = vec2(p.x * p.x * p.x - 3.0 * p.x * p.y * p.y, 3.0 * p.x * p.x * p.y - p.y * p.y * p.y);
  float turn = LOBE_SPEED * time;
  z += LOBE_HEIGHT * dot(cube, vec2(sin(turn), cos(turn)));

  z += NOISE_HEIGHT * noise(vec3(p * NOISE_SCALE, time * NOISE_SPEED));
  float fromCenter = distanceFrom(p);
  z += 0.12 * bulge(fromCenter) + 0.03 * shockwave(fromCenter);

  // The water is held still where it meets the ring
  return z * (1.0 - smoothstep(0.8, 1.0, length(p)));
}

void main() {
  vec2 p = position;
  float r = length(p);
  vec3 bendAt = vec3(p * 1.7, time * 0.09);
  vec2 bend = BEND * vec2(noise(bendAt), noise(bendAt + 31.4));

  // Slope and curvature, from the heights around this point
  const float STEP = 0.012;
  float z = height(p, bend);
  float right = height(p + vec2(STEP, 0), bend);
  float left = height(p - vec2(STEP, 0), bend);
  float up = height(p + vec2(0, STEP), bend);
  float down = height(p - vec2(0, STEP), bend);
  vec2 slope = vec2(right - left, up - down) / (2.0 * STEP);

  float xx = right + left - 2.0 * z;
  float yy = up + down - 2.0 * z;
  float xy = 0.5 * (height(p + STEP, bend) + height(p - STEP, bend) - 2.0 * z - xx - yy);
  // How sharply the surface bends across the crest here, whichever way the crest runs
  float crest = (length(vec2(0.5 * (xx - yy), xy)) - 0.5 * (xx + yy)) / (STEP * STEP);

  // Dark in the middle, where the page's title is, and bright at the ring
  vec3 water = mix(vec3(0.06, 0.25, 0.39), vec3(0.10, 0.37, 0.57), smoothstep(0.0, 0.65, r));
  water = mix(water, vec3(0.25, 0.61, 0.82), smoothstep(0.55, 0.9, r));
  water = mix(water, vec3(0.71, 0.90, 0.99), smoothstep(0.86, 1.0, r));

  // Lit from behind: crests are brighter than troughs
  water *= 1.0 + clamp(z * 9.0, -0.35, 0.35);

  // Crests act as lenses, and light gathers into lines along them
  float focus = FOCUS * max(crest, 0.0);
  water += vec3(0.42, 0.54, 0.56) * 0.62 * focus * focus / (1.0 + focus * focus);

  // Reflections: a highlight facing the light, and more reflection where the surface tilts away
  vec3 normal = normalize(vec3(-slope, 1.0));
  vec3 halfway = normalize(LIGHT + vec3(0, 0, 1));
  float highlight = pow(max(dot(normal, halfway), 0.0), 90.0);
  float fresnel = pow(1.0 - normal.z, 2.0);
  water += vec3(0.75, 0.92, 1.0) * (0.12 * highlight + 4.0 * fresnel);

  water += vec3(0.45, 0.62, 0.66) * (max(bulge(r), 0.0) + 0.5 * max(shockwave(r), 0.0));
  color = vec4(water, 1);
}`;
