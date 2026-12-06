// The ribbon is a shaded, changing surface, rather than a translated image.
// CSS remains underneath for server rendering and unavailable/lost contexts.
const vertex = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * .5 + .5;
  gl_Position = vec4(a_position, 0., 1.);
}`

const fragment = `
precision highp float;
varying vec2 v_uv;
uniform vec2 u_resolution;
uniform float u_phase;
uniform float u_grain;
uniform vec3 u_background;
uniform vec3 u_color;
uniform vec3 u_secondary;
uniform vec3 u_highlight;
const float TAU = 6.28318530718;

float bell(float distance, float width) {
  return exp(-distance * distance / (width * width));
}
float noise(vec2 point) {
  return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
}
void main() {
  vec2 uv = vec2(v_uv.x, 1. - v_uv.y);
  float x = uv.x;
  float t = u_phase;
  // A travelling wave, a broadening crest and a second smaller fold.
  float crest = .61 - (.095 + .025 * sin(t)) * cos(TAU * (x * 1.65 - .075 * sin(t)))
    + .028 * sin(TAU * x * 3.2 + t) + .025 * cos(t * 2. + x * 4.);
  float depth = uv.y - crest;
  float edge = smoothstep(-.018, .018, depth);
  float foldWidth = .075 + .035 * sin(TAU * x + t + .7);
  float fold = crest + foldWidth + .025 * cos(x * 11. - t * 2.);
  float light = .5 + .5 * sin(x * 10. - t + .8);

  // Light scatters above the edge; the negative space keeps the page colour.
  vec3 background = mix(u_background, u_secondary, bell(depth + .02, .07) * .32);
  vec3 surface = mix(u_color, u_highlight, smoothstep(.025, .25, depth));
  surface = mix(surface, u_highlight, bell(depth - .012, .025) * (.24 + .58 * light));

  // The underside opens and closes independently of the crest. Its moving
  // highlight gives the fold volume without an expensive ray marcher.
  float opening = .35 + .65 * (.5 + .5 * cos(x * 8. + t));
  float shadow = bell(uv.y - fold, .035 + foldWidth * .46) * opening;
  vec3 underside = mix(u_secondary, u_background, .22);
  surface = mix(surface, underside, shadow * .86);
  float sheen = bell(uv.y - fold - .045, .035) * (.5 + .5 * sin(x * 7. - t * 2.));
  surface = mix(surface, u_highlight, sheen * .35);
  // The lower surface settles into a clean pale field.
  surface = mix(surface, u_highlight, smoothstep(.18, .34, depth));
  vec3 color = mix(background, surface, edge);

  float grainFrame = floor(t * 38.);
  float grain = noise(gl_FragCoord.xy + vec2(grainFrame * 17., grainFrame * 29.)) - .5;
  float texture = bell(depth - .035, .18);
  color += grain * u_grain * .42 * texture;
  gl_FragColor = vec4(clamp(color, 0., 1.), 1.);
}`

export type RibbonRenderer = {
  update: (grain: boolean) => void
  setRunning: (running: boolean) => void
  dispose: () => void
}

export function createRibbonRenderer(canvas: HTMLCanvasElement, root: HTMLElement): RibbonRenderer | null {
  let gl: WebGLRenderingContext | null
  try { gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }) }
  catch { return null }
  if (!gl) return null
  const context = gl
  let program: WebGLProgram | null = null
  let buffer: WebGLBuffer | null = null
  let locations: Record<string, WebGLUniformLocation | null> = {}
  let frame = 0
  let previous = 0
  let phase = 0
  let running = false
  let grain = true
  let duration = 6
  let disposed = false
  let lost = false
  let shown = false

  // Browsers resolve CSS variables and modern colour syntax once per update.
  const probe = document.createElement('span')
  probe.hidden = true
  probe.setAttribute('aria-hidden', 'true')
  root.append(probe)
  const swatch = document.createElement('canvas')
  swatch.width = swatch.height = 1
  const colors = swatch.getContext('2d', { willReadFrequently: true })
  const color = (value: string) => {
    probe.style.color = value
    const resolved = getComputedStyle(probe).color
    if (!colors) return [0, 0, 0]
    colors.clearRect(0, 0, 1, 1)
    colors.fillStyle = resolved
    colors.fillRect(0, 0, 1, 1)
    return Array.from(colors.getImageData(0, 0, 1, 1).data).slice(0, 3).map(channel => channel / 255)
  }
  const compile = (type: number, source: string) => {
    const shader = context.createShader(type)
    if (!shader) return null
    context.shaderSource(shader, source)
    context.compileShader(shader)
    if (context.getShaderParameter(shader, context.COMPILE_STATUS)) return shader
    context.deleteShader(shader)
    return null
  }
  const release = () => {
    if (buffer) context.deleteBuffer(buffer)
    if (program) context.deleteProgram(program)
    buffer = null
    program = null
  }
  const initialize = () => {
    const vs = compile(context.VERTEX_SHADER, vertex)
    const fs = compile(context.FRAGMENT_SHADER, fragment)
    const next = context.createProgram()
    if (!vs || !fs || !next) {
      if (vs) context.deleteShader(vs)
      if (fs) context.deleteShader(fs)
      if (next) context.deleteProgram(next)
      return false
    }
    context.attachShader(next, vs)
    context.attachShader(next, fs)
    context.linkProgram(next)
    context.deleteShader(vs)
    context.deleteShader(fs)
    if (!context.getProgramParameter(next, context.LINK_STATUS)) { context.deleteProgram(next); return false }
    program = next
    buffer = context.createBuffer()
    if (!buffer) { release(); return false }
    context.useProgram(program)
    context.bindBuffer(context.ARRAY_BUFFER, buffer)
    context.bufferData(context.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), context.STATIC_DRAW)
    const position = context.getAttribLocation(program, 'a_position')
    context.enableVertexAttribArray(position)
    context.vertexAttribPointer(position, 2, context.FLOAT, false, 0, 0)
    locations = Object.fromEntries(['resolution', 'phase', 'grain', 'background', 'color', 'secondary', 'highlight'].map(name => [name, context.getUniformLocation(program!, `u_${name}`)]))
    return true
  }
  const draw = () => {
    if (!program || lost || disposed) return
    context.uniform1f(locations.phase, phase)
    context.drawArrays(context.TRIANGLES, 0, 3)
    if (!shown) { root.dataset.ribbonRenderer = 'webgl'; shown = true }
  }
  const resize = () => {
    if (lost || disposed) return
    const width = Math.max(1, root.clientWidth), height = Math.max(1, root.clientHeight)
    // At most 900k shaded pixels, including high-DPI screens and wide footers.
    const scale = Math.min(window.devicePixelRatio || 1, 1.5, 2048 / width, 2048 / height, Math.sqrt(900000 / (width * height)))
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    context.viewport(0, 0, canvas.width, canvas.height)
    context.uniform2f(locations.resolution, canvas.width, canvas.height)
    draw()
  }
  const update = (enabled: boolean) => {
    grain = enabled
    if (!program || lost || disposed) return
    const styles = getComputedStyle(root)
    const opacity = Number.parseFloat(styles.getPropertyValue('--sl-gradient-grain-opacity'))
    context.uniform1f(locations.grain, enabled ? Math.max(0, Math.min(1, Number.isFinite(opacity) ? opacity : .28)) : 0)
    for (const [name, value] of [
      ['background', 'var(--sl-bg)'], ['color', 'var(--sl-gradient-color, var(--sl-accent))'],
      ['secondary', 'var(--sl-gradient-secondary, var(--sl-muted))'], ['highlight', 'var(--sl-gradient-highlight, var(--sl-text))'],
    ]) context.uniform3fv(locations[name], color(value))
    probe.style.animationDuration = 'var(--sl-gradient-duration, 6s)'
    duration = Math.max(.2, Number.parseFloat(getComputedStyle(probe).animationDuration) || 6)
    draw()
  }
  const tick = (now: number) => {
    frame = 0
    if (!running || !program || lost || disposed) return
    if (previous) phase = (phase + Math.min(now - previous, 64) / (duration * 1000) * Math.PI * 2) % (Math.PI * 2)
    previous = now
    draw()
    frame = requestAnimationFrame(tick)
  }
  const setRunning = (enabled: boolean) => {
    running = enabled
    if (!enabled) { cancelAnimationFrame(frame); frame = 0; previous = 0 }
    else if (!frame && program && !lost && !disposed) { previous = 0; frame = requestAnimationFrame(tick) }
  }
  const contextLost = (event: Event) => {
    event.preventDefault()
    lost = true
    cancelAnimationFrame(frame)
    frame = 0
    previous = 0
    program = null
    buffer = null
    shown = false
    delete root.dataset.ribbonRenderer
  }
  const contextRestored = () => {
    if (disposed) return
    lost = false
    if (!initialize()) return
    update(grain)
    resize()
    setRunning(running)
  }
  if (!initialize()) {
    probe.remove()
    return null
  }
  canvas.addEventListener('webglcontextlost', contextLost)
  canvas.addEventListener('webglcontextrestored', contextRestored)
  const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(resize)
  observer?.observe(root)
  window.addEventListener('resize', resize)
  update(grain)
  resize()
  return {
    update,
    setRunning,
    dispose: () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('webglcontextlost', contextLost)
      canvas.removeEventListener('webglcontextrestored', contextRestored)
      delete root.dataset.ribbonRenderer
      probe.remove()
      release()
      // StrictMode can recreate the painter on this same canvas immediately.
      // The browser owns the context's lifetime; our GL objects are released.
    },
  }
}
