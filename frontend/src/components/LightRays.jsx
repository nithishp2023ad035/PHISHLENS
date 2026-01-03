import { useEffect, useMemo, useState } from 'react';

const originMap = {
  'top-center': '50% 0%',
  'top-left': '0% 0%',
  'top-right': '100% 0%',
  right: '100% 50%',
  left: '0% 50%',
  'bottom-center': '50% 100%',
  'bottom-right': '100% 100%',
  'bottom-left': '0% 100%'
};

export default function LightRays({
  raysOrigin = 'top-center',
  raysColor = '#ffffff',
  raysSpeed = 1,
  lightSpread = 0.5,
  rayLength = 1.0,
  pulsating = false,
  fadeDistance = 1.0,
  saturation = 1.0,
  followMouse = false,
  mouseInfluence = 0.5,
  noiseAmount = 0.0,
  distortion = 0.0,
  className = ''
}) {
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (!followMouse) return undefined;

    const handler = (e) => {
      const { innerWidth, innerHeight } = window;
      const dx = e.clientX - innerWidth / 2;
      const dy = e.clientY - innerHeight / 2;
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      setRotation(angle * mouseInfluence);
    };

    window.addEventListener('mousemove', handler);
    return () => window.removeEventListener('mousemove', handler);
  }, [followMouse, mouseInfluence]);

  const style = useMemo(
    () => ({
      '--rays-color': raysColor,
      '--rays-speed': raysSpeed,
      '--light-spread': lightSpread,
      '--ray-length': rayLength,
      '--fade-distance': fadeDistance,
      '--saturation': saturation,
      '--noise-amount': noiseAmount,
      '--distortion': distortion,
      '--rays-rotation': rotation,
      '--rays-origin': originMap[raysOrigin] || originMap['top-center']
    }),
    [raysColor, raysSpeed, lightSpread, rayLength, fadeDistance, saturation, noiseAmount, distortion, rotation, raysOrigin]
  );

  return (
    <div
      className={`rays-bg ${pulsating ? 'pulsating' : ''} ${className}`.trim()}
      style={style}
      aria-hidden
    />
  );
}
