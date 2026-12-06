/* Cena 3D da página de vendas: o estudante (pessoa realista, MakeHuman CC0) examinando a paciente na maca. Arraste para girar. */
import { useEffect, useRef, useState } from 'react';

export default function HeroBrinquedo({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    let parar = () => {};
    let vivo = true;
    (async () => {
      try {
        const THREE = await import('three');
        const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js');
        const { RoundedBoxGeometry } = await import('three/examples/jsm/geometries/RoundedBoxGeometry.js');
        const { vivo: cor } = await import('../../osce/brinquedo');
        const { Pessoa } = await import('../../pessoas/pessoa');
        const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
        const el = host.current;
        if (!vivo || !el) return;
        const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
        r.toneMapping = THREE.ACESFilmicToneMapping;
        r.shadowMap.enabled = true;
        r.shadowMap.type = THREE.PCFSoftShadowMap;
        el.appendChild(r.domElement);
        r.domElement.style.touchAction = 'pan-y';
        const cena = new THREE.Scene();
        const pm = new THREE.PMREMGenerator(r);
        cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
        cena.environmentIntensity = 0.45;
        pm.dispose();
        cena.add(new THREE.HemisphereLight(0xffffff, 0xd9cfc2, 1.15));
        const sol = new THREE.DirectionalLight(0xffffff, 2.1);
        sol.position.set(2, 4, 3);
        sol.castShadow = true;
        sol.shadow.mapSize.set(1024, 1024);
        sol.shadow.radius = 4;
        Object.assign(sol.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
        cena.add(sol);

        const plast = (c: number, rough = 0.35) => new THREE.MeshStandardMaterial({ color: cor(c), roughness: rough });
        const bloco = (w: number, h: number, d: number, c: number, x: number, y: number, z: number) => {
          const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(0.04, Math.min(w, h, d) * 0.3)), plast(c));
          m.position.set(x, y, z);
          m.castShadow = m.receiveShadow = true;
          cena.add(m);
          return m;
        };
        // chão redondo e maca em blocos
        const chao = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.08, 48), plast(0xdfe8f2, 0.6));
        chao.position.y = -0.04;
        chao.receiveShadow = true;
        cena.add(chao);
        bloco(1.5, 0.12, 0.62, 0x4e8fb5, 0, 0.62, 0);
        bloco(1.42, 0.06, 0.56, 0xf2f5f8, 0, 0.71, 0);
        for (const x of [-0.62, 0.62]) for (const z of [-0.24, 0.24]) bloco(0.07, 0.56, 0.07, 0x9aa6b2, x, 0.3, z);
        bloco(0.36, 0.08, 0.5, 0xffffff, -0.52, 0.79, 0);
        // monitor ao fundo
        bloco(0.05, 1.1, 0.05, 0x9aa6b2, -1.05, 0.55, -0.55);
        const tela = bloco(0.46, 0.32, 0.06, 0x263238, -1.05, 1.2, -0.55);
        const brilhoTela = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.24), new THREE.MeshBasicMaterial({ color: 0x46e08a }));
        brilhoTela.position.set(0, 0, 0.031);
        tela.add(brilhoTela);

        const [paciente, medico] = await Promise.all([Pessoa.criar('paciente-f', { leve: true }), Pessoa.criar('aluno', { leve: true })]);
        if (!vivo) return;
        const quadril = paciente.alturaQuadril;
        paciente.sentar();
        paciente.raiz.position.set(-0.1, 0.74 - (quadril - 0.07), 0.05);
        paciente.raiz.rotation.y = 0.15;
        cena.add(paciente.raiz);
        medico.raiz.position.set(0.62, 0, 0.62);
        medico.raiz.rotation.y = -1.15;
        const I = new THREE.Quaternion();
        const posarMedico = (t: number) =>
          medico.espelhar({
            tronco: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0)),
            cabeca: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0, 0)),
            bracoE: I,
            bracoD: new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.15 + 0.06 * Math.sin(t * 1.3), 0, 0.3)),
            coxaE: I,
            coxaD: I,
            joelhoE: I,
            joelhoD: I,
          });
        posarMedico(0);
        cena.add(medico.raiz);
        for (const p of [paciente, medico]) p.raiz.traverse(o => ((o as unknown as { isMesh?: boolean }).isMesh && ((o.castShadow = true), (o.receiveShadow = true))));

        const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
        cam.position.set(1.6, 1.75, 4.0);
        const ctl = new OrbitControls(cam, r.domElement);
        ctl.target.set(0.15, 0.78, 0.1);
        ctl.enableZoom = false;
        ctl.enablePan = false;
        ctl.enableDamping = true;
        ctl.autoRotate = true;
        ctl.autoRotateSpeed = 0.8;
        ctl.minPolarAngle = 0.6;
        ctl.maxPolarAngle = 1.45;

        const tam = () => {
          const w = el.clientWidth, h = el.clientHeight;
          r.setSize(w, h, false);
          r.domElement.style.width = '100%';
          r.domElement.style.height = '100%';
          cam.aspect = w / Math.max(1, h);
          cam.updateProjectionMatrix();
        };
        tam();
        const ro = new ResizeObserver(tam);
        ro.observe(el);
        let visivel = true;
        const io = new IntersectionObserver(([e]) => (visivel = e.isIntersecting));
        io.observe(el);
        const t0 = performance.now();
        let raf = 0;
        const laco = () => {
          raf = requestAnimationFrame(laco);
          if (!visivel || document.hidden) return;
          const t = (performance.now() - t0) / 1000;
          // respiração da paciente, piscar e o estetoscópio indo e vindo
          paciente.vida(1 / 60, true);
          posarMedico(t);
          medico.expressao({ eyeBlinkLeft: t % 3.7 < 0.12 ? 1 : 0, eyeBlinkRight: t % 3.7 < 0.12 ? 1 : 0 });
          brilhoTela.material.color.setHSL(0.4, 0.7, 0.45 + 0.1 * Math.max(0, Math.sin(t * 7)));
          ctl.update();
          r.render(cena, cam);
        };
        laco();
        parar = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          io.disconnect();
          ctl.dispose();
          r.dispose();
          r.domElement.remove();
        };
      } catch {
        setFalhou(true);
      }
    })();
    return () => {
      vivo = false;
      parar();
    };
  }, []);
  if (falhou) return null;
  return <div ref={host} className={className} aria-label="Ilustração 3D: médico examinando a paciente na maca" role="img" />;
}
