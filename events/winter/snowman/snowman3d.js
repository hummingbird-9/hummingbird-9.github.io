(() => {
  'use strict';

  function decode(b64) {
    const raw = atob(b64);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes.buffer;
  }

  function mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }

  function translate(x, y, z) {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  }

  function scale(x, y, z) {
    return new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
  }

  function rotX(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
  }

  function rotY(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  }

  function rotZ(a) {
    const c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }

  function perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) / (near - far), -1,
      0, 0, (2 * far * near) / (near - far), 0
    ]);
  }

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.info('Snowman shader error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const VERTEX = [
    'attribute vec3 aPos;',
    'attribute vec3 aNorm;',
    'attribute vec2 aUv;',
    'uniform mat4 uModel;',
    'uniform mat4 uView;',
    'uniform mat4 uProj;',
    'uniform vec3 uLight;',
    'varying vec2 vUv;',
    'varying float vShade;',
    'void main() {',
    '  vec4 world = uModel * vec4(aPos, 1.0);',
    '  vec3 n = normalize(vec3(uModel * vec4(aNorm, 0.0)));',
    '  float diff = max(dot(n, normalize(uLight)), 0.0);',
    '  float back = max(dot(-n, normalize(uLight)), 0.0);',
    '  vShade = 0.84 + 0.24 * diff + 0.04 * back;',
    '  vUv = aUv;',
    '  gl_Position = uProj * uView * world;',
    '}'
  ].join('\n');

  const FRAGMENT = [
    'precision mediump float;',
    'varying vec2 vUv;',
    'varying float vShade;',
    'uniform sampler2D uTex;',
    'uniform float uWhiten;',
    'void main() {',
    '  vec4 c = texture2D(uTex, vUv);',
    '  if (c.a < 0.05) discard;',
    '  float mx = max(c.r, max(c.g, c.b));',
    '  float mn = min(c.r, min(c.g, c.b));',
    '  float sat = (mx - mn) / max(mx, 0.001);',
    '  float snow = smoothstep(0.48, 0.76, mx) * (1.0 - smoothstep(0.12, 0.34, sat));',
    '  vec3 white = mix(c.rgb, vec3(1.04), uWhiten * snow);',
    '  gl_FragColor = vec4(clamp(white * vShade, 0.0, 1.0), c.a);',
    '}'
  ].join('\n');

  window.HBSnowman3D = {
    create(canvas, model, baseUrl, onReady, options) {
      const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
      if (!gl || !model || !model.parts) return null;
      const settings = options || {};
      const whiten = Number.isFinite(settings.whiten) ? settings.whiten : 0.62;

      const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
      if (!vs || !fs) return null;
      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.info('Snowman program error:', gl.getProgramInfoLog(program));
        return null;
      }

      const attrs = {
        pos: gl.getAttribLocation(program, 'aPos'),
        norm: gl.getAttribLocation(program, 'aNorm'),
        uv: gl.getAttribLocation(program, 'aUv')
      };
      const uniforms = {
        model: gl.getUniformLocation(program, 'uModel'),
        view: gl.getUniformLocation(program, 'uView'),
        proj: gl.getUniformLocation(program, 'uProj'),
        light: gl.getUniformLocation(program, 'uLight'),
        tex: gl.getUniformLocation(program, 'uTex'),
        whiten: gl.getUniformLocation(program, 'uWhiten')
      };

      const parts = model.parts.map(part => {
        const pos = new Float32Array(decode(part.pos));
        const norm = new Float32Array(decode(part.norm));
        const uv = new Float32Array(decode(part.uv));
        const idx = part.idxBytes === 4 ? new Uint32Array(decode(part.idx)) : new Uint16Array(decode(part.idx));
        const buffers = {
          pos: gl.createBuffer(),
          norm: gl.createBuffer(),
          uv: gl.createBuffer(),
          idx: gl.createBuffer()
        };
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers.pos);
        gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers.norm);
        gl.bufferData(gl.ARRAY_BUFFER, norm, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers.uv);
        gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.idx);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
        return {
          tex: part.tex,
          count: part.count,
          indexType: part.idxBytes === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT,
          buffers
        };
      });

      const textures = [];
      const imageCleanup = [];
      let disposed = false;
      let loaded = 0;
      let ready = false;
      for (let i = 0; i < model.textures.length; i++) {
        const texture = gl.createTexture();
        textures.push(texture);
        const image = new Image();
        image.decoding = 'async';
        const onLoad = () => {
          if (disposed) return;
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          loaded++;
          if (loaded >= model.textures.length) {
            ready = true;
            if (typeof onReady === 'function') onReady();
          }
        };
        const onError = () => {
          if (disposed) return;
          loaded++;
          if (loaded >= model.textures.length) {
            ready = true;
            if (typeof onReady === 'function') onReady();
          }
        };
        image.addEventListener('load', onLoad, { once: true });
        image.addEventListener('error', onError, { once: true });
        imageCleanup.push(() => {
          image.removeEventListener('load', onLoad);
          image.removeEventListener('error', onError);
        });
        image.src = baseUrl + model.textures[i];
      }

      const fov = 28 * Math.PI / 180;
      const dist = 2.95;
      const camY = 0.6655;
      const view = translate(0, -camY, -dist);
      let proj = perspective(fov, 1, 0.3, 12);
      let ppu = 204;

      function buildModel(pose) {
        const sx = pose.scaleX === undefined ? 1 : pose.scaleX;
        const sy = pose.scaleY === undefined ? 1 : pose.scaleY;
        const sz = pose.scaleZ === undefined ? 1 : pose.scaleZ;
        let m = translate(pose.x || 0, pose.y || 0, 0);
        m = mul(m, scale(sx, sy, sz));
        m = mul(m, translate(0, 0.5, 0));
        m = mul(m, rotX(pose.pitch || 0));
        m = mul(m, rotZ(pose.roll || 0));
        m = mul(m, rotY(pose.yaw || 0));
        m = mul(m, translate(0, -0.5, 0));
        return m;
      }

      return {
        resize(cssWidth, cssHeight, dpr) {
          const ratio = Math.min(dpr || 1, 2);
          const pw = Math.max(1, Math.round(cssWidth * ratio));
          const ph = Math.max(1, Math.round(cssHeight * ratio));
          if (canvas.width !== pw || canvas.height !== ph) {
            canvas.width = pw;
            canvas.height = ph;
          }
          canvas.style.width = cssWidth + 'px';
          canvas.style.height = cssHeight + 'px';
          proj = perspective(fov, cssWidth / cssHeight, 0.3, 12);
          ppu = cssHeight / (2 * dist * Math.tan(fov / 2));
          return ppu;
        },
        get ready() { return ready; },
        get ppu() { return ppu; },
        render(pose) {
          if (!canvas.width || !canvas.height) return;
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          if (!ready || !pose || !pose.visible) return;
          gl.enable(gl.DEPTH_TEST);
          gl.disable(gl.CULL_FACE);
          gl.useProgram(program);
          gl.uniformMatrix4fv(uniforms.proj, false, proj);
          gl.uniformMatrix4fv(uniforms.view, false, view);
          gl.uniformMatrix4fv(uniforms.model, false, buildModel(pose));
          gl.uniform3f(uniforms.light, 0.35, 0.85, 0.75);
          gl.uniform1i(uniforms.tex, 0);
          gl.uniform1f(uniforms.whiten, whiten);
          gl.activeTexture(gl.TEXTURE0);
          for (const part of parts) {
            gl.bindBuffer(gl.ARRAY_BUFFER, part.buffers.pos);
            gl.enableVertexAttribArray(attrs.pos);
            gl.vertexAttribPointer(attrs.pos, 3, gl.FLOAT, false, 0, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, part.buffers.norm);
            gl.enableVertexAttribArray(attrs.norm);
            gl.vertexAttribPointer(attrs.norm, 3, gl.FLOAT, false, 0, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, part.buffers.uv);
            gl.enableVertexAttribArray(attrs.uv);
            gl.vertexAttribPointer(attrs.uv, 2, gl.FLOAT, false, 0, 0);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, part.buffers.idx);
            gl.bindTexture(gl.TEXTURE_2D, textures[part.tex] || textures[0]);
            gl.drawElements(gl.TRIANGLES, part.count, part.indexType, 0);
          }
        },
        dispose() {
          disposed = true;
          for (const cleanup of imageCleanup) cleanup();
          for (const part of parts) {
            gl.deleteBuffer(part.buffers.pos);
            gl.deleteBuffer(part.buffers.norm);
            gl.deleteBuffer(part.buffers.uv);
            gl.deleteBuffer(part.buffers.idx);
          }
          for (const texture of textures) gl.deleteTexture(texture);
          gl.deleteProgram(program);
          gl.deleteShader(vs);
          gl.deleteShader(fs);
        }
      };
    }
  };
})();
