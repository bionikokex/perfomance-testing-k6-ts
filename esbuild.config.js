const esbuild = require('esbuild');
const path = require('path');

const isWatch = process.argv.includes('--watch');

const buildOptions = {
  entryPoints: [
    'src/scenarios/smoke-test.ts',
    'src/scenarios/load-test.ts',
    'src/scenarios/stress-test.ts',
    'src/scenarios/spike-test.ts',
    'src/scenarios/soak-test.ts',
    'src/scenarios/mixed-workload.ts',
  ],
  bundle: true,
  outdir: 'dist/scenarios',
  target: 'es2020',
  format: 'cjs',
  platform: 'browser',
  minify: false,
  sourcemap: true,
  sourcesContent: false,
  metafile: true,
  external: ['k6'],
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  logLevel: 'info',
};

async function build() {
  try {
    if (isWatch) {
      const ctx = await esbuild.context(buildOptions);
      await ctx.watch();
      console.log('Watching for changes...');
    } else {
      const result = await esbuild.build(buildOptions);
      
      if (result.metafile) {
        const outputs = Object.keys(result.metafile.outputs);
        console.log(`\n✅ Build completed successfully!`);
        console.log(`📦 Generated ${outputs.length} bundle(s):`);
        outputs.forEach(output => {
          const size = result.metafile.outputs[output].bytes;
          console.log(`   - ${path.basename(output)} (${formatBytes(size)})`);
        });
      }
    }
  } catch (error) {
    console.error('Build failed:', error);
    process.exit(1);
  }
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

build();
