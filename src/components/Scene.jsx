// The little moving drawings: a food truck (sign-in), a steamer (dinner is ready), a
// recipe tin (empty cookbook) and ingredients that hop (food seasons). They are SVG
// files that move by themselves; opened as `file.svg#still` they stand still, which is
// what Reduce motion asks for. The full headers they come from are in docs/headers.

import { useFunPrefs } from '../lib/funPrefs'
import truck from '../assets/scenes/food-truck.svg'
import steamer from '../assets/scenes/steamer.svg'
import tin from '../assets/scenes/recipe-tin.svg'
import parade from '../assets/scenes/parade.svg'

const SCENES = {
  truck: { src: truck, width: 860, height: 530 },
  steamer: { src: steamer, width: 560, height: 500 },
  tin: { src: tin, width: 565, height: 450 },
  parade: { src: parade, width: 930, height: 285 },
}

export default function Scene({ name, size, style }) {
  const { mode } = useFunPrefs()
  const { src, width, height } = SCENES[name]
  return <img src={mode === 'full' ? src : src + '#still'} width={width} height={height} alt="" draggable="false"
    style={{ display: 'block', width: '100%', maxWidth: size, height: 'auto', margin: '0 auto', ...style }} />
}
