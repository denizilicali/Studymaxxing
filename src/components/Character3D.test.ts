import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { makeFigure } from './Character3D'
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
