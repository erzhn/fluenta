'use client'
import confetti from 'canvas-confetti'

export function triggerConfetti() {
  confetti({
    particleCount: 60,
    spread: 55,
    origin: { x: 0, y: 0.7 },
    colors: ['#2C56D8', '#FFD25E', '#5CC48D', '#FF9F85'],
  })
  confetti({
    particleCount: 60,
    spread: 55,
    origin: { x: 1, y: 0.7 },
    colors: ['#2C56D8', '#FFD25E', '#5CC48D', '#FF9F85'],
  })
  setTimeout(() => {
    confetti({
      particleCount: 30,
      spread: 80,
      origin: { x: 0.5, y: 0.5 },
      shapes: ['star'],
      colors: ['#FFD25E', '#FFEFC2', '#2C56D8'],
      scalar: 1.5,
    })
  }, 250)
}
