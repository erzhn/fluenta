'use client'
import confetti from 'canvas-confetti'

export function triggerConfetti() {
  confetti({
    particleCount: 60,
    spread: 55,
    origin: { x: 0, y: 0.7 },
    colors: ['#1C1633', '#FFE14A', '#D9360F', '#B9AEDD'],
  })
  confetti({
    particleCount: 60,
    spread: 55,
    origin: { x: 1, y: 0.7 },
    colors: ['#1C1633', '#FFE14A', '#D9360F', '#B9AEDD'],
  })
  setTimeout(() => {
    confetti({
      particleCount: 30,
      spread: 80,
      origin: { x: 0.5, y: 0.5 },
      shapes: ['star'],
      colors: ['#FFE14A', '#FFF0A3', '#D9360F'],
      scalar: 1.5,
    })
  }, 250)
}
