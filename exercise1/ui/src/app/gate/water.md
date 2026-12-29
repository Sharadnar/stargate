# The math behind the gate's water

The water isn't a video or an image. For every pixel, about 30 times a second, the graphics card works out how high the water is there, then how light would hit it.

## 1. Height: add simple waves together

$$z = \text{rings} + \text{interference} + \text{lobes} + \text{noise}$$

| Part             | Idea                                                                            | Formula                                        |
| ---------------- | ------------------------------------------------------------------------------- | ---------------------------------------------- |
| **Rings**        | A ripple spreading from the center, fading as it goes                           | $A\,e^{-\alpha r}\sin(kr - \omega t)$          |
| **Interference** | Four slowly circling sources. Where their waves meet, they add up or cancel out | $\sum A_i \sin(k_i d_i - \omega_i t + \phi_i)$ |
| **Lobes**        | A wide, slow swirl                                                              | $B\,r^3 \sin(3\theta + \omega_\theta t)$       |
| **Noise**        | Smooth randomness that bends the circles, so nothing looks drawn with a compass | Perlin noise in $x$, $y$ and time              |

$r$ is the distance from the center, $d_i$ the distance from source $i$, $k$ sets the wavelength and $\omega$ the speed.

**The waves drift in and out of step.** In deep water, long waves travel faster than short ones: $\omega \propto \sqrt{k}$. Using that rule gives every wave its own rhythm, so there's no obvious loop.

## 2. Light: use the shape, not only the height

- **Slope** (first derivative) says which way the surface faces. That gives the reflections.
- **Curvature** (second derivative) says how sharply it bends. A crest works like a magnifying glass and gathers light into a line, like the bright lines on the floor of a swimming pool.

The shader finds both by comparing the height at each point with the heights just beside it.

## 3. The splash: a spring settling

When the gate opens, a bell-shaped bulge rises, falls back past level and settles, like a weight on a spring:

$$z = e^{-at}\cos(bt)\; e^{-(r/\sigma)^2}$$

It also sends one wave out to the ring.

## FAQ

- **Is it a physics simulation?** No. It adds up known wave shapes, which is much cheaper than simulating a fluid and looks close enough.
- **Why is the distance rounded off at the center?** A plain $\sin(kr)$ has a sharp point at $r = 0$, which lighting shows as a pinched dot. Using $\sqrt{r^2 + \varepsilon}$ for the distance removes it.
- **What if a browser can't run it?** It shows a still blue surface. With reduced motion turned on, the water is drawn once and doesn't move.

The code is in [`water-shader.ts`](water-shader.ts) (the math) and [`water.ts`](water.ts) (starting, stopping and timing it).
