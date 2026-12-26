import { clientEntry, type Handle } from 'remix/component'

// Drawings move only while they are on screen: data-in starts their CSS animation (surat.css), leaving the screen resets it.
// Without this script every drawing simply stands complete.
export const Alive = clientEntry(import.meta.url, function Alive(handle: Handle) {
  handle.queueTask(() => {
    let seen = new IntersectionObserver((entries) => {
      for (let { target, isIntersecting, intersectionRatio } of entries) {
        if (!isIntersecting) target.removeAttribute('data-in')
        else if (intersectionRatio >= 0.45) target.setAttribute('data-in', '')
      }
    }, { threshold: [0, 0.45] })
    for (let drawing of document.querySelectorAll('.draw')) seen.observe(drawing)
    document.documentElement.dataset.motion = 'on'
    // /#privasi and the like open that sheet, so each one can be linked to.
    let open = () => {
      let sheet = document.getElementById(location.hash.slice(1))
      if (sheet?.matches('.sheet:not(:popover-open)')) sheet.showPopover()
    }
    open()
    addEventListener('hashchange', open)
  })
  return () => null
})
