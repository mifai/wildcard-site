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

  const topics = [
    ['contact', 'General inquiry', 'M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-6 4V5a1 1 0 0 1 1-1ZM8 9h8M8 13h5'],
    ['support', 'Technical support', 'M3 15v-3a9 9 0 0 1 18 0v4q0 5-6 5h-3M3 12h4v6H5a2 2 0 0 1-2-2ZM21 12h-4v6h3'],
    ['sales', 'Sales and licensing', 'M3 3h9l10 10-9 9L3 12ZM9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z'],
    ['partners', 'Partnerships', 'M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2M17 3a4 4 0 0 1 0 8M18 14q4 1 4 6']
  ]
  const icon = path => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
  const dialog = document.createElement('dialog')
  dialog.id = 'contact-dialog'
  dialog.setAttribute('aria-labelledby', 'contact-title')
  dialog.innerHTML = `
    <form method="dialog">
      <button type="button" class="contact-close" aria-label="Close contact form">${icon('M5 5l14 14M19 5 5 19')}</button>
      <div class="contact-topics">
        <h2 id="contact-title">Contact Tederix</h2>
        <fieldset>
          <legend>Choose a topic</legend>
          ${topics.map(([id, label, path]) => `
            <label>
              <input type="radio" name="topic" value="${id}">
              ${icon(path)}${label}
            </label>`).join('')}
        </fieldset>
        <div class="contact-direct">
          <span aria-live="polite"></span>
          <button type="button" aria-label="Copy email address" title="Copy email address">
            ${icon('M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2ZM5 16q-2 0-2-2V5q0-2 2-2h9q2 0 2 2')}
          </button>
          <small role="status"></small>
        </div>
      </div>
      <div class="contact-fields">
        <label>Your name<input name="name" autocomplete="name" maxlength="100" required></label>
        <label>Your email<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
        <label>Subject<input name="subject" maxlength="160" required></label>
        <label>Message<textarea name="message" rows="5" maxlength="8000" required></textarea></label>
        <div class="contact-verification"></div>
        <div class="contact-actions">
          <small role="status" id="contact-notice"></small>
          <button type="submit" aria-describedby="contact-notice">Send message ${icon('M3 12h17m-7-7 7 7-7 7')}</button>
        </div>
      </div>
    </form>`
  document.body.append(dialog)
  const confirmation = document.createElement('div')
  confirmation.className = 'contact-confirmation'
  confirmation.setAttribute('role', 'status')
  document.body.append(confirmation)
  let confirmationTimer
  function clearConfirmation() {
    clearTimeout(confirmationTimer)
    confirmation.textContent = ''
  }
  const form = dialog.querySelector('form')
  const topic = form.elements.namedItem('topic')
  const address = dialog.querySelector('.contact-direct span')
  const feedback = dialog.querySelector('.contact-direct small')
  const notice = dialog.querySelector('#contact-notice')
  const verification = form.querySelector('.contact-verification')
  const live = location.protocol === 'https:' && (location.hostname === 'tederix.com' ||
    location.hostname === 'tederix.pages.dev' || location.hostname.endsWith('.tederix.pages.dev'))
  let sending = false
  let token = ''
  let widget
  let loader

  function loadTurnstile() {
    if (!loader) {
      loader = new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        script.onload = () => window.turnstile?.render ? resolve() : script.onerror()
        script.onerror = () => {
          loader = null
          script.remove()
          reject()
        }
        document.head.append(script)
      })
    }
    return loader
  }
  function verificationFailed() {
    token = ''
    delete notice.dataset.verifying
    notice.textContent = 'Verification failed. Try again or use the email address shown.'
  }
  async function verify() {
    token = ''
    try {
      await loadTurnstile()
      if (!dialog.open || sending) return
      if (widget !== undefined) window.turnstile.remove(widget)
      widget = window.turnstile.render(verification, {
        sitekey: '0x4AAAAAAG4EYwEmwIPuZ70x',
        action: 'contact',
        'response-field': false,
        appearance: 'interaction-only',
        size: form.querySelector('textarea').clientWidth < 300 ? 'compact' : 'flexible',
        theme: document.body.classList.contains('dark') ? 'dark' : 'light',
        callback: value => {
          token = value
          if (notice.dataset.verifying) {
            delete notice.dataset.verifying
            notice.textContent = ''
            form.requestSubmit()
          }
        },
        'before-interactive-callback': () => verification.scrollIntoView({block: 'nearest'}),
        'expired-callback': () => { token = '' },
        'error-callback': verificationFailed,
        'timeout-callback': verificationFailed
      })
    } catch {
      verificationFailed()
    }
  }
  function updateAddress() {
    address.textContent = topic.value + '@tederix.com'
    feedback.textContent = ''
  }
  form.querySelector('fieldset').addEventListener('change', updateAddress)
  form.addEventListener('input', () => {
    if (!live || sending) return
    delete notice.dataset.verifying
    notice.textContent = ''
  })
  dialog.querySelector('.contact-direct button').addEventListener('click', async () => {
    const email = address.textContent
    try {
      await navigator.clipboard.writeText(email)
      if (email === address.textContent) feedback.textContent = 'Address copied'
    } catch {
      if (email !== address.textContent) return
      window.getSelection().selectAllChildren(address)
      feedback.textContent = 'Copy the selected address'
    }
  })
  function openContact(category) {
    clearConfirmation()
    showNav(false)
    if (!sending) {
      topic.value = category
      updateAddress()
      notice.textContent = live ? '' : 'Preview only. Sending is disabled.'
    }
    dialog.showModal()
    dialog.scrollTop = 0
    if (live && !sending) verify()
  }
  document.querySelectorAll('[data-contact]').forEach(button => {
    button.addEventListener('click', () => {
      if (compact.matches && nav.contains(button)) menu.focus()
      if (location.hostname === 'mifai.github.io') {
        location.href = 'https://tederix.com/?contact=' + button.dataset.contact
        return
      }
      openContact(button.dataset.contact)
    })
  })
  const directTopic = new URLSearchParams(location.search).get('contact')
  if (live && topics.some(([id]) => id === directTopic)) openContact(directTopic)
  dialog.querySelector('.contact-close').addEventListener('click', () => dialog.close())
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close()
  })
  dialog.addEventListener('close', () => {
    delete notice.dataset.verifying
    if (widget !== undefined) window.turnstile.remove(widget)
    widget = undefined
    token = ''
  })
  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (!live || sending || notice.dataset.verifying) return
    if (!token) {
      notice.textContent = 'Verifying…'
      notice.dataset.verifying = 'true'
      verify()
      return
    }
    const data = Object.fromEntries(new FormData(form))
    const fields = form.querySelectorAll('fieldset, .contact-fields input, textarea, [type=submit]')
    sending = true
    for (const field of fields) field.disabled = true
    notice.textContent = 'Sending…'
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, token }),
        signal: AbortSignal.timeout(30000)
      })
      if (response.status === 204 || response.status === 202) {
        dialog.close()
        form.reset()
        confirmation.textContent = response.status === 204 ? 'Message sent. Thank you!' : 'Message queued for delivery.'
        confirmationTimer = setTimeout(clearConfirmation, 3500)
      } else if (response.status === 400) {
        notice.textContent = 'Check your email address and fill in all fields.'
      } else if (response.status === 403) {
        verificationFailed()
      } else {
        notice.textContent = 'Could not send. Try again or use the email address shown.'
      }
    } catch {
      notice.textContent = 'Could not confirm delivery. Your draft is still here.'
    } finally {
      sending = false
      for (const field of fields) field.disabled = false
      if (dialog.open) verify()
    }
  })
})()
