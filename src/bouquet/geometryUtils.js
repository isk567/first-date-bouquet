import * as THREE from 'three';

/**
 * Builds an indexed BufferGeometry from a parametric surface function fn(u, v) -> THREE.Vector3
 * u runs [0, 1] across uSegments; v runs [0, 1] across vSegments.
 */
export function buildParametricGeometry(fn, uSegments = 24, vSegments = 32) {
  const geometry = new THREE.BufferGeometry();
  const vertexCount = (uSegments + 1) * (vSegments + 1);
  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices = [];

  const pt = new THREE.Vector3();
  let pIdx = 0;
  let uvIdx = 0;

  for (let iv = 0; iv <= vSegments; iv++) {
    const v = iv / vSegments;
    for (let iu = 0; iu <= uSegments; iu++) {
      const u = iu / uSegments;
      fn(u, v, pt);
      positions[pIdx++] = pt.x;
      positions[pIdx++] = pt.y;
      positions[pIdx++] = pt.z;

      uvs[uvIdx++] = u;
      uvs[uvIdx++] = v;
    }
  }

  const stride = uSegments + 1;
  for (let iv = 0; iv < vSegments; iv++) {
    for (let iu = 0; iu < uSegments; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Creates a tapered organic stem along a 3D CatmullRomCurve3
 */
export function buildTaperedStemGeometry(points, radiusBottom = 0.032, radiusTop = 0.02, tubularSegments = 24, radialSegments = 8) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const geometry = new THREE.BufferGeometry();

  const positions = [];
  const uvs = [];
  const indices = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);
    const r = THREE.MathUtils.lerp(radiusBottom, radiusTop, t);

    for (let j = 0; j <= radialSegments; j++) {
      const theta = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      vertex.x = P.x + r * (cos * N.x + sin * B.x);
      vertex.y = P.y + r * (cos * N.y + sin * B.y);
      vertex.z = P.z + r * (cos * N.z + sin * B.z);

      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(j / radialSegments, t);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Merges an array of { geometry, matrix, color? } into a single BufferGeometry to minimize draw calls on mobile.
 */
export function mergeTransformedGeometries(items, includeUV = true, includeColor = false) {
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMat = new THREE.Matrix3();
  const defaultColor = new THREE.Color('#ffffff');
  let vertexOffset = 0;

  for (let i = 0; i < items.length; i++) {
    const { geometry, matrix, color } = items[i];
    const posAttr = geometry.attributes.position;
    const normAttr = geometry.attributes.normal;
    const uvAttr = geometry.attributes.uv;
    const colAttr = geometry.attributes.color;
    const idxAttr = geometry.index;

    if (matrix) normalMat.getNormalMatrix(matrix);
    const itemCol = color || defaultColor;

    for (let k = 0; k < posAttr.count; k++) {
      v.fromBufferAttribute(posAttr, k);
      if (matrix) v.applyMatrix4(matrix);
      positions.push(v.x, v.y, v.z);

      if (normAttr) {
        n.fromBufferAttribute(normAttr, k);
        if (matrix) n.applyMatrix3(normalMat).normalize();
        normals.push(n.x, n.y, n.z);
      } else {
        normals.push(0, 1, 0);
      }

      if (includeUV) {
        if (uvAttr) uvs.push(uvAttr.getX(k), uvAttr.getY(k));
        else uvs.push(0, 0);
      }

      if (includeColor) {
        if (colAttr) colors.push(colAttr.getX(k), colAttr.getY(k), colAttr.getZ(k));
        else colors.push(itemCol.r, itemCol.g, itemCol.b);
      }
    }

    if (idxAttr) {
      const arr = idxAttr.array;
      for (let k = 0; k < arr.length; k++) {
        indices.push(arr[k] + vertexOffset);
      }
    } else {
      for (let k = 0; k < posAttr.count; k++) {
        indices.push(k + vertexOffset);
      }
    }

    vertexOffset += posAttr.count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setIndex(indices);
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  if (includeUV) merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (includeColor) merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return merged;
}

// Deterministic pseudo-random generator for consistent botanical uniqueness
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth animation helpers
export function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function smoothRange(t, start, end) {
  if (t <= start) return 0;
  if (t >= end) return 1;
  const x = (t - start) / (end - start);
  return x * x * (3 - 2 * x);
}

export function easeOutCubic(x) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

export function easeOutQuart(x) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 4);
}

export function easeOutBack(x, overshoot = 1.15) {
  const t = clamp01(x);
  const c1 = overshoot;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

export function easeInOutCubic(x) {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
