/**
 * PRNG determinista del proyecto (mulberry32) + draws gaussianos.
 * mulberry32 es la MISMA implementación bit-exacta que usa el shoe — vive
 * aquí para que simuladores (trip risk MC, variance paths) compartan la
 * fuente sin duplicarla.
 */

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Generador N(0,1) determinista por seed vía Box-Muller. Cachea el segundo
 * valor del par para no desperdiciar draws.
 */
export function makeGaussian(seed: number): () => number {
  const rng = mulberry32(seed)
  let spare: number | null = null

  return () => {
    if (spare !== null) {
      const value = spare
      spare = null
      return value
    }
    // Box-Muller: u1 ∈ (0,1] para evitar log(0)
    const u1 = 1 - rng()
    const u2 = rng()
    const radius = Math.sqrt(-2 * Math.log(u1))
    const theta = 2 * Math.PI * u2
    spare = radius * Math.sin(theta)
    return radius * Math.cos(theta)
  }
}
