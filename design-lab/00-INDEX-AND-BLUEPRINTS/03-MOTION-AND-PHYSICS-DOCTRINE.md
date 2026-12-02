# Blueprint 03: Motion & Physics Doctrine (`Web + After Effects`)
- **Easings:** Expressive Enter `cubic-bezier(0.22, 1, 0.36, 1)`, Snappy Exit `cubic-bezier(0.4, 0, 1, 1)`, Spring Solver `y + k1*y' + k2*y'' = x + k3*x'`.
- **Frame-Rate Independence:** `damp(a, b, lambda, dt) = a + (b - a) * (1 - Math.exp(-lambda * dt))`.
- **Damped Harmonic Oscillator Classification:** Damping ratio $\zeta = c / (2\sqrt{km})$ — underdamped ($\zeta < 1$), critically damped ($\zeta = 1$), overdamped ($\zeta > 1$); guard `mass >= 0.05`, `stiffness >= 1`, `damping >= 0`.
- **Authoritative Citations & MIT References:**
  - Motion Docs (Spring Transitions): https://motion.dev/docs/spring
  - Josh W. Comeau — *A Friendly Introduction to Spring Physics*: https://www.joshwcomeau.com/animation/a-friendly-introduction-to-spring-physics/
  - Maxime Heckel — *The Physics Behind Spring Animations*: https://blog.maximeheckel.com/posts/the-physics-behind-spring-animations/
  - `KhaledSMQ/Rk4thSpring` (MIT), `magic-spells/physics-engine` (MIT), `tommyjepsen/apparat-ui` (`CreativeSpringPhysics`, MIT)
