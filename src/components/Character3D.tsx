import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { COLORS } from '../lib/types'
import type { Mood } from '../lib/types'
import type { Props } from './CharacterSvg'

const HEAD_SCALE = [1, 1.1, 1.2, 1.3, 1.4]
const CRANIUM_SCALE = [1, 1.06, 1.12, 1.18, 1.25]
const GRAY = { fill: '#E4E1EA', deep: '#D2CEDB' }
const ORANGE = '#FFB347'
const INK = '#2E2438'

const sphereGeo = new THREE.SphereGeometry(1, 56, 40)
const torusGeo = (r: number, t: number, arc: number) => new THREE.TorusGeometry(r, t, 14, 32, arc)

type V3 = [number, number, number]
interface Pal {
  fill: string
  deep: string
}

interface Figure {
  root: THREE.Group
  head: THREE.Group
  body: THREE.Group
  eyesOpen: THREE.Group
  setMood: (m: Mood) => void
  brainMat: THREE.MeshPhysicalMaterial
  materials: THREE.Material[]
  sparkles: THREE.Mesh[]
  topY: number
}

function makeFigure(character: Props['character'], pal: Pal, level: number, plane: THREE.Plane): Figure {
  const lv = Math.min(5, Math.max(1, level))
  const hs = HEAD_SCALE[lv - 1]
  const cs = CRANIUM_SCALE[lv - 1]
  const materials: THREE.Material[] = []
  const reg = <T extends THREE.Material>(m: T): T => {
    m.clippingPlanes = [plane]
    m.side = THREE.DoubleSide
    materials.push(m)
    return m
  }
  const clay = (hex: string, rough = 0.62) => {
    const c = new THREE.Color(hex)
    return reg(
      new THREE.MeshPhysicalMaterial({
        color: c,
        roughness: rough,
        sheen: 1,
        sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), 0.55),
        sheenRoughness: 0.45,
        clearcoat: 0.1,
        clearcoatRoughness: 0.8,
      }),
    )
  }
  const bodyM = clay(pal.fill)
  const deepM = clay(pal.deep)
  const pinkM = clay('#FFB3CC')
  const cheekM = clay('#FF9DB8', 0.8)
  const whiteM = clay('#FFFFFF')
  const orangeM = clay(ORANGE, 0.5)
  const darkM = reg(new THREE.MeshStandardMaterial({ color: INK, roughness: 0.22 }))
  const shineM = reg(new THREE.MeshBasicMaterial({ color: '#ffffff' }))

  const ell = (parent: THREE.Object3D, m: THREE.Material, s: V3, p: V3, rot?: V3) => {
    const mesh = new THREE.Mesh(sphereGeo, m)
    mesh.scale.set(...s)
    mesh.position.set(...p)
    if (rot) mesh.rotation.set(...rot)
    parent.add(mesh)
    return mesh
  }

  const root = new THREE.Group()
  const body = new THREE.Group()
  const head = new THREE.Group()
  root.add(body, head)
  head.position.set(0, 1.15, 0)

  const isBird = character === 'penguin' || character === 'duck'
  const frog = character === 'frog'

  // ---- body, arms, feet, tails
  ell(body, bodyM, [0.8, 0.66, 0.7], [0, 0.64, 0])
  if (character === 'penguin') ell(body, whiteM, [0.52, 0.5, 0.3], [0, 0.6, 0.46])
  if (frog) ell(body, clay(mixHex(pal.fill, '#ffffff', 0.55)), [0.55, 0.48, 0.26], [0, 0.56, 0.52])
  if (isBird) {
    ell(body, deepM, [0.13, 0.42, 0.28], [-0.84, 0.62, 0], [0, 0, 0.35])
    ell(body, deepM, [0.13, 0.42, 0.28], [0.84, 0.62, 0], [0, 0, -0.35])
  } else {
    ell(body, bodyM, [0.2, 0.24, 0.2], [-0.8, 0.58, 0.24])
    ell(body, bodyM, [0.2, 0.24, 0.2], [0.8, 0.58, 0.24])
  }
  const feetM = isBird ? orangeM : deepM
  ell(root, feetM, [0.3, 0.11, 0.42], [-0.4, 0.09, 0.34])
  ell(root, feetM, [0.3, 0.11, 0.42], [0.4, 0.09, 0.34])
  if (character === 'cat') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.5, 0.35, -0.55),
      new THREE.Vector3(1.0, 0.45, -0.65),
      new THREE.Vector3(1.25, 0.95, -0.5),
      new THREE.Vector3(1.2, 1.3, -0.35),
    ])
    const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.12, 16, false), bodyM)
    body.add(tail)
    ell(body, bodyM, [0.12, 0.12, 0.12], [1.2, 1.3, -0.35])
  }
  if (character === 'bunny') ell(body, whiteM, [0.24, 0.24, 0.24], [0, 0.55, -0.7])
  if (character === 'bear') ell(body, deepM, [0.16, 0.16, 0.16], [0, 0.5, -0.7])
  if (character === 'duck') ell(body, bodyM, [0.2, 0.14, 0.34], [0, 0.78, -0.72], [-0.5, 0, 0])

  // ---- head
  const dims: Record<string, { s: V3; cy: number }> = {
    cat: { s: [1, 0.92, 0.95], cy: 0.8 },
    bear: { s: [1, 0.92, 0.95], cy: 0.8 },
    bunny: { s: [1, 0.92, 0.95], cy: 0.8 },
    frog: { s: [1.15, 0.74, 0.95], cy: 0.7 },
    penguin: { s: [0.92, 1.0, 0.9], cy: 0.85 },
    duck: { s: [0.96, 0.92, 0.94], cy: 0.8 },
  }
  const { s: hsz, cy } = dims[character]
  ell(head, bodyM, hsz, [0, cy, 0])
  const surfZ = (x: number, y: number) => {
    const v = 1 - (x / hsz[0]) ** 2 - ((y - cy) / hsz[1]) ** 2
    return hsz[2] * Math.sqrt(Math.max(0.02, v))
  }

  // ears and head extras
  if (character === 'cat') {
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.6, 40), bodyM)
      ear.position.set(sx * 0.58, 1.5, -0.02)
      ear.rotation.z = -sx * 0.4
      head.add(ear)
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 40), pinkM)
      inner.position.set(sx * 0.58, 1.46, 0.1)
      inner.rotation.z = -sx * 0.4
      head.add(inner)
    }
    for (const sx of [-1, 1]) {
      for (const dy of [0.05, -0.05]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6), deepM)
        w.position.set(sx * 0.95, cy - 0.25 + dy, 0.45)
        w.rotation.z = Math.PI / 2 + sx * dy * 2.5
        head.add(w)
      }
    }
  }
  if (character === 'bunny') {
    for (const sx of [-1, 1]) {
      ell(head, bodyM, [0.24, 0.64, 0.17], [sx * 0.96, 0.62, -0.02], [0, 0, sx * 0.14])
      ell(head, pinkM, [0.12, 0.46, 0.08], [sx * 0.96, 0.6, 0.1], [0, 0, sx * 0.14])
    }
  }
  if (character === 'bear') {
    for (const sx of [-1, 1]) {
      ell(head, bodyM, [0.31, 0.31, 0.28], [sx * 0.74, 1.46, 0])
      ell(head, deepM, [0.17, 0.17, 0.1], [sx * 0.74, 1.46, 0.22])
    }
  }
  const eyeBumpY = cy + 0.62
  if (frog) {
    for (const sx of [-1, 1]) ell(head, bodyM, [0.28, 0.28, 0.28], [sx * 0.62, eyeBumpY, 0.3])
  }

  // face
  const face = new THREE.Group()
  head.add(face)
  const ex = frog ? 0.62 : isBird ? (character === 'penguin' ? 0.3 : 0.38) : 0.38
  const ey = frog ? eyeBumpY + 0.02 : cy - 0.06
  const ez = frog ? 0.3 + 0.27 : character === 'penguin' ? 0.93 : surfZ(ex, ey) * 0.97
  if (character === 'penguin') ell(head, whiteM, [0.74, 0.62, 0.32], [0, cy - 0.12, 0.62])

  const eyesOpen = new THREE.Group()
  const eyesPaused = new THREE.Group()
  const eyesHappy = new THREE.Group()
  const brows = new THREE.Group()
  face.add(eyesOpen, eyesPaused, eyesHappy, brows)
  for (const sx of [-1, 1]) {
    const g = new THREE.Group()
    g.position.set(sx * ex, ey, ez)
    ell(g, darkM, [0.085, 0.1, 0.05], [0, 0, 0])
    ell(g, shineM, [0.028, 0.028, 0.02], [0.026, 0.035, 0.04])
    ell(g, shineM, [0.013, 0.013, 0.01], [-0.02, -0.03, 0.04])
    eyesOpen.add(g)
    const closed = new THREE.Mesh(torusGeo(0.08, 0.018, Math.PI), darkM)
    closed.position.set(sx * ex, ey + 0.02, ez)
    closed.rotation.z = Math.PI
    eyesPaused.add(closed)
    const happy = new THREE.Mesh(torusGeo(0.08, 0.018, Math.PI), darkM)
    happy.position.set(sx * ex, ey - 0.03, ez)
    eyesHappy.add(happy)
    const brow = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.17, 8), darkM)
    brow.position.set(sx * ex, ey + 0.17, ez - 0.02)
    brow.rotation.z = Math.PI / 2 + sx * 0.18
    brows.add(brow)
  }

  // cheeks
  for (const sx of [-1, 1]) {
    const cxp = frog ? 0.78 : 0.62
    const cyp = cy - 0.3
    ell(face, cheekM, [0.16, 0.1, 0.05], [sx * cxp, cyp, surfZ(cxp, cyp) * 0.93], [0, sx * 0.6, 0])
  }

  // muzzle, nose, beak, mouth
  let mouthZ = surfZ(0, cy - 0.34) * 0.99
  const mouthY = cy - 0.36
  if (character === 'bear' || character === 'bunny') {
    const mz = surfZ(0, cy - 0.3) * 0.9
    ell(face, whiteM, [0.34, 0.26, 0.24], [0, cy - 0.3, mz])
    mouthZ = mz + 0.225
    if (character === 'bear') ell(face, darkM, [0.085, 0.06, 0.05], [0, cy - 0.2, mz + 0.215])
    else ell(face, clay('#FF8FA8'), [0.065, 0.05, 0.04], [0, cy - 0.2, mz + 0.215])
  }
  if (character === 'cat') ell(face, clay('#FF8FA8'), [0.06, 0.045, 0.04], [0, cy - 0.22, surfZ(0, cy - 0.22) * 0.99])
  if (frog) {
    for (const sx of [-1, 1]) ell(face, deepM, [0.025, 0.025, 0.02], [sx * 0.07, cy - 0.12, surfZ(0.07, cy - 0.12)])
  }
  if (character === 'penguin') {
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 32), orangeM)
    beak.position.set(0, cy - 0.14, 0.97)
    beak.rotation.x = Math.PI / 2
    beak.scale.set(1.2, 1, 0.6)
    face.add(beak)
  }
  if (character === 'duck') ell(face, orangeM, [0.31, 0.13, 0.22], [0, cy - 0.22, surfZ(0, cy - 0.22) + 0.1])

  const mouths = { idle: new THREE.Group(), studying: new THREE.Group(), paused: new THREE.Group(), happy: new THREE.Group() }
  if (!isBird) {
    const mw = frog ? 1.6 : 1
    const smile = (r: number, tube = 0.016) => {
      const m = new THREE.Mesh(torusGeo(r, tube, Math.PI), darkM)
      m.rotation.z = Math.PI
      m.scale.x = mw
      return m
    }
    const idle = smile(0.075)
    idle.position.set(0, mouthY + 0.05, mouthZ)
    mouths.idle.add(idle)
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.11, 8), darkM)
    line.rotation.z = Math.PI / 2
    line.scale.y = mw
    line.position.set(0, mouthY, mouthZ)
    mouths.studying.add(line)
    const big = smile(0.115)
    big.position.set(0, mouthY + 0.08, mouthZ)
    mouths.paused.add(big)
    const open = ell(mouths.happy, clay('#FF8FA8'), [0.11 * mw, 0.075, 0.04], [0, mouthY - 0.02, mouthZ], [0, 0, 0])
    open.scale.y = 0.075
    const rim = smile(0.11, 0.018)
    rim.position.set(0, mouthY + 0.03, mouthZ + 0.01)
    mouths.happy.add(rim)
  }
  face.add(mouths.idle, mouths.studying, mouths.paused, mouths.happy)

  // glasses at higher levels
  if (lv >= 4) {
    const glassM = reg(new THREE.MeshStandardMaterial({ color: '#7C5CBF', roughness: 0.4 }))
    for (const sx of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.024, 12, 40), glassM)
      ring.position.set(sx * ex, ey, ez + 0.02)
      head.add(ring)
    }
    if (!frog) {
      const bridge = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16, Math.PI), glassM)
      bridge.position.set(0, ey + 0.1, ez + 0.02)
      head.add(bridge)
    }
  }

  // ---- cranium: glass dome + brain
  const cran = new THREE.Group()
  cran.position.set(0, 1.5, 0)
  cran.scale.setScalar(cs)
  head.add(cran)
  const domeM = new THREE.MeshPhysicalMaterial({
    color: '#E6F2FF',
    transparent: true,
    opacity: 0.26,
    roughness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  domeM.clippingPlanes = [plane]
  materials.push(domeM)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.74, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2), domeM)
  dome.scale.set(1, 1.05, 1)
  dome.renderOrder = 3
  cran.add(dome)
  const rimM = reg(new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.3 }))
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.03, 12, 56), rimM)
  rim.rotation.x = Math.PI / 2
  cran.add(rim)

  const brainMat = reg(
    new THREE.MeshPhysicalMaterial({
      color: '#FFB3CC',
      roughness: 0.55,
      sheen: 1,
      sheenColor: new THREE.Color('#FFE0EC'),
      emissive: new THREE.Color('#FF7BA8'),
      emissiveIntensity: 0,
    }),
  )
  const brain = new THREE.Group()
  brain.position.set(0, 0.3, 0)
  cran.add(brain)
  const puffs: [number, number, number, number][] = [
    [-0.27, 0.05, 0.02, 0.21], [-0.13, 0.2, 0, 0.23], [0.13, 0.2, 0, 0.23], [0.27, 0.05, 0.02, 0.21],
    [-0.14, -0.02, 0.1, 0.22], [0.14, -0.02, 0.1, 0.22], [-0.12, 0.06, -0.12, 0.22], [0.12, 0.06, -0.12, 0.22],
    [0, 0.1, 0.05, 0.24], [0, -0.04, -0.04, 0.2],
  ]
  for (const [x, y, z, r] of puffs) ell(brain, brainMat, [r, r, r], [x, y, z])
  const foldM = reg(new THREE.MeshStandardMaterial({ color: '#F07DA4', roughness: 0.7 }))
  const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), foldM)
  fold.position.set(0, 0.17, 0.2)
  brain.add(fold)

  // sparkles for higher levels
  const sparkles: THREE.Mesh[] = []
  const gold = new THREE.MeshStandardMaterial({ color: '#FFD66B', emissive: '#FFB52E', emissiveIntensity: 0.6, roughness: 0.3 })
  const addSparkle = (x: number, y: number, z: number, s: number) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(1), gold)
    m.scale.set(s * 0.7, s * 1.1, s * 0.7)
    m.position.set(x, y, z)
    head.add(m)
    sparkles.push(m)
  }
  if (lv >= 2) addSparkle(1.25, 1.75, 0.2, lv >= 5 ? 0.17 : 0.13)
  if (lv >= 5) addSparkle(-1.25, 1.55, 0.2, 0.13)

  head.scale.setScalar(hs)
  const topY = 1.15 + hs * (1.5 + 0.78 * cs)

  const parts: Record<Mood, THREE.Object3D[]> = {
    idle: [eyesOpen, mouths.idle],
    studying: [eyesOpen, brows, mouths.studying],
    paused: [eyesPaused, mouths.paused],
    happy: [eyesHappy, mouths.happy],
  }
  const all = [eyesOpen, eyesPaused, eyesHappy, brows, mouths.idle, mouths.studying, mouths.paused, mouths.happy]
  const setMood = (m: Mood) => {
    for (const o of all) o.visible = parts[m].includes(o)
  }
  setMood('idle')

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = false
    }
  })

  return { root, head, body, eyesOpen, setMood, brainMat, materials, sparkles, topY }
}

function mixHex(a: string, b: string, k: number): string {
  return '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()
}

function shadowTexture(): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62)
  grad.addColorStop(0, 'rgba(46,36,56,0.38)')
  grad.addColorStop(0.55, 'rgba(46,36,56,0.16)')
  grad.addColorStop(1, 'rgba(46,36,56,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

interface Live {
  mood: Mood
  fill: number | undefined
  growKey: number
}

interface Ctx {
  scene: THREE.Scene
  colored: Figure | null
  gray: Figure | null
  planeC: THREE.Plane
  planeG: THREE.Plane
  fillCur: number
  lastMood: Mood | null
  lastGrow: number
  pulseAt: number
}

export default function Character3D({ character, color, level, mood = 'idle', growKey = 0, className = '', title, fill, onFail }: Props & { onFail?: () => void }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const live = useRef<Live>({ mood, fill, growKey })
  live.current = { mood, fill, growKey }
  const ctx = useRef<Ctx | null>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
    } catch {
      onFail?.()
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.localClippingEnabled = true
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.toneMappingExposure = 1.0
    renderer.setClearColor(0x000000, 0)
    const canvas = renderer.domElement
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'
    wrap.appendChild(canvas)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envScene = new RoomEnvironment()
    scene.environment = pmrem.fromScene(envScene, 0.04).texture
    scene.environmentIntensity = 0.85
    envScene.dispose()
    pmrem.dispose()

    const key = new THREE.DirectionalLight('#fff4e6', 1.5)
    key.position.set(3, 6, 5)
    const rimL = new THREE.DirectionalLight('#dfe8ff', 0.7)
    rimL.position.set(-4, 3, -4)
    scene.add(key, rimL)

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 2.4),
      new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.005
    scene.add(shadow)

    const camera = new THREE.PerspectiveCamera(30, 320 / 340, 0.1, 50)
    camera.position.set(0, 3.3, 9.4)
    camera.lookAt(0, 2.05, 0)

    const state: Ctx = {
      scene,
      colored: null,
      gray: null,
      planeC: new THREE.Plane(new THREE.Vector3(0, -1, 0), 100),
      planeG: new THREE.Plane(new THREE.Vector3(0, 1, 0), -100),
      fillCur: 100,
      lastMood: null,
      lastGrow: live.current.growKey,
      pulseAt: -10,
    }
    ctx.current = state

    const resize = () => {
      const w = wrap.clientWidth || 320
      const h = wrap.clientHeight || 340
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const clock = new THREE.Clock()
    let raf = 0
    let lost = false
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      lost = true
      onFail?.()
    })

    const frame = () => {
      raf = requestAnimationFrame(frame)
      if (lost || document.hidden) return
      const dt = Math.min(clock.getDelta(), 0.1)
      const t = reduce ? 0 : clock.elapsedTime
      const L = live.current
      const c = state.colored
      if (!c) return

      if (state.lastMood !== L.mood) {
        c.setMood(L.mood)
        state.gray?.setMood(L.mood)
        state.lastMood = L.mood
      }
      if (state.lastGrow !== L.growKey) {
        state.lastGrow = L.growKey
        state.pulseAt = clock.elapsedTime
      }

      // fill level: complementary clip planes so colored and gray never overlap
      const f = L.fill === undefined ? 1 : Math.min(1, Math.max(0, L.fill))
      const targetY = f >= 1 ? 100 : f * (c.topY + 0.1)
      state.fillCur += (targetY - state.fillCur) * Math.min(1, dt * 5)
      if (Math.abs(targetY - state.fillCur) < 0.002) state.fillCur = targetY
      state.planeC.constant = state.fillCur
      state.planeG.constant = -state.fillCur
      if (state.gray) state.gray.root.visible = state.fillCur < 50

      for (const fig of [c, state.gray]) {
        if (!fig) continue
        const breathe = L.mood === 'idle' ? Math.sin(t * 2.2) * 0.018 : 0
        fig.body.scale.set(1 - breathe * 0.5, 1 + breathe, 1 - breathe * 0.5)
        const bob = L.mood === 'studying' ? Math.sin(t * 3.2) * 0.018 : L.mood === 'idle' ? Math.sin(t * 2.2 + 0.4) * 0.012 : 0
        fig.head.position.y = 1.15 + bob
        fig.root.rotation.y = Math.sin(t * 0.55) * 0.22
        fig.root.position.y = L.mood === 'happy' ? Math.abs(Math.sin(t * 6)) * 0.14 : 0
        const since = clock.elapsedTime - state.pulseAt
        const pulse = since < 0.7 ? 1 + Math.sin((since / 0.7) * Math.PI) * 0.09 : 1
        fig.root.scale.setScalar(pulse)
        // blink
        const phase = t % 4.2
        fig.eyesOpen.scale.y = L.mood === 'idle' && phase > 4.05 ? 0.12 : L.mood === 'studying' ? 0.85 : 1
        for (const [i, s] of fig.sparkles.entries()) {
          s.rotation.y = t * 1.5 + i
          const k = 1 + Math.sin(t * 2.4 + i * 1.7) * 0.18
          s.scale.y = (i === 0 ? 0.13 : 0.13) * 1.1 * k * (fig.sparkles.length && 1)
        }
        fig.brainMat.emissiveIntensity = L.mood === 'studying' ? 0.25 + Math.sin(t * 3) * 0.18 : 0
      }
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      ctx.current = null
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.isMesh && m.geometry !== sphereGeo) m.geometry.dispose()
      })
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const s = ctx.current
    if (!s) return
    for (const f of [s.colored, s.gray]) {
      if (!f) continue
      s.scene.remove(f.root)
      f.materials.forEach((m) => m.dispose())
    }
    const pal = COLORS.find((x) => x.id === color) ?? COLORS[0]
    s.colored = makeFigure(character, pal, level, s.planeC)
    s.gray = makeFigure(character, GRAY, level, s.planeG)
    s.scene.add(s.gray.root, s.colored.root)
    s.lastMood = null
  }, [character, color, level])

  return (
    <div
      ref={wrapRef}
      className={`relative ${className}`}
      style={{ aspectRatio: '320 / 340' }}
      role={title ? 'img' : 'presentation'}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    />
  )
}
