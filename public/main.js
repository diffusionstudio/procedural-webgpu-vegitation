const canvas = document.querySelector('canvas')
const menu = document.querySelector('main')
const button = menu.querySelector('button')
const loading = document.querySelector('#loading')
const track = loading.querySelector('.track')
const resolution = [720, 864, 1080, 1296, 1440, 1800, 2160]
const baseline = resolution.indexOf(1080)
const targetMs = 30
const fixed = Number(new URLSearchParams(location.search).get('height'))
const manual = Number.isInteger(fixed) && fixed >= 240 && fixed <= 2160
const sensitivity = 0.003
const edgeSpeed = 2.4 // radians per second at the viewport boundary
let world
let tier = baseline
let samples = 0
let late = 0
let spare = 0
let total = 0
let elapsed = 0
let pressure = 0
let settle = 12

function pixels(height) {
  return Math.round(height * height * 16 / 9)
}

function resize() {
  // Budget the number of shaded pixels independently of the canvas.
  // Leave some space for temporal reconstruction on high-DPI displays.
  const native = innerWidth * innerHeight * devicePixelRatio ** 2
  const budget = manual ? Math.min(fixed * fixed * innerWidth / innerHeight, pixels(2160)) : pixels(resolution[tier])
  const output = manual ? budget : Math.min(native, budget * 1.43, pixels(2160))
  const scale = Math.min(8192 / Math.max(innerWidth, innerHeight), Math.sqrt(output / Math.max(1, innerWidth * innerHeight)))
  const w = Math.max(8, Math.round(innerWidth * scale))
  const h = Math.max(8, Math.round(innerHeight * scale))
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  world?.resize(w, h, Math.min(1, Math.sqrt(budget / (w * h))))
}

function sampleLoad(queued, dt) {
  if (manual) return
  if (settle) {
    settle--
    return
  }
  const cost = Math.min(world.latency_ms(), 80)
  // A dive into spray can fill the queue in a fraction of a second.
  // Spend the reserve early during bursts, but ignore isolated stalls.
  const delta = queued === 0 || dt * 1000 > 1.56 * targetMs ? 2.4 : cost > 1.74 * targetMs ? 1.5 : cost > 1.43 * targetMs ? 1 : -0.81
  pressure = Math.max(0, pressure + delta)
  samples++
  total += cost
  elapsed += dt
  if (queued === 0) late++
  const burst = pressure >= 8.5
  if (samples < 60 && !burst) return
  const ms = total / samples
  const native = innerWidth * innerHeight * devicePixelRatio ** 2
  const fps = (samples - late) / elapsed
  const headroom = fps > 44 && ms < 17.4
  spare = headroom ? spare + 1 : 0
  const old = tier
  if (tier > 0 && (burst || fps < 30 || ms > targetMs * 1.19)) {
    while (tier > 0 && pixels(resolution[tier - 1]) >= native) tier--
    tier = Math.max(0, tier - (ms > 1.92 * targetMs ? 2 : 1))
  } else if (spare >= (tier < baseline ? 2 : 3) && tier + 1 < resolution.length && pixels(resolution[tier]) < native) {
    tier++
  }
  if (old !== tier) {
    pressure = spare = 0
    settle = 10
    resize()
  }
  if (tier === 0) pressure = 0
  late = total = samples = elapsed = 0
}

function progress(percent, stage) {
  document.querySelector('#stage').textContent = stage
  document.querySelector('#percent').textContent = percent + '%'
  track.setAttribute('aria-valuenow', percent)
  document.querySelector('#bar').style.transform = `scaleX(${percent / 100})`
  // Give the browser a paint before the next synchronous WASM batch.
  return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
}

function edgeTurn(position, size, delta) {
  const margin = Math.min(24, size / 10)
  const distance = delta < 0 ? position : size - 1 - position
  return Math.sign(delta) * Math.max(0, 1 - distance / margin)
}

function isPhoneOrTablet() {
  const { userAgentData, userAgent, platform, maxTouchPoints } = navigator
  if (userAgentData?.mobile || userAgentData?.platform === 'Android') return true
  if (/Android|iPhone|iPad|iPod|Mobile|Tablet|Silk\//i.test(userAgent)) return true
  // iPadOS can identify as a Mac even with a trackpad attached.
  if (platform === 'MacIntel' && maxTouchPoints > 1) return true
  // Catch touch-only tablets in desktop mode without excluding touchscreen laptops.
  return maxTouchPoints > 0 && matchMedia('(pointer: coarse) and (not (any-pointer: fine))').matches
}

async function start() {
  if (isPhoneOrTablet()) {
    document.querySelector('#desktop-required').hidden = false
    return
  }
  menu.querySelector('footer').hidden = false
  if (!navigator.gpu) throw Error('WebGPU unavailable')
  loading.hidden = false
  resize()
  const { default: init, Ravine } = await import('./pkg/ravine.js')
  await init()
  await document.querySelector('#preview').decode().catch(() => {})
  world = await Ravine.create(canvas, progress)
  addEventListener('resize', () => {
    tier = baseline
    pressure = late = total = samples = spare = elapsed = 0
    settle = 12
    resize()
  })
  resize()
  await progress(93, 'Rendering the first frame')
  // Shader compilation can continue after the first frame is submitted.
  while (!world.frame(1 / 60, 0, 0, 0, 0, 0)) await new Promise(requestAnimationFrame)
  while (world.frame_pending()) await new Promise(requestAnimationFrame)
  await progress(100, 'Scene ready')

  let animation
  let dx = 0
  let dy = 0
  let last = 0
  let next = 0
  let previous
  let edgeX = 0
  let edgeY = 0
  function resetPointer() {
    previous = undefined
    edgeX = edgeY = 0
  }
  const keys = new Set()
  const held = (...codes) => Number(codes.some(code => keys.has(code)))
  function resetInput() {
    keys.clear()
    resetPointer()
    dx = dy = last = next = 0
  }
  function pause() {
    if (!menu.hidden) return
    cancelAnimationFrame(animation)
    resetInput()
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    canvas.inert = true
    button.querySelector('span').textContent = 'Resume'
    menu.hidden = false
    button.focus({preventScroll: true})
  }
  button.addEventListener('click', () => {
    menu.hidden = true
    canvas.inert = false
    animation = requestAnimationFrame(render)
  })
  addEventListener('keydown', e => {
    if (!menu.hidden) {
      // Holding Space to rise during a pause must not activate Resume.
      if (e.repeat && e.code === 'Space') e.preventDefault()
      return
    }
    if (e.key === 'Escape') return pause()
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
    keys.add(e.code)
  })
  addEventListener('keyup', e => keys.delete(e.code))
  addEventListener('blur', resetInput)

  canvas.addEventListener('mousedown', e => {
    if (e.button === 0 && !document.pointerLockElement) {
      canvas.requestPointerLock?.()?.catch(() => {})
    }
  })
  canvas.addEventListener('mouseleave', resetPointer)
  // Browsers can consume Escape themselves when releasing pointer lock.
  document.addEventListener('pointerlockchange', () => {
    resetPointer()
    if (!document.pointerLockElement) pause()
    else if (!menu.hidden) document.exitPointerLock()
  })
  addEventListener('resize', resetPointer)
  document.addEventListener('mousemove', e => {
    if (!menu.hidden) return
    if (document.pointerLockElement === canvas) {
      dx += e.movementX
      dy += e.movementY
      return
    }
    if (e.target !== canvas || !document.hasFocus()) return
    if (previous) {
      const x = e.clientX - previous.clientX
      const y = e.clientY - previous.clientY
      dx += x
      dy += y
      // Only start turning on approach. Reversing stops it immediately.
      if (x) edgeX = edgeTurn(e.clientX, innerWidth, x)
      if (y) edgeY = edgeTurn(e.clientY, innerHeight, y)
    }
    previous = e
  })

  function render(now) {
    animation = requestAnimationFrame(render)
    // Keep a 60 Hz clock even on displays whose refresh rate is not
    // an integer multiple of 60. Never build up a queue of missed ticks.
    if (now < next - 1.65) return
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60
    next = Math.max(next + 1000 / 60, now + 5)
    last = now
    const strafe = held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA')
    const lift = held('Space') - held('ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'KeyC')
    const forward = held('ArrowUp', 'KeyW') - held('ArrowDown', 'KeyS')
    const yaw = dx * sensitivity + edgeX * edgeSpeed * dt
    const pitch = dy * sensitivity + edgeY * edgeSpeed * dt
    sampleLoad(world.frame(dt, strafe, lift, forward, yaw, pitch), dt)
    dx = dy = 0
  }
  loading.hidden = true
  button.hidden = false
  button.focus({preventScroll: true})
}

start().catch(err => {
  console.error(err)
  loading.hidden = true
  const error = document.querySelector('#error')
  error.textContent = 'Unable to start Ravine. Open this page in a WebGPU-enabled browser on localhost or HTTPS.'
  error.hidden = false
  button.querySelector('span').textContent = 'Retry'
  button.onclick = () => location.reload()
  button.hidden = false
})
