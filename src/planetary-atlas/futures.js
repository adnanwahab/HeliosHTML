export const modelNote =
  'Each city has 4,096 simulated residents. We test 10 levels of policy reach (20–92%) against 10 levels of participation (40–81.4%). By 2050, everyone reached who takes part counts as benefiting. Without the policy, that added benefit is zero.';

const residents = 4096;
const runs = 100;
const bytes = runs * Uint32Array.BYTES_PER_ELEMENT;

// Use the same unsigned 32-bit hash and integer thresholds on both backends.
// Each person keeps their two independent scores across all 100 scenarios.
function score(x) {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return ((x ^ (x >>> 16)) >>> 16) * 1000;
}

function cpuCounts(offset) {
  const counts = new Uint32Array(runs);
  for (let person = 0; person < residents; person++) {
    const id = offset + 2 * person;
    const access = score(id);
    const interest = score(id + 1);
    for (let row = 0; row < 10; row++) {
      if (access >= (200 + 80 * row) * 65536) continue;
      for (let col = 0; col < 10; col++) {
        if (interest < (400 + 46 * col) * 65536) counts[10 * row + col]++;
      }
    }
  }
  return counts;
}

const shader = `
@group(0) @binding(0) var<storage, read> cityOffset: u32;
@group(0) @binding(1) var<storage, read_write> counts: array<atomic<u32>, ${runs}>;

fn score(value: u32) -> u32 {
  var x = (value ^ (value >> 16u)) * 0x7feb352du;
  x = (x ^ (x >> 15u)) * 0x846ca68bu;
  return ((x ^ (x >> 16u)) >> 16u) * 1000u;
}

@compute @workgroup_size(64)
fn main(@builtin(workgroup_id) team: vec3u, @builtin(local_invocation_index) lane: u32) {
  let scenario = team.x;
  let reach = (200u + 80u * (scenario / 10u)) * 65536u;
  let participation = (400u + 46u * (scenario % 10u)) * 65536u;
  var total = 0u;
  for (var person = lane; person < ${residents}u; person += 64u) {
    let id = cityOffset + 2u * person;
    if (score(id) < reach && score(id + 1u) < participation) { total += 1u; }
  }
  atomicAdd(&counts[scenario], total);
}`;

let setup;
async function initialize() {
  const adapter = await globalThis.navigator?.gpu?.requestAdapter();
  if (!adapter) return null;
  const device = await adapter.requestDevice();
  device.lost.then(() => {
    setup = undefined;
  });
  const pipeline = await device.createComputePipelineAsync({
    layout: 'auto',
    compute: { module: device.createShaderModule({ code: shader }), entryPoint: 'main' },
  });
  return { device, pipeline };
}

async function gpuCounts({ device, pipeline }, offset) {
  const usage = GPUBufferUsage;
  const input = device.createBuffer({ size: 4, usage: usage.STORAGE | usage.COPY_DST });
  const output = device.createBuffer({ size: bytes, usage: usage.STORAGE | usage.COPY_SRC });
  const readback = device.createBuffer({ size: bytes, usage: usage.MAP_READ | usage.COPY_DST });
  try {
    device.queue.writeBuffer(input, 0, new Uint32Array([offset]));
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [input, output].map((buffer, binding) => ({ binding, resource: { buffer } })),
    });
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, group);
    pass.dispatchWorkgroups(runs);
    pass.end();
    encoder.copyBufferToBuffer(output, 0, readback, 0, bytes);
    device.queue.submit([encoder.finish()]);
    await readback.mapAsync(GPUMapMode.READ);
    const counts = new Uint32Array(readback.getMappedRange()).slice();
    if (counts.some((n) => n === 0 || n > residents)) throw new Error('Invalid scenario counts');
    return counts;
  } finally {
    input.destroy();
    output.destroy();
    readback.destroy();
  }
}

export async function simulate(seed) {
  const offset = Math.imul(seed, 0x9e3779b1) >>> 0;
  const gpu = await (setup ??= initialize().catch(() => null));
  const counts = gpu && (await gpuCounts(gpu, offset).catch(() => null));
  return {
    runs: Array.from(counts || cpuCounts(offset), (n) => n / residents),
    engine: counts ? 'WebGPU' : 'CPU',
  };
}
