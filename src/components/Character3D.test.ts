import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { growthScales, makeFigure } from './Character3D'
import { getGrowth, growthValue } from '../lib/growth'
import { CHARACTERS } from '../lib/types'

const pal = { fill: '#BEE0F6', deep: '#92C6EA' }

describe('3D character eyes', () => {
  for (const { id } of CHARACTERS) {
    it(`${id}: blinking squashes each eye in place (eye center does not move)`, () => {
      const fig = makeFigure(id, pal, 3, new THREE.Plane(new THREE.Vector3(0, -1, 0), 100))
      expect(fig.eyeGroups).toHaveLength(2)
      for (const g of fig.eyeGroups) {
        fig.root.updateMatrixWorld(true)
        const before = new THREE.Box3().setFromObject(g)
        const c0 = before.getCenter(new THREE.Vector3())
        g.scale.y = 0.12
        fig.root.updateMatrixWorld(true)
        const after = new THREE.Box3().setFromObject(g)
        const c1 = after.getCenter(new THREE.Vector3())
        expect(Math.abs(c1.y - c0.y)).toBeLessThan(0.01)
        expect(after.max.y - after.min.y).toBeLessThan((before.max.y - before.min.y) * 0.5)
        g.scale.y = 1
      }
    })
  }
})

describe('live growth', () => {
  const H = 3_600_000
  it('growth value rises continuously within a level and across levels', () => {
    const vals = [0, 0.5 * H, 1 * H, 2 * H, 3 * H, 10 * H, 20 * H].map((t) => growthValue(getGrowth(t)))
    expect(vals[0]).toBe(1)
    expect(vals[1]).toBeCloseTo(1.5)
    expect(vals[2]).toBe(2)
    expect(vals[3]).toBeCloseTo(2.5)
    expect(vals[5]).toBe(5)
    expect(vals[6]).toBe(5)
    for (let i = 1; i < vals.length; i++) expect(vals[i]).toBeGreaterThanOrEqual(vals[i - 1])
  })
  it('head, dome and brain scale up smoothly with growth', () => {
    const a = growthScales(1)
    const b = growthScales(1.5)
    const c = growthScales(2)
    expect(b.head).toBeGreaterThan(a.head)
    expect(b.head).toBeLessThan(c.head)
    expect(b.brain).toBeGreaterThan(a.brain)
    expect(growthScales(5).brain).toBeGreaterThan(growthScales(4).brain)
    expect(growthScales(99).head).toBeCloseTo(growthScales(5).head)
  })
})
