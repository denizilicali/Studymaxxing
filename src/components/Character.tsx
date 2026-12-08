import { lazy, Suspense, useState } from 'react'
import CharacterSvg from './CharacterSvg'
import type { Props } from './CharacterSvg'

const Character3D = lazy(() => import('./Character3D'))

let webgl: boolean | undefined
function supportsWebGL(): boolean {
  if (webgl === undefined) {
    try {
      const c = document.createElement('canvas')
      webgl = !!(c.getContext('webgl2') || c.getContext('webgl'))
    } catch {
      webgl = false
    }
  }
  return webgl
}

/** Real-time 3D character; falls back to the flat SVG art where WebGL isn't available. */
export default function Character(props: Props) {
  const [failed, setFailed] = useState(false)
  const svg = <CharacterSvg {...props} />
  if (failed || !supportsWebGL()) return svg
  return (
    <Suspense fallback={svg}>
      <Character3D {...props} onFail={() => setFailed(true)} />
    </Suspense>
  )
}
