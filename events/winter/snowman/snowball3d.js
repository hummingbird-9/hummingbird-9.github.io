(() => {
  'use strict';

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.info('Snowball shader error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function makeSphere(latBands, lonBands) {
    const pos = [];
    const norm = [];
    const uv = [];
    const idx = [];
    for (let y = 0; y <= latBands; y++) {
      const v = y / latBands;
      const theta = v * Math.PI;
      const sy = Math.cos(theta);
      const sr = Math.sin(theta);
      for (let x = 0; x <= lonBands; x++) {
        const u = x / lonBands;
        const phi = u * Math.PI * 2;
        const sx = Math.cos(phi) * sr;
        const sz = Math.sin(phi) * sr;
        pos.push(sx, sy, sz);
        norm.push(sx, sy, sz);
        uv.push(u, v);
      }
    }
    const row = lonBands + 1;
    for (let y = 0; y < latBands; y++) {
      for (let x = 0; x < lonBands; x++) {
        const a = y * row + x;
        const b = a + row;
        const c = b + 1;
        const d = a + 1;
        idx.push(a, b, d, b, c, d);
      }
    }
    return {
      pos: new Float32Array(pos),
      norm: new Float32Array(norm),
      uv: new Float32Array(uv),
      idx: new Uint16Array(idx)
    };
  }

  const VERTEX = [
    'attribute vec3 aPos;',
    'attribute vec3 aNorm;',
    'attribute vec2 aUv;',
    'uniform vec2 uRes;',
    'uniform vec2 uCenter;',
    'uniform float uRadius;',
    'uniform float uAngle;',
    'uniform float uSeed;',
    'varying vec3 vNorm;',
    'varying vec2 vUv;',
    'varying float vHigh;',
    'void main() {',
    '  float bump = 0.055 * sin(aPos.x * 4.7 + uSeed) * sin(aPos.y * 3.9 + uSeed * 1.7)',
    '    + 0.04 * sin(aPos.z * 5.3 + aPos.x * 2.9 + uSeed * 0.6)',
    '    + 0.025 * sin(aPos.y * 6.1 + aPos.z * 3.3 + uSeed * 2.3);',
    '  vec3 base = aPos * (1.0 + bump);',
    '  float c = cos(uAngle);',
    '  float s = sin(uAngle);',
    '  vec3 p = vec3(base.x * c - base.y * s, base.x * s + base.y * c, base.z);',
    '  vec3 n = normalize(vec3(aNorm.x * c - aNorm.y * s, aNorm.x * s + aNorm.y * c, aNorm.z));',
    '  vec2 screen = uCenter + p.xy * uRadius;',
    '  float clipX = screen.x / uRes.x * 2.0 - 1.0;',
    '  float clipY = 1.0 - screen.y / uRes.y * 2.0;',
    '  float depthScale = clamp(uRadius / 140.0, 0.12, 0.85);',
    '  gl_Position = vec4(clipX, clipY, -p.z * depthScale, 1.0);',
    '  vNorm = n;',
    '  vUv = aUv;',
    '  vHigh = clamp((0.5 + 0.5 * sin(aPos.y * 4.0 + aPos.x * 3.0 + uSeed)) * 1.0, 0.0, 1.0);',
    '}'
  ].join('\n');

  const FRAGMENT = [
    'precision mediump float;',
    'varying vec3 vNorm;',
    'varying vec2 vUv;',
    'varying float vHigh;',
    'void main() {',
    '  vec3 n = normalize(vNorm);',
    '  vec3 light = normalize(vec3(-0.38, 0.58, 0.72));',
    '  float diff = max(dot(n, light), 0.0);',
    '  float glow = max(dot(n, normalize(vec3(0.42, -0.4, 0.52))), 0.0);',
    '  float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.2);',
    '  vec2 cell = floor(vUv * vec2(34.0, 17.0));',
    '  float grain = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);',
    '  vec2 cell2 = floor(vUv * vec2(9.0, 5.0));',
    '  float clump = fract(sin(dot(cell2, vec2(39.346, 11.135))) * 24634.6345);',
    '  float shade = 0.76 + 0.28 * diff + 0.06 * glow + 0.07 * rim;',
    '  shade += (grain - 0.5) * 0.035 + (clump - 0.5) * 0.045 + (vHigh - 0.5) * 0.03;',
    '  shade = clamp(shade, 0.0, 1.03);',
    '  vec3 col = vec3(shade * 0.995, shade * 0.998, min(1.03, shade * 1.005));',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  window.HBSnowball3D = {
    create(canvas) {
      const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
      if (!gl) return null;
      const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
      if (!vs || !fs) return null;
      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.info('Snowball program error:', gl.getProgramInfoLog(program));
        return null;
      }
      const attrs = {
        pos: gl.getAttribLocation(program, 'aPos'),
        norm: gl.getAttribLocation(program, 'aNorm'),
        uv: gl.getAttribLocation(program, 'aUv')
      };
      const uniforms = {
        res: gl.getUniformLocation(program, 'uRes'),
        center: gl.getUniformLocation(program, 'uCenter'),
        radius: gl.getUniformLocation(program, 'uRadius'),
        angle: gl.getUniformLocation(program, 'uAngle'),
        seed: gl.getUniformLocation(program, 'uSeed')
      };
      const sphere = makeSphere(14, 20);
      const buffers = {
        pos: gl.createBuffer(),
        norm: gl.createBuffer(),
        uv: gl.createBuffer(),
        idx: gl.createBuffer()
      };
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers.pos);
      gl.bufferData(gl.ARRAY_BUFFER, sphere.pos, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers.norm);
      gl.bufferData(gl.ARRAY_BUFFER, sphere.norm, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers.uv);
      gl.bufferData(gl.ARRAY_BUFFER, sphere.uv, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.idx);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sphere.idx, gl.STATIC_DRAW);
      let width = 1;
      let height = 1;

      return {
        resize(cssWidth, cssHeight, dpr) {
          width = Math.max(1, cssWidth);
          height = Math.max(1, cssHeight);
          const ratio = Math.min(dpr || 1, 2);
          const pw = Math.max(1, Math.round(width * ratio));
          const ph = Math.max(1, Math.round(height * ratio));
          if (canvas.width !== pw || canvas.height !== ph) {
            canvas.width = pw;
            canvas.height = ph;
          }
          canvas.style.width = width + 'px';
          canvas.style.height = height + 'px';
        },
        render(balls) {
          if (!canvas.width || !canvas.height) return;
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          if (!balls || !balls.length) return;
          gl.enable(gl.DEPTH_TEST);
          gl.depthFunc(gl.LESS);
          gl.disable(gl.CULL_FACE);
          gl.useProgram(program);
          gl.uniform2f(uniforms.res, width, height);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffers.pos);
          gl.enableVertexAttribArray(attrs.pos);
          gl.vertexAttribPointer(attrs.pos, 3, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffers.norm);
          gl.enableVertexAttribArray(attrs.norm);
          gl.vertexAttribPointer(attrs.norm, 3, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffers.uv);
          gl.enableVertexAttribArray(attrs.uv);
          gl.vertexAttribPointer(attrs.uv, 2, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.idx);
          for (const ball of balls) {
            if (!(ball.r > 0.2)) continue;
            gl.uniform2f(uniforms.center, ball.x, ball.y);
            gl.uniform1f(uniforms.radius, ball.r);
            gl.uniform1f(uniforms.angle, ball.angle || 0);
            gl.uniform1f(uniforms.seed, ball.seed || 0);
            gl.drawElements(gl.TRIANGLES, sphere.idx.length, gl.UNSIGNED_SHORT, 0);
          }
        },
        dispose() {
          gl.deleteBuffer(buffers.pos);
          gl.deleteBuffer(buffers.norm);
          gl.deleteBuffer(buffers.uv);
          gl.deleteBuffer(buffers.idx);
          gl.deleteProgram(program);
          gl.deleteShader(vs);
          gl.deleteShader(fs);
        }
      };
    }
  };
})();
