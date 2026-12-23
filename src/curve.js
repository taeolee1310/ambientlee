// 카드는 평평하게 두고, 화면 양쪽 끝을 지나는 부분만 위아래로 휘어 커지게 그린다
const CURVE = {
  start: 0.62, // 휘기 시작하는 곳(0은 화면 가운데, 1은 화면 끝). 가운데 카드는 항상 평평하다
  rise: 0.5, // 화면 끝에서 커지는 정도(0.5면 1.5배)
  dim: 0.5, // 옆 카드의 밝기(1이면 가운데와 같음)
  corner: 6, // 모서리 둥글기(px)
  columns: 64, // 카드를 휘는 칸 수
};

const VERTEX = `#version 300 es
in vec2 spot; // 카드 안의 자리 -0.5 ~ 0.5
uniform vec2 card, view, bend;
uniform float left, middle;
out vec3 place; // 카드 안의 가로 자리, 가운데 줄에서 떨어진 거리(px), 화면에서의 가로 자리
void main() {
  float x = (left + spot.x * card.x) * 2.0 / view.x;
  float t = max(abs(x) - bend.x, 0.0) / (1.0 - bend.x);
  float grow = 1.0 + bend.y * t * t;
  place = vec3(spot.x + 0.5, spot.y * card.y * grow, x);
  gl_Position = vec4(x, (middle - spot.y * card.y * grow) * 2.0 / view.y, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 place;
uniform sampler2D picture;
uniform vec2 card, bend;
uniform float light, corner;
out vec4 color;
void main() {
  // 휘는 정도를 픽셀마다 다시 계산해 경계가 매끄럽다
  float t = max(abs(place.z) - bend.x, 0.0) / (1.0 - bend.x);
  vec2 uv = vec2(place.x, place.y / (card.y * (1.0 + bend.y * t * t)) + 0.5);
  vec2 q = abs(uv - 0.5) * card - card * 0.5 + corner;
  float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
  float a = 1.0 - smoothstep(-fwidth(edge), 0.0, edge);
  color = vec4(texture(picture, uv).rgb * light * a, a);
}`;

export function createCurve(canvas, total) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const at = Object.fromEntries(
    ["card", "view", "bend", "left", "middle", "light", "corner"].map((name) => [name, gl.getUniformLocation(program, name)]),
  );

  const grid = [];
  for (let i = 0; i <= CURVE.columns; i++) grid.push(i / CURVE.columns - 0.5, -0.5, i / CURVE.columns - 0.5, 0.5);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW);
  const spot = gl.getAttribLocation(program, "spot");
  gl.enableVertexAttribArray(spot);
  gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 0, 0);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const textures = Array.from({ length: total }, () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([26, 31, 32, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
    return texture;
  });

  return {
    // 그림이나 영상의 지금 장면을 카드에 입힌다
    paint(index, source) {
      gl.bindTexture(gl.TEXTURE_2D, textures[index]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    // size: { width, height, cardWidth, cardHeight, middle, step }, now: 가운데 온 카드 번호(소수)
    draw(size, now) {
      const ratio = Math.min(devicePixelRatio, 2);
      const [w, h] = [Math.round(size.width * ratio), Math.round(size.height * ratio)];
      if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);
      // 좁은 화면에서는 가운데 카드 바깥부터, 남은 폭만큼만 휜다
      const start = Math.max(CURVE.start, size.cardWidth / size.width + 0.02);
      gl.uniform2f(at.view, size.width, size.height);
      gl.uniform2f(at.card, size.cardWidth, size.cardHeight);
      gl.uniform2f(at.bend, start, (CURVE.rise * (1 - start)) / (1 - CURVE.start));
      gl.uniform1f(at.middle, size.height / 2 - size.middle);
      gl.uniform1f(at.corner, CURVE.corner);
      for (let i = 0; i < total; i++) {
        const left = (i - now) * size.step;
        if (Math.abs(left) > (size.width + size.cardWidth) / 2) continue;
        gl.uniform1f(at.left, left);
        gl.uniform1f(at.light, 1 - (1 - CURVE.dim) * Math.min(Math.abs(i - now), 1));
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, (CURVE.columns + 1) * 2);
      }
    },
  };
}
