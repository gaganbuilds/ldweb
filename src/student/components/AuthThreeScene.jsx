import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function AuthThreeScene() {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isSmallScreen = window.innerWidth < 768;
    if (prefersReducedMotion || isSmallScreen) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 700;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 0, 11);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xd5ee69, 0.55);
    scene.add(ambientLight);
    const pointLight = new THREE.PointLight(0x4ee0b5, 2.2, 30);
    pointLight.position.set(4, 5, 6);
    scene.add(pointLight);

    const rootGroup = new THREE.Group();
    rootGroup.position.set(1.6, 0.2, 0);
    scene.add(rootGroup);

    // Central illuminated knowledge core
    const coreGeo = new THREE.IcosahedronGeometry(1.45, 1);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x4ee0b5,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(coreMesh);

    const innerGeo = new THREE.OctahedronGeometry(0.82, 0);
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0xd5ee69,
      emissive: 0x079b7a,
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.2,
      transparent: true,
      opacity: 0.82,
    });
    const innerMesh = new THREE.Mesh(innerGeo, innerMat);
    rootGroup.add(innerMesh);

    // Orbiting knowledge nodes + connecting pathways
    const nodePositions = [
      new THREE.Vector3(-2.6, 1.9, -0.8),
      new THREE.Vector3(2.4, 2.1, -1.2),
      new THREE.Vector3(-2.8, -1.7, 0.7),
      new THREE.Vector3(2.7, -1.5, 0.9),
      new THREE.Vector3(0.1, 2.9, 0.4),
      new THREE.Vector3(-0.3, -2.7, -0.6),
    ];

    const nodeGeo = new THREE.SphereGeometry(0.14, 16, 16);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0xd5ee69, transparent: true, opacity: 0.9 });
    const nodeMeshes = nodePositions.map((pos) => {
      const m = new THREE.Mesh(nodeGeo, nodeMat);
      m.position.copy(pos);
      rootGroup.add(m);
      return m;
    });

    const linePoints = [];
    nodePositions.forEach((p, idx) => {
      linePoints.push(new THREE.Vector3(0, 0, 0), p);
      const next = nodePositions[(idx + 1) % nodePositions.length];
      linePoints.push(p, next);
    });
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x4ee0b5, transparent: true, opacity: 0.22 });
    const lines = new THREE.LineSegments(lineGeo, lineMat);
    rootGroup.add(lines);

    // Ambient floating digital particles
    const particleCount = 130;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 16;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xd5ee69,
      size: 0.055,
      transparent: true,
      opacity: 0.55,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    let targetX = 0;
    let targetY = 0;
    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.65;
      targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.45;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 600;
      const h = container.clientHeight || 700;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let elapsed = 0;
    const tick = () => {
      elapsed += 0.008;
      coreMesh.rotation.y += 0.003;
      coreMesh.rotation.x += 0.0015;
      innerMesh.rotation.y -= 0.005;
      innerMesh.rotation.z += 0.002;
      lines.rotation.y += 0.0015;
      particles.rotation.y = elapsed * 0.06;

      nodeMeshes.forEach((m, idx) => {
        m.position.y = nodePositions[idx].y + Math.sin(elapsed * 2 + idx) * 0.14;
      });

      rootGroup.rotation.y += (targetX - rootGroup.rotation.y) * 0.04;
      rootGroup.rotation.x += (targetY - rootGroup.rotation.x) * 0.04;

      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(tick);
    };
    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      coreGeo.dispose();
      coreMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  );
}
