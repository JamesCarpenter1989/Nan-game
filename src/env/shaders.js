// GLSL for env.js (sky dome, stars, mist billboards / light shafts).

export const SKY_VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = p.xyww; // on the far plane: drawn after opaque geometry, only where the sky shows
}`;

export const SKY_FRAG = /* glsl */`
uniform vec3 uTop, uHor, uFog, uSunDir, uSunCol, uMoonDir, uCloudLit, uCloudShade;
uniform float uSunVis, uNight, uMist, uEnv;
uniform vec2 uWind, uCover;
uniform sampler2D uNoise;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float e = asin(clamp(d.y, -1.0, 1.0)) * 0.63662; // -1..1 elevation
  // gradient: zenith -> upper sky -> horizon glow -> fog-coloured horizon line -> dim ground
  vec3 col = mix(uHor, mix(uTop, uHor, 0.3), smoothstep(0.03, 0.3, e));
  col = mix(col, uTop, smoothstep(0.3, 0.85, e));
  col = mix(vec3(dot(col, vec3(0.3, 0.55, 0.15))), col, 1.22); // ACES washes skies out: pre-saturate
  col = mix(col, uFog, uMist * (0.62 - 0.3 * smoothstep(0.0, 0.8, e))); // mist veils the whole sky
  float hz = smoothstep(0.075 + uMist * 0.22, -0.045, e);
  col = mix(col, uFog, hz);
  col = mix(col, uFog * 0.6, smoothstep(-0.06, -1.0, e));

  float sd = max(dot(d, uSunDir), 0.0);
  float above = smoothstep(-0.03, 0.02, d.y);

  // clouds: two scrolling noise layers projected on a plane overhead
  float cAlpha = 0.0;
  if (d.y > 0.005) {
    vec2 p = d.xz / (d.y + 0.16);
    float n1 = texture2D(uNoise, p * 0.26 + uWind).r;
    float n2 = texture2D(uNoise, p * 0.83 - uWind * 1.9 + 0.37).g;
    float dens = (n1 * 0.72 + n2 * 0.28 - 0.5) * 1.7 + 0.5;
    float c = smoothstep(uCover.x, uCover.x + 0.2, dens);
    // cheap self-shadowing: compare density a step towards the sun
    float n1s = texture2D(uNoise, p * 0.26 + uWind + uSunDir.xz * 0.03).r;
    float lit = clamp(0.6 + (n1 - n1s) * 4.5, 0.0, 1.0);
    lit = mix(lit, 1.0, (1.0 - c) * 0.6); // thin edges glow
    vec3 cc = mix(uCloudShade, uCloudLit, lit);
    cc += uSunCol * (pow(sd, 10.0) * 0.55 + pow(sd, 60.0) * 0.9) * (1.0 - c * 0.6) * uSunVis * above;
    cAlpha = c * smoothstep(0.005, 0.2, d.y) * uCover.y * (1.0 - uMist * 0.35);
    col = mix(col, cc, cAlpha);
  }

  // sun: disc + tight halo + wide warm glow
  float disc = smoothstep(0.99978, 0.99986, sd);
  float clear = 1.0 - cAlpha * 0.85;
  vec3 sunL = uSunCol * (disc * mix(7.0, 2.0, uEnv) + pow(sd, 900.0) * 1.4 + pow(sd, 60.0) * 0.4 + pow(sd, 7.0) * 0.2);
  col += sunL * uSunVis * above * clear;
  // the low sun burning through the mist
  col += uSunCol * uMist * uSunVis * (pow(sd, 2.0) * 0.22 + pow(sd, 8.0) * 0.4 + pow(sd, 50.0) * 0.6) * smoothstep(-0.2, 0.05, d.y);
  // horizon glow that survives after the sun has set
  col += uSunCol * pow(sd, 3.0) * 0.1 * (1.0 - uSunVis * 0.5) * smoothstep(0.35, 0.0, abs(e)) * (1.0 - uNight);

  // moon
  if (uNight > 0.3) {
    float md = max(dot(d, uMoonDir), 0.0);
    float mdisc = smoothstep(0.99986, 0.99991, md);
    float mott = 0.78 + 0.3 * texture2D(uNoise, d.xy * 14.0).r;
    float mk = smoothstep(0.3, 0.8, uNight) * clear * (1.0 - uMist * 0.4);
    col += vec3(0.86, 0.9, 1.0) * (mdisc * mott * mix(1.5, 0.8, uEnv) + pow(md, 900.0) * 0.22 + pow(md, 40.0) * 0.035) * mk;
  }

  if (uEnv < 0.5) col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.008; // de-band
  gl_FragColor = vec4(max(col, 0.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const STAR_VERT = /* glsl */`
attribute vec2 aS;
uniform float uTime, uPx, uOp;
varying float vA;
void main() {
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = p.xyww;
  float tw = 0.78 + 0.22 * sin(uTime * (1.2 + aS.y * 2.4) + aS.y * 40.0);
  gl_PointSize = aS.x * uPx;
  vA = uOp * tw * (0.35 + 0.65 * aS.y) * smoothstep(0.02, 0.3, position.y) * min(1.0, aS.x * 0.6);
}`;

export const STAR_FRAG = /* glsl */`
varying float vA;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(vec3(0.95, 0.96, 1.0) * vA * (1.0 - smoothstep(0.3, 1.0, r)), 1.0);
}`;

export const MIST_VERT = /* glsl */`
attribute vec3 iC;
attribute vec4 iS; // width, height, kind (0 near, 1 far, 2 shaft), seed
uniform vec3 uFocus, uSun;
uniform float uTime;
uniform vec2 uR;
varying vec2 vUv;
varying vec3 vP; // fade, kind, seed
varying vec3 vW;
void main() {
  float kind = iS.z, fade = 1.0;
  vec3 c = iC, wp;
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  if (kind < 0.5) {
    c.x += uTime * 0.5; c.z += uTime * 0.12;
    vec2 rel = mod(c.xz - uFocus.xz + uR.x, 2.0 * uR.x) - uR.x;
    c.xz = uFocus.xz + rel;
    fade = (1.0 - smoothstep(0.7 * uR.x, uR.x, length(rel))) * smoothstep(14.0, 55.0, distance(c, cameraPosition));
    wp = c + right * position.x * iS.x * 0.5 + vec3(0.0, position.y * iS.y * 0.5, 0.0);
  } else if (kind < 1.5) {
    c.xz += uFocus.xz;
    wp = c + right * position.x * iS.x * 0.5 + vec3(0.0, position.y * iS.y * 0.5, 0.0);
  } else {
    vec2 rel = mod(c.xz - uFocus.xz + uR.y, 2.0 * uR.y) - uR.y;
    c.xz = uFocus.xz + rel;
    fade = (1.0 - smoothstep(0.65 * uR.y, uR.y, length(rel))) * smoothstep(6.0, 22.0, distance(c, cameraPosition));
    vec3 side = normalize(cross(uSun, cameraPosition - c));
    wp = c + uSun * (position.y * 0.5 + 0.5) * iS.y + side * position.x * iS.x * 0.5;
  }
  vUv = position.xy; vP = vec3(fade, kind, iS.w); vW = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

export const MIST_FRAG = /* glsl */`
uniform vec3 uCol, uSunCol, uSun;
uniform float uOpNear, uOpFar, uGlow, uShaft;
uniform sampler2D uNoise;
varying vec2 vUv;
varying vec3 vP;
varying vec3 vW;
void main() {
  vec3 col; float a, cover;
  if (vP.y < 1.5) {
    float r = length(vUv);
    a = 1.0 - smoothstep(0.0, 1.0, r); a *= a * (3.0 - 2.0 * a);
    float n = texture2D(uNoise, vUv * vec2(0.42, 0.16) + vP.z * 7.3).r;
    a *= 0.45 + 1.1 * n;
    a *= vP.x * (vP.y < 0.5 ? uOpNear : uOpFar);
    vec2 v = normalize(vW.xz - cameraPosition.xz), s = normalize(uSun.xz + 1e-4);
    float g = pow(max(dot(v, s), 0.0), 3.0) * 0.8 + 0.2;
    col = uCol + uSunCol * uGlow * g * 0.55;
    cover = a;
  } else {
    float x = 1.0 - abs(vUv.x);
    a = x * x * smoothstep(-1.0, -0.55, vUv.y) * smoothstep(1.0, 0.1, vUv.y) * vP.x * uShaft;
    a *= 0.6 + 0.8 * texture2D(uNoise, vec2(vP.z * 3.1, vUv.y * 0.1)).g;
    col = uSunCol; cover = 0.0; // additive
  }
  if (a < 0.003) discard;
  #ifdef TONE_MAPPING
    col = toneMapping(col);
  #endif
  col = linearToOutputTexel(vec4(col, 1.0)).rgb;
  gl_FragColor = vec4(col * a, cover);
}`;
