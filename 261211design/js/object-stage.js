/* Product turntable. The fabric skin, service cage, electronics and receiving tray
   are separate meshes in the same coordinate system as the closed product. */
let sharedProduct;
const explodedMount = document.getElementById("object-stage");
const assembledMount = document.getElementById("assembled-stage");
if (explodedMount) window.jangwangStage = installStage(explodedMount, false);
if (assembledMount)
  window.jangwangAssembled = installStage(assembledMount, true);

function installStage(mount, assembled) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const deg = (n) => (n * Math.PI) / 180;
  const TAU = 2 * Math.PI;
  let muted = false,
    readerReduced = false;
  const initialYaw = deg(assembled ? 13 : 12);
  const initialElevation = deg(assembled ? 10 : 13);
  let yaw = initialYaw,
    elevation = initialElevation,
    zoom = 1;
  let render, graphics, resolveReady;
  const ready = new Promise((resolve) => {
    resolveReady = resolve;
  });
  const request = (instant) =>
    render?.(Boolean(instant || reduced.matches || readerReduced));

  const api = {
    ready,
    rotate(degrees) {
      if (Number.isFinite(degrees)) yaw += deg(degrees);
      request(true);
    },
    tilt(degrees) {
      if (Number.isFinite(degrees))
        elevation = clamp(elevation + deg(degrees), deg(-83), deg(83));
      request(true);
    },
    zoom(factor) {
      if (Number.isFinite(factor) && factor > 0)
        zoom = clamp(zoom * factor, 0.62, 2.65);
      request(true);
    },
    reset() {
      yaw = initialYaw;
      elevation = initialElevation;
      zoom = 1;
      request(true);
    },
    setMuted(value) {
      if (muted === Boolean(value)) return;
      muted = Boolean(value);
      request();
    },
    setReducedMotion(value) {
      readerReduced = Boolean(value);
      request(readerReduced);
    },
  };
  reduced.addEventListener("change", () => request(reduced.matches));
  function availability(available) {
    mount.dataset.ready = String(available);
    mount.dataset.state = available ? "ready" : "fallback";
    resolveReady(available);
    window.dispatchEvent(
      new CustomEvent(
        assembled ? "jangwang-assembled-ready" : "jangwang-stage-ready",
        { detail: { available } },
      ),
    );
  }
  function start() {
    mount.dataset.state = "loading";
    initialize().catch(() => {
      graphics?.dispose();
      mount.querySelector("canvas")?.remove();
      render = null;
      availability(false);
    });
  }
  if (assembled && "IntersectionObserver" in window) {
    mount.dataset.state = "waiting";
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          start();
        }
      },
      { rootMargin: "450px 0px" },
    );
    observer.observe(mount);
  } else {
    start();
  }
  return api;

  function buildProduct(T, maxAnisotropy) {
    const scene = new T.Scene();
    let seed = 9471;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    function makeTexture(w, h, paint) {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      paint(c.getContext("2d"), w, h);
      return c;
    }
    function rect(c, x, y, w, h, r, fill, stroke, weight = 1) {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = weight;
        c.stroke();
      }
    }
    function circle(c, x, y, r, fill, stroke, weight = 1) {
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      if (stroke) {
        c.lineWidth = weight;
        c.strokeStyle = stroke;
        c.stroke();
      }
    }
    const boardTexture = makeTexture(1290, 840, (c, w, h) => {
      const p = 150;
      rect(c, 0, 0, w, h, 43, "#124f39");
      c.clip();
      const tone = c.createLinearGradient(0, 0, w, h);
      tone.addColorStop(0, "#326d4e");
      tone.addColorStop(0.46, "#185a40");
      tone.addColorStop(1, "#0b4737");
      c.fillStyle = tone;
      c.fillRect(0, 0, w, h);
      for (let n = 0; n < 15000; n++) {
        c.fillStyle =
          rand() > 0.5 ? "rgba(211,220,123,.075)" : "rgba(1,22,17,.09)";
        c.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
      }
      const bus = (x, y, dx, dy, tracks, spread, side = 1) => {
        for (let k = 0; k < tracks; k++) {
          const off = k * spread,
            turn = side * (0.16 + Math.abs(dy) * 0.19);
          let xx = x * p,
            yy = (y + off) * p;
          c.beginPath();
          c.moveTo(xx, yy);
          c.lineTo((x + dx * 0.32) * p, yy);
          c.lineTo((x + dx * 0.32 + turn) * p, (y + dy + off) * p);
          c.lineTo((x + dx) * p, (y + dy + off) * p);
          c.lineWidth = 1.4 + rand();
          c.strokeStyle = k % 3 ? "#4b8762" : "#70a57b";
          c.globalAlpha = 0.5;
          c.stroke();
          c.globalAlpha = 1;
          circle(c, (x + dx) * p, (y + dy + off) * p, 2.7, "#9eaa74");
          circle(c, (x + dx) * p, (y + dy + off) * p, 1.15, "#2f654e");
        }
      };
      [
        [0.22, 1.32, 2.2, 0.85, 13, 0.048, 1],
        [0.32, 1.12, 2.1, -0.35, 6, 0.048, 1],
        [1.36, 3.5, 2, -0.86, 13, 0.056, 1],
        [1.44, 4.72, 2.22, -0.53, 8, 0.055, 1],
        [3.1, 1.02, 1.83, 1.34, 11, 0.055, 1],
        [3.25, 2.9, 2.22, 0.91, 12, 0.051, 1],
        [4.12, 1.12, 1.48, -0.47, 8, 0.054, 1],
        [3.68, 4.5, 2.32, -0.82, 9, 0.048, 1],
        [5.92, 1.44, 1.2, -0.71, 9, 0.047, 1],
        [5.54, 4.36, 1.11, -0.49, 9, 0.045, 1],
        [2.16, 3.05, -1.3, 1.22, 6, 0.044, -1],
        [2.49, 2.07, -1.35, -0.62, 6, 0.044, -1],
      ].forEach((args) => bus(...args));
      for (let n = 0; n < 220; n++) {
        const x = 22 + rand() * (w - 44),
          y = 18 + rand() * (h - 36);
        circle(c, x, y, rand() * 1.4 + 2.2, "#baad7a");
        circle(c, x, y, 1.1, "#234a38");
      }
      // Gold-plated mounting holes, a dark bore, and an inner rim at the rear edge.
      [
        [0.37, 0.37],
        [6.65, 0.37],
        [0.37, 5.23],
        [6.65, 5.23],
      ].forEach(([a, b]) => {
        const x = a * p,
          y = b * p;
        circle(c, x, y, 35, "#a5b082");
        circle(c, x, y, 29, "#d0ac58");
        circle(c, x, y, 21, "#ebc86c");
        circle(c, x, y, 15.5, "#22392e");
        circle(c, x, y - 1, 12, "#10261f");
        for (let q = 0; q < 8; q++)
          circle(
            c,
            x + 25 * Math.cos((q * TAU) / 8),
            y + 25 * Math.sin((q * TAU) / 8),
            2,
            "#b19752",
          );
      });
      function silk(v, x, y, size = 13) {
        c.fillStyle = "#d9e1b9";
        c.font = "600 " + size + "px monospace";
        c.fillText(v, x * p, y * p);
      }
      silk("Raspberry Pi", 0.66, 3.23, 29);
      silk("GPIO", 2.29, 0.85);
      silk("USB", 7.04, 2.02);
      silk("ETHERNET", 6.91, 3.96);
      silk("HDMI", 3.1, 4.82);
      silk("PWR IN", 0.37, 4.78);
      silk("CAMERA", 4.8, 3.52);
      silk("DISPLAY", 0.37, 1.22);
      const raspberryX = 0.94 * p,
        raspberryY = 2.58 * p;
      c.save();
      c.translate(raspberryX, raspberryY);
      c.strokeStyle = "#e2eac8";
      c.lineWidth = 3;
      [
        [-12, -2],
        [3, -5],
        [17, 0],
        [-15, 11],
        [0, 10],
        [14, 15],
        [-5, 24],
        [7, 27],
        [0, 37],
      ].forEach(([x, y]) => circle(c, x, y, 7, null, "#d6e4b8", 2.5));
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(1, -9);
        c.quadraticCurveTo(s * 24, -11, s * 23, -24);
        c.quadraticCurveTo(s * 10, -26, 1, -9);
        c.stroke();
      }
      c.restore();
      for (let n = 0; n < 33; n++) {
        const x = rand() * 6.3 + 0.3,
          y = rand() * 4.7 + 0.5;
        silk(["C", "R", "U", "J"][n % 4] + (n + 1), x, y, 9);
      }
      // Perimeter cut line of the copper laminate.
      rect(c, 3, 3, w - 6, h - 6, 40, null, "rgba(198,214,149,.6)", 3);
    });

    function texture(surface, color = true) {
      const map = new T.CanvasTexture(surface);
      if (color) map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = maxAnisotropy;
      return map;
    }
    // Broad softboxes appear in the formed metal ports and the rounded case.
    const studio = texture(
      makeTexture(384, 192, (c, w, h) => {
        c.fillStyle = "#8a8c8b";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#e8e9e7";
        c.fillRect(0, 0, w, h * 0.42);
        c.fillStyle = "#fffbef";
        c.fillRect(w * 0.08, h * 0.22, w * 0.2, h * 0.32);
        c.fillStyle = "#f0f6f8";
        c.fillRect(w * 0.63, h * 0.12, w * 0.15, h * 0.43);
        c.fillStyle = "#4e574e";
        c.fillRect(w * 0.38, h * 0.48, w * 0.14, h * 0.33);
      }),
    );
    studio.mapping = T.EquirectangularReflectionMapping;
    scene.environment = studio;
    scene.environmentIntensity = 0.88;
    const sky = new T.HemisphereLight(0xf2f4ed, 0x8e8b83, 1.18);
    scene.add(sky);
    for (const [x, y, z, intensity, color] of [
      [-12, 17, 11, 2.22, 0xfff7ed],
      [12, 6, -7, 1.35, 0xe7f0f3],
      [-5, 4, -12, 0.7, 0xffefcf],
    ]) {
      const key = new T.DirectionalLight(color, intensity);
      key.position.set(x, y, z);
      scene.add(key);
    }

    const material = (color, roughness = 0.64, metalness = 0, extra = {}) =>
      new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });
    const trayMat = material(0xb6b5af, 0.59, 0.1);
    const interior = material(0x272b25, 0.85, 0.04);
    const rubber = material(0x242722, 0.91);
    const sliderMat = material(0x2b2d29, 0.56, 0.13);
    const orange = material(0xef661c, 0.48, 0.09);
    const edge = material(0x67726a, 0.48, 0.54);
    const grain = makeTexture(256, 192, (c, w, h) => {
      const sheen = c.createLinearGradient(0, 0, w * 0.2, h);
      for (const [at, value] of [
        [0, "#e5e6e3"],
        [0.07, "#f8faf8"],
        [0.15, "#c5c7c5"],
        [0.33, "#e9eae7"],
        [0.62, "#d3d6d2"],
        [0.88, "#f4f4ee"],
        [1, "#d0d3cf"],
      ])
        sheen.addColorStop(at, value);
      c.fillStyle = sheen;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 700; i++) {
        c.fillStyle =
          rand() > 0.5 ? "rgba(255,255,249,.17)" : "rgba(66,74,68,.10)";
        c.fillRect(rand() * w, rand() * h, 7 + rand() * 53, 0.7);
      }
    });
    const silver = material(0xc4c7c3, 0.31, 0.76, { map: texture(grain) });
    const tin = material(0xc2c9bb, 0.4, 0.75);
    const brass = material(0xd5b268, 0.34, 0.77);
    const boardSide = material(0x326649, 0.73);
    const ceramic = material(0xb5a787, 0.74, 0.07);

    function group(parent) {
      const g = new T.Group();
      parent.add(g);
      return g;
    }
    function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
      const obj = new T.Mesh(geo, mat);
      obj.position.set(x, y, z);
      parent.add(obj);
      return obj;
    }
    function turned(parent, profile, mat, n = 96) {
      return mesh(
        parent,
        new T.LatheGeometry(
          profile.map(([r, y]) => new T.Vector2(r, y)),
          n,
        ),
        mat,
      );
    }
    function ring(parent, x, y, z, r, tube, mat, n = 72) {
      const obj = mesh(
        parent,
        new T.TorusGeometry(r, tube, 7, n),
        mat,
        x,
        y,
        z,
      );
      obj.rotation.x = Math.PI / 2;
      return obj;
    }
    function rounded(w, h, r) {
      const a = -w / 2,
        b = -h / 2,
        s = new T.Shape();
      s.moveTo(a + r, b);
      s.lineTo(a + w - r, b);
      s.quadraticCurveTo(a + w, b, a + w, b + r);
      s.lineTo(a + w, b + h - r);
      s.quadraticCurveTo(a + w, b + h, a + w - r, b + h);
      s.lineTo(a + r, b + h);
      s.quadraticCurveTo(a, b + h, a, b + h - r);
      s.lineTo(a, b + r);
      s.quadraticCurveTo(a, b, a + r, b);
      return s;
    }
    function plate(parent, w, h, r, thickness, mat, x = 0, y = 0, z = 0) {
      return mesh(
        parent,
        new T.ExtrudeGeometry(rounded(w, h, r), {
          depth: thickness,
          curveSegments: 8,
          bevelEnabled: false,
        }),
        mat,
        x,
        y,
        z,
      );
    }
    const unitBox = new T.BoxGeometry();
    function blocks(parent) {
      const batches = new Map();
      const matrix = new T.Object3D();
      return {
        add(x, y, z, w, h, d, mat) {
          if (!batches.has(mat)) batches.set(mat, []);
          matrix.position.set(x, y, z);
          matrix.scale.set(w, h, d);
          matrix.updateMatrix();
          batches.get(mat).push(matrix.matrix.clone());
        },
        finish() {
          for (const [mat, list] of batches) {
            const unit = new T.InstancedMesh(unitBox, mat, list.length);
            list.forEach((m, i) => unit.setMatrixAt(i, m));
            parent.add(unit);
          }
        },
      };
    }

    const cover = group(scene),
      cage = group(scene),
      tray = group(scene),
      electronics = group(scene);
    const clothSource = makeTexture(256, 256, (c, w, h) => {
      const pixels = c.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const d = (y * w + x) * 4,
            u = ((x + y) * TAU) / 12.8,
            v = ((x - y) * TAU) / 12.8;
          const one = Math.sin(u + 0.22 * Math.sin(v)),
            two = Math.sin(v + 0.18 * Math.cos(u));
          const pile =
            8 * Math.max(one, two) + 4 * one * two + (rand() - 0.5) * 13;
          const value = 46 + pile;
          pixels.data[d] = value * 0.985;
          pixels.data[d + 1] = value;
          pixels.data[d + 2] = value * 0.975;
          pixels.data[d + 3] = 255;
        }
      c.putImageData(pixels, 0, 0);
    });
    const cloth = texture(clothSource);
    cloth.wrapS = T.RepeatWrapping;
    cloth.wrapT = T.RepeatWrapping;
    cloth.repeat.set(15, 4.8);
    const fabricMat = material(0xe8e7e2, 0.98, 0, {
      map: cloth,
      bumpMap: cloth,
      bumpScale: 0.037,
    });
    fabricMat.side = T.DoubleSide;
    const dome = mesh(
      cover,
      new T.SphereGeometry(6.07, 96, 48, 0, TAU, 0, Math.PI * 0.5),
      fabricMat,
    );
    dome.scale.y = 1.15;
    ring(cover, 0, 0.02, 0, 6.035, 0.065, rubber);
    const innerLip = material(0x252820, 0.98);
    turned(
      cover,
      [
        [5.84, 0.26],
        [5.84, 0.03],
        [6.04, 0.01],
        [6.06, 0.1],
      ],
      innerLip,
    );

    // The outer body's underside rounds into a warm grey tray, with an open service well.
    const bottomProfile = [
      [0.01, -3.47],
      [4.12, -3.47],
    ];
    for (let i = 1; i <= 30; i++) {
      const t = i / 30;
      bottomProfile.push([
        4.12 + 1.95 * Math.pow(1 - Math.pow(1 - t, 1.6), 0.74),
        -3.47 + 3.47 * t,
      ]);
    }
    bottomProfile.push([5.91, 0.015], [5.8, -0.07]);
    turned(tray, bottomProfile, trayMat);
    const insideMat = material(0x31362e, 0.87, 0.04, { side: T.DoubleSide });
    turned(
      tray,
      [
        [5.82, -0.07],
        [5.37, -1.2],
        [4.89, -1.86],
        [0.01, -1.87],
      ],
      insideMat,
    );
    ring(tray, 0, -0.055, 0, 5.82, 0.049, rubber);
    ring(tray, 0, -3.485, 0, 3.77, 0.07, rubber);
    for (const [x, z] of [
      [-3.32, -2.1],
      [2.35, -2.1],
      [-3.32, 2.13],
      [2.35, 2.13],
    ]) {
      mesh(
        tray,
        new T.CylinderGeometry(0.125, 0.16, 0.78, 8),
        brass,
        x,
        -1.49,
        z,
      );
      mesh(
        tray,
        new T.CylinderGeometry(0.056, 0.056, 0.02, 8),
        interior,
        x,
        -1.09,
        z,
      );
    }

    const front = group(tray);
    front.position.set(0, -1.3, 5.93);
    front.rotation.x = 0.24;
    plate(front, 2.95, 0.91, 0.42, 0.058, edge, 0, 0, -0.06);
    plate(front, 2.77, 0.77, 0.37, 0.051, interior, 0, 0, 0.002);
    plate(front, 0.88, 0.46, 0.22, 0.035, orange, 0.73, 0, 0.065);
    const thumb = group(front);
    plate(thumb, 1.84, 0.61, 0.29, 0.1, sliderMat, 0, 0, 0.113);
    const ribs = blocks(thumb);
    for (let i = 0; i < 14; i++)
      ribs.add(-0.65 + i * 0.101, 0, 0.223, 0.021, 0.34, 0.017, rubber);
    ribs.finish();
    const indicator = mesh(
      front,
      new T.SphereGeometry(0.092, 16, 10),
      interior,
      1.85,
      0,
      -0.16,
    );
    indicator.scale.set(1, 1, 0.35);
    const rear = group(tray);
    rear.position.set(0, -1.6, -5.67);
    rear.rotation.set(-0.3, Math.PI, 0);
    plate(rear, 1.45, 0.49, 0.23, 0.06, edge);
    plate(rear, 1.29, 0.36, 0.17, 0.055, interior, 0, 0, 0.061);
    plate(rear, 0.95, 0.065, 0.03, 0.029, silver, 0, 0, 0.122);

    // Crossing spiral wires form a separate, completely open service dome.
    const wireParts = [];
    const density = 32;
    for (const hand of [-1, 1])
      for (let j = 0; j < density; j++) {
        const points = [];
        for (let k = 0; k <= 24; k++) {
          const phi = (k * 1.55) / 24,
            theta = (j * TAU) / density + hand * phi * 1.36;
          points.push(
            new T.Vector3(
              5.38 * Math.cos(phi) * Math.sin(theta),
              6.07 * Math.sin(phi),
              5.38 * Math.cos(phi) * Math.cos(theta),
            ),
          );
        }
        wireParts.push(
          new T.TubeGeometry(
            new T.CatmullRomCurve3(points),
            28,
            0.041,
            4,
            false,
          ),
        );
      }
    mesh(cage, T.mergeGeometries(wireParts), material(0x586255, 0.45, 0.42));
    wireParts.forEach((geo) => geo.dispose());
    ring(cage, 0, 0, 0, 5.38, 0.105, interior);
    ring(cage, 0, 0.07, 0, 5.36, 0.04, edge);

    // The board includes separately formed USB shells, open sockets and two GPIO rows.
    const pcb = plate(
      electronics,
      8.6,
      5.6,
      0.27,
      0.14,
      boardSide,
      0,
      -0.145,
      0,
    );
    pcb.rotation.x = -Math.PI / 2;
    const topMap = texture(boardTexture);
    const mainTop = mesh(
      electronics,
      new T.PlaneGeometry(8.6, 5.6),
      material(0xffffff, 0.75, 0.02, {
        map: topMap,
        transparent: true,
        alphaTest: 0.45,
      }),
      0,
      -0.001,
      0,
    );
    mainTop.rotation.x = -Math.PI / 2;
    const bits = blocks(electronics);
    const add = bits.add;
    function steelSocket(x, z, w, l, h, stacked) {
      const wall = 0.072,
        y = h / 2 + 0.02;
      add(x, 0.065, z, w, 0.105, l, silver);
      add(x, h + 0.01, z, w, 0.09, l, silver);
      for (const side of [-1, 1])
        add(x, y, z + (side * l) / 2, w, h, 0.072, silver);
      add(x - w * 0.45, y, z, 0.085, h, l, edge);
      add(x + w * 0.13, y, z, 0.09, h * 0.83, l - 0.13, interior);
      const levels = stacked ? [h * 0.14, h * 0.66] : [h * 0.3];
      if (stacked) add(x, h * 0.5, z, w, 0.065, l, silver);
      for (const level of levels) {
        add(x + w * 0.3, level, z, w * 0.36, 0.1, l - 0.24, sliderMat);
        for (let pin = 0; pin < (stacked ? 4 : 8); pin++) {
          const count = stacked ? 4 : 8;
          add(
            x + w * 0.31,
            level + 0.06,
            z + (pin / (count - 1) - 0.5) * (l - 0.42),
            0.41,
            0.03,
            0.04,
            brass,
          );
        }
      }
      for (const s of [-1, 1])
        add(
          x + w * 0.25,
          h + 0.065,
          z + s * l * 0.275,
          w * 0.18,
          0.012,
          0.082,
          edge,
        );
    }
    steelSocket(3.49, -1.9, 1.77, 1.46, 1.35, true);
    steelSocket(3.49, -0.24, 1.77, 1.46, 1.35, true);
    steelSocket(3.45, 1.64, 1.88, 1.75, 1.3, false);
    add(-1.4, 0.125, -0.06, 1.54, 0.2, 1.54, interior);
    add(1.64, 0.102, -0.25, 0.89, 0.16, 0.89, sliderMat);
    for (let i = 0; i < 14; i++)
      for (const sign of [-1, 1]) {
        const offset = (i / 13 - 0.5) * 0.73;
        add(
          1.64 + offset,
          0.035,
          -0.25 + sign * 0.485,
          0.034,
          0.048,
          0.11,
          tin,
        );
        add(
          1.64 + sign * 0.485,
          0.035,
          -0.25 + offset,
          0.11,
          0.048,
          0.034,
          tin,
        );
      }
    add(-0.9, 0.165, -2.4, 5.1, 0.26, 0.46, interior);
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 2; j++)
        add(
          -3.31 + i * 0.254,
          0.48,
          -2.52 + j * 0.254,
          0.071,
          0.58,
          0.071,
          brass,
        );
    function flatSocket(x, z, w, l, h) {
      add(x, h / 2, z, w, h, l, silver);
      add(x, h * 0.5, z + l / 2 + 0.012, w * 0.83, h * 0.65, 0.035, interior);
      add(x, h * 0.45, z + l / 2 + 0.035, w * 0.62, h * 0.12, 0.025, tin);
    }
    flatSocket(-0.76, 2.33, 1.57, 0.92, 0.56);
    flatSocket(-3.5, 2.42, 0.74, 0.64, 0.33);
    add(1.73, 0.3, 2.15, 0.65, 0.58, 1.27, interior);
    const jack = mesh(
      electronics,
      new T.CylinderGeometry(0.225, 0.225, 0.1, 22),
      rubber,
      1.73,
      0.3,
      2.8,
    );
    jack.rotation.x = Math.PI / 2;
    for (const [x, z, d] of [
      [-3.74, -0.12, 1.76],
      [0.56, 1.64, 1.6],
    ]) {
      add(x, 0.17, z, 0.19, 0.32, d, ceramic);
      add(x + 0.145, 0.17, z, 0.07, 0.28, d - 0.1, rubber);
      for (let i = 0; i < 15; i++)
        add(
          x - 0.15,
          0.035,
          z + (i / 14 - 0.5) * (d - 0.12),
          0.12,
          0.05,
          0.024,
          brass,
        );
    }
    for (const [x, z, n, m] of [
      [-3.12, 0.61, 3, 4],
      [-2.71, 1.39, 3, 4],
      [-1.79, 0.99, 5, 3],
      [0.15, -1.65, 6, 3],
      [1.01, 0.65, 4, 4],
      [-2.94, -1.66, 4, 2],
      [-2.88, 2.1, 2, 3],
    ]) {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const px = x + i * 0.225,
            pz = z + j * 0.21;
          add(px, 0.036, pz, 0.156, 0.06, 0.079, tin);
          add(
            px,
            0.063,
            pz,
            0.088,
            0.055,
            0.082,
            (i + j) % 4 ? ceramic : interior,
          );
        }
    }
    bits.finish();
    function markedChip(x, z, w, d, label, description) {
      const bitmap = makeTexture(256, 256, (c, tw, th) => {
        const grad = c.createLinearGradient(0, 0, tw, th);
        grad.addColorStop(0, "#41443f");
        grad.addColorStop(1, "#292d28");
        c.fillStyle = grad;
        c.fillRect(0, 0, tw, th);
        c.fillStyle = "#252a24";
        c.beginPath();
        c.arc(21, 22, 5, 0, TAU);
        c.fill();
        c.fillStyle = "#a6ada1";
        c.font = "500 19px monospace";
        c.fillText(label, 18, 112);
        c.fillStyle = "#8c9788";
        c.font = "14px monospace";
        c.fillText(description, 18, 139);
      });
      const top = mesh(
        electronics,
        new T.PlaneGeometry(w, d),
        material(0xf4f5f1, 0.83, 0.03, { map: texture(bitmap) }),
        x,
        w > 1 ? 0.226 : 0.184,
        z,
      );
      top.rotation.x = -Math.PI / 2;
    }
    markedChip(-1.4, -0.06, 1.52, 1.52, "PROCESSOR", "ARM CORE");
    markedChip(1.64, -0.25, 0.88, 0.88, "USB / LAN", "CONTROLLER");
    const expansion = group(electronics);
    const ext = blocks(expansion);
    ext.add(-0.78, 1.17, 0, 3.44, 0.14, 2.14, boardSide);
    ext.add(-1.33, 1.33, 0, 0.78, 0.16, 0.7, interior);
    ext.add(0.03, 1.32, 0.09, 0.49, 0.13, 0.36, brass);
    for (const x of [-2.25, 0.69])
      for (const z of [-0.86, 0.86]) {
        ext.add(x, 0.58, z, 0.13, 1.04, 0.13, brass);
        ext.add(x, 1.26, z, 0.16, 0.055, 0.16, brass);
      }
    for (let i = 0; i < 10; i++)
      ext.add(-2.04 + i * 0.267, 1.27, -0.74, 0.12, 0.04, 0.16, tin);
    ext.finish();

    // A soft paper-stage shadow grounds the parts without a horizon in the page.
    const ao = texture(
      makeTexture(128, 128, (c, w, h) => {
        const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        g.addColorStop(0, "rgba(43,39,26,.63)");
        g.addColorStop(0.42, "rgba(59,52,37,.38)");
        g.addColorStop(0.78, "rgba(79,70,51,.10)");
        g.addColorStop(1, "rgba(79,70,51,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      }),
    );
    const shadow = mesh(
      scene,
      new T.PlaneGeometry(16.5, 15.3),
      new T.MeshBasicMaterial({
        map: ao,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        toneMapped: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    const footShade = mesh(
      scene,
      new T.PlaneGeometry(12.3, 11.6),
      new T.MeshBasicMaterial({
        map: ao,
        transparent: true,
        opacity: 0.67,
        depthWrite: false,
        side: T.DoubleSide,
        toneMapped: false,
      }),
    );
    footShade.rotation.x = -Math.PI / 2;
    return { scene, tray, electronics, cage, cover, thumb, shadow, footShade };
  }

  async function initialize() {
    const T = await import("../vendor/three-stage.min.js");
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    if (!gl) {
      availability(false);
      return;
    }
    const renderer = new T.WebGLRenderer({
      canvas,
      context: gl,
      alpha: true,
      antialias: true,
    });
    graphics = renderer;
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    const camera = new T.PerspectiveCamera(32, 1, 0.25, 220);
    canvas.style.cssText =
      "display:block;width:100%;height:100%;touch-action:none;cursor:grab";
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "group");
    canvas.setAttribute(
      "aria-label",
      assembled ? "잔광 완성 모형" : "잔광 분해 모형",
    );
    mount.append(canvas);
    // Build the meshes and texture sources once. Each canvas draws its own pose
    // into its own framebuffer and retains its own camera and gesture state.
    const { scene, tray, electronics, cage, cover, thumb, shadow, footShade } =
      (sharedProduct ??= buildProduct(
        T,
        Math.min(8, renderer.capabilities.getMaxAnisotropy()),
      ));
    const spread = assembled ? 0 : 1;
    const focusY = assembled ? 1.72 : 0.67;
    const targetX = assembled ? 0 : -0.35;
    const frameWidth = assembled ? 14.8 : 26;
    const frameHeight = assembled ? 13.35 : 25.5;

    let width = 0,
      height = 0,
      pixelRatio = 0,
      raf = 0,
      slide = muted ? 1 : 0,
      last = 0;
    function dimensions(force = false) {
      const rect = mount.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width)),
        h = Math.max(1, Math.round(rect.height));
      // Bound the multisampled framebuffer on high-density phones and wide displays.
      const ratio = Math.min(
        devicePixelRatio || 1,
        2,
        Math.sqrt(1_300_000 / (w * h)),
      );
      if (!force && w === width && h === height && ratio === pixelRatio)
        return false;
      width = w;
      height = h;
      pixelRatio = ratio;
      renderer.setDrawingBufferSize(width, height, pixelRatio);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      return true;
    }
    function draw(now, instant) {
      const end = muted ? 1 : 0;
      const dt = clamp(now - last, 1, 70);
      last = now;
      const factor = instant ? 1 : 1 - Math.exp(-dt / 95);
      slide += (end - slide) * factor;
      if (Math.abs(end - slide) < 0.002) slide = end;
      cage.visible = electronics.visible = !assembled;
      tray.position.set(3.3 * spread, -5.3 * spread, 0);
      electronics.position.set(3.3 * spread, -1.25 + 0.14 * spread, 0);
      cage.position.set(3.3 * spread, 2.9 * spread, 0);
      cover.position.set(-6.15 * spread, 4.46 * spread, -0.35 * spread);
      thumb.position.x = 0.4 - slide * 0.83;
      shadow.position.set(3.3 * spread, -3.5 - 5.3 * spread, 0.12);
      shadow.visible = footShade.visible = elevation > -0.035;
      footShade.position.copy(shadow.position);
      footShade.position.y += 0.009;
      const radius =
        (Math.max(frameHeight, frameWidth / camera.aspect) /
          (2 * Math.tan(deg(camera.fov / 2))) +
          3.55) /
        zoom;
      const planar = radius * Math.cos(elevation);
      camera.position.set(
        targetX + planar * Math.sin(yaw),
        focusY + radius * Math.sin(elevation),
        planar * Math.cos(yaw),
      );
      camera.lookAt(targetX, focusY, 0);
      renderer.render(scene, camera);
      return slide !== end;
    }
    function animate(time) {
      raf = 0;
      if (draw(time, readerReduced || reduced.matches))
        raf = requestAnimationFrame(animate);
    }
    const renderScene = (instant) => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (draw(performance.now(), instant))
        raf = requestAnimationFrame(animate);
    };
    render = renderScene;
    dimensions();
    request(true);
    new ResizeObserver(() => {
      if (render && dimensions()) request(true);
    }).observe(mount);

    // Gestures are captured only when they start on the visible product surface.
    const pointers = new Map();
    let pinch = 0;
    const distance = () => {
      const [a, b] = pointers.values();
      return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    canvas.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      canvas.focus({ preventScroll: true });
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) pinch = distance();
      canvas.style.cursor = "grabbing";
    });
    canvas.addEventListener("pointermove", (event) => {
      const old = pointers.get(event.pointerId);
      if (!old) return;
      const dx = event.clientX - old.x,
        dy = event.clientY - old.y;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) {
        const d = distance();
        if (pinch > 1) zoom = clamp((zoom * d) / pinch, 0.62, 2.65);
        pinch = d;
      } else if (pointers.size === 1) {
        yaw -= (dx * 4.4) / Math.max(250, width);
        elevation = clamp(
          elevation + (dy * 3.3) / Math.max(240, height),
          deg(-83),
          deg(83),
        );
      }
      request(true);
    });
    function release(event) {
      pointers.delete(event.pointerId);
      pinch = distance();
      if (!pointers.size) canvas.style.cursor = "grab";
    }
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
      canvas.addEventListener(type, release);
    canvas.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      switch (event.key) {
        case "ArrowLeft":
          api.rotate(-15);
          break;
        case "ArrowRight":
          api.rotate(15);
          break;
        case "ArrowUp":
          api.tilt(10);
          break;
        case "ArrowDown":
          api.tilt(-10);
          break;
        case "+":
        case "=":
          api.zoom(1.15);
          break;
        case "-":
        case "_":
          api.zoom(1 / 1.15);
          break;
        case "Home":
          api.reset();
          break;
        default:
          return;
      }
      event.preventDefault();
    });
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
      render = null;
      availability(false);
    });
    canvas.addEventListener("webglcontextrestored", () => {
      render = renderScene;
      dimensions(true);
      request(true);
      availability(true);
    });
    // Resolve only after the first real camera render has been submitted.
    availability(!gl.isContextLost());
  }
}
