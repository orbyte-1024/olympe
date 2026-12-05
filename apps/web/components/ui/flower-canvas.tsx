"use client"

import { useRef, useState } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import type { Group } from "three"

type FlowerCanvasProps = {
  animate: boolean
}

const flowers = [
  { x: -0.65, y: 0.8, scale: 0.95, phase: 0, petals: 8, color: "#7158c8" },
  { x: 0.1, y: -0.42, scale: 1.3, phase: 1.4, petals: 7, color: "#e84122" },
  { x: 0.95, y: 0.38, scale: 0.82, phase: 2.5, petals: 9, color: "#f29b18" },
  { x: -0.3, y: -1.05, scale: 0.7, phase: 3.1, petals: 6, color: "#f2ede4" },
  { x: -1.2, y: 0.1, scale: 0.7, phase: 4.2, petals: 6, color: "#e84122" },
  { x: 0.6, y: 1.55, scale: 0.65, phase: 0.75, petals: 8, color: "#7158c8" },
  { x: 1, y: -1.25, scale: 0.72, phase: 2.9, petals: 7, color: "#f29b18" },
]

const fallbackFlowers = [
  { x: 65, y: 38, scale: 0.95, petals: 8, color: "#7158c8" },
  { x: 112, y: 86, scale: 1.3, petals: 7, color: "#e84122" },
  { x: 130, y: 45, scale: 0.82, petals: 9, color: "#f29b18" },
  { x: 80, y: 133, scale: 0.7, petals: 6, color: "#f2ede4" },
  { x: 48, y: 78, scale: 0.7, petals: 6, color: "#e84122" },
  { x: 110, y: 24, scale: 0.65, petals: 8, color: "#7158c8" },
  { x: 130, y: 135, scale: 0.72, petals: 7, color: "#f29b18" },
]

function Bloom({
  x,
  y,
  scale,
  phase,
  petals,
  petalColor,
  animate,
}: {
  x: number
  y: number
  scale: number
  phase: number
  petals: number
  petalColor: string
  animate: boolean
}) {
  const groupRef = useRef<Group>(null)

  useFrame(({ clock }) => {
    if (!animate || !groupRef.current) return
    const time = clock.elapsedTime + phase
    groupRef.current.rotation.z = Math.sin(time * 0.65) * 0.055
    groupRef.current.rotation.x = Math.cos(time * 0.5) * 0.025
    groupRef.current.position.y = y + Math.sin(time * 0.8) * 0.035
  })

  return (
    <group ref={groupRef} position={[x, y, 0]} scale={scale}>
      {Array.from({ length: petals }, (_, index) => (
        <group key={index} rotation-z={(index / petals) * Math.PI * 2}>
          <mesh position={[0, 0.23, 0]} scale={[0.17, 0.3, 0.075]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color={petalColor} roughness={0.48} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.02, 0.1]} scale={0.15}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color="#f4b52e" roughness={0.55} />
      </mesh>
    </group>
  )
}

function FlowerGarden({ animate }: FlowerCanvasProps) {
  return (
    <>
      <ambientLight intensity={1.7} />
      <directionalLight position={[2, 4, 5]} intensity={2.2} />
      {flowers.map((flower) => (
        <Bloom
          key={`${flower.x}-${flower.y}`}
          {...flower}
          petalColor={flower.color}
          animate={animate}
        />
      ))}
    </>
  )
}

export default function FlowerCanvas({ animate }: FlowerCanvasProps) {
  const [isThreeReady, setIsThreeReady] = useState(false)

  return (
    <>
      {!isThreeReady && (
        <svg
          viewBox="0 0 180 180"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {fallbackFlowers.map((flower) => (
            <g
              key={`${flower.x}-${flower.y}`}
              transform={`translate(${flower.x} ${flower.y}) scale(${flower.scale})`}
              fill={flower.color}
            >
              {Array.from({ length: flower.petals }, (_, index) => (
                <ellipse
                  key={index}
                  cx="0"
                  cy="-15"
                  rx="5"
                  ry="13"
                  transform={`rotate(${index * (360 / flower.petals)})`}
                />
              ))}
              <circle r="4.5" fill="#f4b52e" />
            </g>
          ))}
        </svg>
      )}
      <Canvas
        aria-hidden="true"
        camera={{ position: [0, 0, 7], fov: 40 }}
        className="block h-full w-full"
        dpr={[1, 1.25]}
        frameloop={animate ? "always" : "demand"}
        gl={{ alpha: true, antialias: false, powerPreference: "low-power", stencil: false }}
        onCreated={() => setIsThreeReady(true)}
      >
        <FlowerGarden animate={animate} />
      </Canvas>
    </>
  )
}
