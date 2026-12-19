(() => {
  const nav = document.querySelector('#nav')
  const menu = document.querySelector('header .menu')
  const products = nav.querySelector('.products')
  const trigger = products.querySelector('.products-toggle')
  const list = products.querySelector('.product-list')
  const compact = matchMedia('(max-width:940px)')
  let hoverTimer
  let hoverOpened = false

  function showProducts(open, hover = false) {
    clearTimeout(hoverTimer)
    hoverOpened = hover
    trigger.setAttribute('aria-expanded', String(open))
    list.hidden = !open
  }

  function showNav(open) {
    if (!open) showProducts(false)
    nav.classList.toggle('open', open)
    menu.setAttribute('aria-expanded', String(open))
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  }

  menu.addEventListener('click', event => {
    const open = !nav.classList.contains('open')
    showNav(open)
    if (open && event.detail === 0) trigger.focus()
  })
  trigger.addEventListener('click', event => showProducts(list.hidden || (hoverOpened && event.detail > 0)))
  trigger.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown') return
    event.preventDefault()
    showProducts(true)
    list.querySelector('a').focus()
  })
  products.addEventListener('pointerenter', event => {
    if (compact.matches || event.pointerType !== 'mouse') return
    clearTimeout(hoverTimer)
    if (list.hidden) hoverTimer = setTimeout(() => showProducts(true, true), 120)
  })
  products.addEventListener('pointerleave', () => {
    clearTimeout(hoverTimer)
    if (hoverOpened && !list.contains(document.activeElement)) {
      hoverTimer = setTimeout(() => showProducts(false), 180)
    }
  })
  document.addEventListener('click', event => {
    if (menu.contains(event.target) || trigger.contains(event.target)) return
    if (!list.contains(event.target) || event.target.closest('a')) showNav(false)
  })
  document.addEventListener('focusin', event => {
    if (!products.contains(event.target)) showProducts(false)
    if (!nav.contains(event.target) && !menu.contains(event.target)) showNav(false)
  })
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return
    if (!list.hidden) {
      showProducts(false)
      trigger.focus()
    } else if (nav.classList.contains('open')) {
      showNav(false)
      menu.focus()
    }
  })
  compact.addEventListener('change', () => showNav(false))
})()
