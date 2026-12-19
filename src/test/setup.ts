import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { setReference } from '@/api/referenceApi'
import { reference } from './fixtures'

// The app loads these once after sign-in (ReferenceGate); tests start with them loaded
beforeEach(() => setReference(reference))

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

// jsdom has <dialog> but not its modal methods; the app's Dialog opens with showModal()
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false
  }
}
