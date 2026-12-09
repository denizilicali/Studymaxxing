import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { COLORS } from '../lib/types'
import type { Mood } from '../lib/types'
import type { Props } from './CharacterSvg'

const HEAD_SCALE = [1, 1.1, 1.2, 1.3, 1.4]
const CRANIUM_SCALE = [1, 1.06, 1.12, 1.18, 1.25]
/** The brain itself starts small inside its dome and fills it at max growth. */
const BRAIN_MIN = 0.55
const BRAIN_MAX = 1.15

const lerpTable = (table: number[], p: number) => {
  const x = Math.min(table.length, Math.max(1, p)) - 1
  const i = Math.min(table.length - 2, Math.floor(x))
  return table[i] + (table[i + 1] - table[i]) * (x - i)
}
/** Visual scales for a continuous growth value (1..5). */
export function growthScales(p: number) {
  const t = (Math.min(5, Math.max(1, p)) - 1) / 4
  return { head: lerpTable(HEAD_SCALE, p), cran: lerpTable(CRANIUM_SCALE, p), brain: BRAIN_MIN + (BRAIN_MAX - BRAIN_MIN) * t }
}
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
  eyeGroups: THREE.Group[]
  cran: THREE.Group
  brain: THREE.Group
  setMood: (m: Mood) => void
  brainMat: THREE.MeshPhysicalMaterial
  materials: THREE.Material[]
  sparkles: THREE.Mesh[]
  topY: number
  squash: Record<Mood, number>
}

export function makeFigure(character: Props['character'], pal: Pal, level: number, plane: THREE.Plane): Figure {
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
  const glossy = (hex: string) => reg(new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 }))
  const bodyM = clay(pal.fill)
  const deepM = clay(pal.deep)
  const lightM = clay(mixHex(pal.fill, '#ffffff', 0.65))
  const pinkM = clay('#FFB3CC')
  const cheekM = clay('#FF9DB8', 0.8)
  const whiteM = clay('#FFFFFF')
  const orangeM = clay(ORANGE, 0.5)
  const darkM = reg(new THREE.MeshStandardMaterial({ color: INK, roughness: 0.22 }))
  const shineM = reg(new THREE.MeshBasicMaterial({ color: '#ffffff' }))
  const glowM = reg(new THREE.MeshBasicMaterial({ color: '#7FF4FF' }))

  const ell = (parent: THREE.Object3D, m: THREE.Material, s: V3, p: V3, rot?: V3) => {
    const mesh = new THREE.Mesh(sphereGeo, m)
    mesh.scale.set(...s)
    mesh.position.set(...p)
    if (rot) mesh.rotation.set(...rot)
    parent.add(mesh)
    return mesh
  }
  const rbox = (parent: THREE.Object3D, m: THREE.Material, size: V3, r: number, p: V3) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], 6, r), m)
    mesh.position.set(...p)
    parent.add(mesh)
    return mesh
  }
  const cone = (parent: THREE.Object3D, m: THREE.Material, r: number, h: number, p: V3, rot: V3) => {
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(r, h, 40), m)
    mesh.position.set(...p)
    mesh.rotation.set(...rot)
    parent.add(mesh)
    return mesh
  }

  const root = new THREE.Group()
  const body = new THREE.Group()
  const head = new THREE.Group()
  root.add(body, head)
  head.position.set(0, 1.15, 0)

  const cat = character === 'cat'
  const dog = character === 'dog'
  const alien = character === 'alien'
  const robot = character === 'robot'
  const penguin = character === 'penguin'
  const fox = character === 'fox'

  // ---- body, limbs, tails
  if (alien) {
    ell(body, bodyM, [0.5, 0.62, 0.42], [0, 0.62, 0])
    for (const sx of [-1, 1]) ell(body, bodyM, [0.1, 0.42, 0.1], [sx * 0.58, 0.62, 0.08], [0, 0, sx * 0.4])
  } else if (robot) {
    rbox(body, bodyM, [1.2, 1.0, 0.9], 0.28, [0, 0.62, 0])
    ell(body, glowM, [0.13, 0.13, 0.05], [0, 0.7, 0.46])
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.38, 8, 16), deepM)
      arm.position.set(sx * 0.8, 0.62, 0.05)
      arm.rotation.z = sx * 0.25
      body.add(arm)
    }
  } else {
    ell(body, bodyM, fox ? [0.74, 0.66, 0.66] : [0.8, 0.66, 0.7], [0, 0.64, 0])
    if (penguin) ell(body, whiteM, [0.52, 0.5, 0.3], [0, 0.6, 0.46])
    if (penguin) {
      ell(body, deepM, [0.13, 0.42, 0.28], [-0.84, 0.62, 0], [0, 0, 0.35])
      ell(body, deepM, [0.13, 0.42, 0.28], [0.84, 0.62, 0], [0, 0, -0.35])
    } else {
      ell(body, bodyM, [0.2, 0.26, 0.2], [-0.8, 0.58, 0.24])
      ell(body, bodyM, [0.2, 0.26, 0.2], [0.8, 0.58, 0.24])
    }
  }
  const feetM = penguin ? orangeM : fox ? clay('#3A2E48') : deepM
  ell(root, feetM, [0.3, 0.11, 0.42], [-0.4, 0.09, 0.34])
  ell(root, feetM, [0.3, 0.11, 0.42], [0.4, 0.09, 0.34])
  if (cat) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.5, 0.35, -0.55),
      new THREE.Vector3(1.0, 0.45, -0.65),
      new THREE.Vector3(1.25, 0.95, -0.5),
      new THREE.Vector3(1.2, 1.3, -0.35),
    ])
    body.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.12, 16, false), bodyM))
    ell(body, bodyM, [0.12, 0.12, 0.12], [1.2, 1.3, -0.35])
  }
  if (dog) {
    ell(body, bodyM, [0.11, 0.38, 0.11], [0.12, 0.92, -0.72], [-0.7, 0, -0.2])
    ell(body, lightM, [0.8 * 0.55, 0.5, 0.3], [0, 0.55, 0.5])
  }
  if (fox) {
    ell(body, bodyM, [0.3, 0.3, 0.78], [0, 0.78, -0.95], [-2.5, 0, 0])
    ell(body, whiteM, [0.3, 0.3, 0.3], [0, 1.22, -1.55])
    ell(body, whiteM, [0.46, 0.44, 0.24], [0, 0.56, 0.52])
  }
  if (robot) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 10), deepM)
    stem.position.set(0, 1.5, -0.55)
    body.add(stem)
    ell(body, glowM, [0.07, 0.07, 0.07], [0, 1.68, -0.55])
  }

  // ---- head
  const dims: Record<string, { s: V3; cy: number }> = {
    cat: { s: [1, 0.92, 0.95], cy: 0.8 },
    dog: { s: [1, 0.92, 0.95], cy: 0.8 },
    alien: { s: [1.06, 0.88, 0.92], cy: 0.84 },
    robot: { s: [0.95, 0.75, 0.7], cy: 0.75 },
    penguin: { s: [0.92, 1.0, 0.9], cy: 0.85 },
    fox: { s: [1.02, 0.84, 0.95], cy: 0.76 },
  }
  const { s: hsz, cy } = dims[character]
  if (robot) rbox(head, bodyM, [1.9, 1.5, 1.4], 0.4, [0, cy, 0])
  else ell(head, bodyM, hsz, [0, cy, 0])
  const surfZ = (x: number, y: number) => {
    if (robot) return hsz[2]
    const v = 1 - (x / hsz[0]) ** 2 - ((y - cy) / hsz[1]) ** 2
    return hsz[2] * Math.sqrt(Math.max(0.02, v))
  }

  if (cat) {
    for (const sx of [-1, 1]) {
      cone(head, bodyM, 0.34, 0.6, [sx * 0.58, 1.5, -0.02], [0, 0, -sx * 0.4])
      cone(head, pinkM, 0.2, 0.4, [sx * 0.58, 1.46, 0.1], [0, 0, -sx * 0.4])
      for (const dy of [0.05, -0.05]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6), deepM)
        w.position.set(sx * 0.95, cy - 0.25 + dy, 0.45)
        w.rotation.z = Math.PI / 2 + sx * dy * 2.5
        head.add(w)
      }
    }
  }
  if (dog) {
    for (const sx of [-1, 1]) ell(head, deepM, [0.25, 0.58, 0.18], [sx * 1.0, 0.7, -0.04], [0, 0, sx * 0.22])
    ell(head, deepM, [0.2, 0.26, 0.08], [0.42, cy + 0.02, 0.78], [0, 0, 0.2])
  }
  if (fox) {
    for (const sx of [-1, 1]) {
      cone(head, bodyM, 0.38, 0.85, [sx * 0.58, 1.46, -0.02], [0, 0, -sx * 0.32])
      cone(head, whiteM, 0.22, 0.55, [sx * 0.58, 1.42, 0.1], [0, 0, -sx * 0.32])
      cone(head, clay('#3A2E48'), 0.15, 0.3, [sx * 0.74, 1.8, -0.02], [0, 0, -sx * 0.32])
      ell(head, whiteM, [0.36, 0.2, 0.22], [sx * 0.8, cy - 0.34, 0.38], [0, 0, sx * 0.5])
    }
  }
  if (robot) {
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.22, 32), deepM)
      ear.position.set(sx * 1.0, cy, 0)
      ear.rotation.z = Math.PI / 2
      head.add(ear)
    }
    rbox(head, glossy('#1B2038'), [1.55, 1.05, 0.14], 0.12, [0, cy, 0.68])
  }
  if (alien) {
    for (const sx of [-1, 1]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 10), deepM)
      st.position.set(sx * 0.95, 1.7, 0)
      st.rotation.z = -sx * 0.4
      head.add(st)
      ell(head, reg(new THREE.MeshBasicMaterial({ color: '#8CFFB8' })), [0.09, 0.09, 0.09], [sx * 1.07, 2.0, 0])
    }
  }

  // face
  const face = new THREE.Group()
  head.add(face)
  const ex = robot ? 0.38 : alien ? 0.44 : penguin ? 0.3 : 0.38
  const ey = alien ? cy - 0.06 : robot ? cy + 0.08 : cy - 0.06
  const ez = robot ? 0.8 : penguin ? 0.93 : surfZ(ex, ey) * (alien ? 0.94 : 0.97)
  if (penguin) ell(head, whiteM, [0.74, 0.62, 0.32], [0, cy - 0.12, 0.62])

  const eyeDark = robot ? glowM : darkM
  const eyesOpen = new THREE.Group()
  const eyesPaused = new THREE.Group()
  const eyesHappy = new THREE.Group()
  const eyeGroups: THREE.Group[] = []
  const brows = new THREE.Group()
  face.add(eyesOpen, eyesPaused, eyesHappy, brows)
  for (const sx of [-1, 1]) {
    const g = new THREE.Group()
    g.position.set(sx * ex, ey, ez)
    if (alien) {
      ell(g, darkM, [0.27, 0.38, 0.1], [0, 0, 0], [0, 0, sx * 0.45])
      ell(g, shineM, [0.06, 0.06, 0.03], [sx * -0.03, 0.12, 0.09])
      ell(g, shineM, [0.025, 0.025, 0.02], [sx * 0.07, -0.1, 0.09])
    } else if (robot) {
      ell(g, glowM, [0.12, 0.14, 0.04], [0, 0, 0])
    } else {
      ell(g, darkM, [0.085, 0.1, 0.05], [0, 0, 0])
      ell(g, shineM, [0.028, 0.028, 0.02], [0.026, 0.035, 0.04])
      ell(g, shineM, [0.013, 0.013, 0.01], [-0.02, -0.03, 0.04])
    }
    eyesOpen.add(g)
    eyeGroups.push(g)
    if (!alien) {
      const closed = new THREE.Mesh(torusGeo(0.08, 0.018, Math.PI), eyeDark)
      closed.position.set(sx * ex, ey + 0.02, ez)
      closed.rotation.z = Math.PI
      eyesPaused.add(closed)
      const happy = new THREE.Mesh(torusGeo(0.08, 0.018, Math.PI), eyeDark)
      happy.position.set(sx * ex, ey - 0.03, ez)
      eyesHappy.add(happy)
      const brow = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.17, 8), eyeDark)
      brow.position.set(sx * ex, ey + 0.17, ez - 0.02)
      brow.rotation.z = Math.PI / 2 + sx * 0.18
      brows.add(brow)
    }
  }

  if (!alien && !robot) {
    for (const sx of [-1, 1]) {
      const cxp = 0.62
      const cyp = cy - 0.3
      ell(face, cheekM, [0.16, 0.1, 0.05], [sx * cxp, cyp, surfZ(cxp, cyp) * 0.93], [0, sx * 0.6, 0])
    }
  }

  // muzzle, noses, beak
  let mouthZ = surfZ(0, cy - 0.34) * 0.99
  let mouthY = cy - 0.36
  if (dog) {
    ell(face, lightM, [0.4, 0.3, 0.42], [0, cy - 0.3, 0.7])
    ell(face, darkM, [0.13, 0.095, 0.085], [0, cy - 0.12, 1.08])
    mouthZ = 1.06
    mouthY = cy - 0.44
  }
  if (fox) {
    ell(face, whiteM, [0.3, 0.24, 0.42], [0, cy - 0.26, 0.74])
    ell(face, darkM, [0.075, 0.06, 0.06], [0, cy - 0.17, 1.12])
    mouthZ = 1.06
    mouthY = cy - 0.4
  }
  if (cat) ell(face, clay('#FF8FA8'), [0.06, 0.045, 0.04], [0, cy - 0.22, surfZ(0, cy - 0.22) * 0.99])
  if (penguin) {
    const beak = cone(face, orangeM, 0.13, 0.26, [0, cy - 0.14, 0.97], [Math.PI / 2, 0, 0])
    beak.scale.set(1.2, 1, 0.6)
  }
  if (alien) {
    mouthY = cy - 0.5
    mouthZ = surfZ(0, mouthY) * 0.97
  }
  if (robot) {
    mouthY = cy - 0.27
    mouthZ = 0.79
  }

  const mouths = { idle: new THREE.Group(), studying: new THREE.Group(), paused: new THREE.Group(), happy: new THREE.Group() }
  if (!penguin) {
    const mm = robot ? glowM : darkM
    const small = alien ? 0.6 : 1
    const smile = (r: number, tube = 0.016) => {
      const m = new THREE.Mesh(torusGeo(r * small, tube, Math.PI), mm)
      m.rotation.z = Math.PI
      return m
    }
    const idle = smile(0.075)
    idle.position.set(0, mouthY + 0.05, mouthZ)
    mouths.idle.add(idle)
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.11 * small, 8), mm)
    line.rotation.z = Math.PI / 2
    line.position.set(0, mouthY, mouthZ)
    mouths.studying.add(line)
    const big = smile(0.115)
    big.position.set(0, mouthY + 0.08, mouthZ)
    mouths.paused.add(big)
    const rim = smile(0.11, 0.018)
    rim.position.set(0, mouthY + 0.03, mouthZ + 0.01)
    mouths.happy.add(rim)
    if (!robot) {
      const open = ell(mouths.happy, clay('#FF8FA8'), [0.11 * small, 0.075, 0.04], [0, mouthY - 0.02, mouthZ])
      open.scale.y = 0.075
    }
    if (dog) ell(mouths.happy, clay('#FF7F9E'), [0.1, 0.13, 0.05], [0, mouthY - 0.14, mouthZ - 0.02])
  }
  face.add(mouths.idle, mouths.studying, mouths.paused, mouths.happy)

  // glasses at higher levels
  if (lv >= 4) {
    const glassM = reg(new THREE.MeshStandardMaterial({ color: '#7C5CBF', roughness: 0.4 }))
    const gr = alien ? 0.32 : 0.2
    for (const sx of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(gr, 0.024, 12, 40), glassM)
      ring.position.set(sx * ex, ey, ez + (alien ? 0.08 : 0.02))
      head.add(ring)
    }
    const bridge = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16, Math.PI), glassM)
    bridge.position.set(0, ey + 0.1, ez + 0.04)
    head.add(bridge)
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
  brain.scale.setScalar(growthScales(lv).brain)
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
    paused: [alien ? eyesOpen : eyesPaused, mouths.paused],
    happy: [alien ? eyesOpen : eyesHappy, mouths.happy],
  }
  const all = [eyesOpen, eyesPaused, eyesHappy, brows, mouths.idle, mouths.studying, mouths.paused, mouths.happy]
  const setMood = (m: Mood) => {
    for (const o of all) o.visible = parts[m].includes(o)
  }
  setMood('idle')
  const squash: Record<Mood, number> = alien
    ? { idle: 1, studying: 0.8, paused: 0.12, happy: 0.55 }
    : { idle: 1, studying: 0.85, paused: 1, happy: 1 }

  return { root, head, body, eyesOpen, eyeGroups, cran, brain, setMood, brainMat, materials, sparkles, topY, squash }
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
  progress: number
  level: number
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
  grow: number
  lastMood: Mood | null
  lastGrow: number
  pulseAt: number
}

export default function Character3D({ character, color, level, progress, mood = 'idle', growKey = 0, className = '', title, fill, onFail }: Props & { onFail?: () => void }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const live = useRef<Live>({ progress: progress ?? level, level, mood, fill, growKey })
  live.current = { progress: progress ?? level, level, mood, fill, growKey }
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
      grow: live.current.progress,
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
    const onLost = (e: Event) => {
      e.preventDefault()
      lost = true
      onFail?.()
    }
    canvas.addEventListener('webglcontextlost', onLost)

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

      // smooth, continuous growth: head, dome and brain scale with progress inside the level
      state.grow += (L.progress - state.grow) * Math.min(1, dt * 2.5)
      if (Math.abs(L.progress - state.grow) < 0.0005) state.grow = L.progress
      const gs = growthScales(state.grow)
      for (const fig of [c, state.gray]) {
        if (!fig) continue
        fig.head.scale.setScalar(gs.head)
        fig.cran.scale.setScalar(gs.cran)
        fig.brain.scale.setScalar(gs.brain)
      }
      c.topY = 1.15 + gs.head * (1.5 + 0.78 * gs.cran)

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
        const eyeY = L.mood === 'idle' && phase > 4.05 ? 0.12 : fig.squash[L.mood]
        for (const g of fig.eyeGroups) g.scale.y = eyeY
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
      canvas.removeEventListener('webglcontextlost', onLost)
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
