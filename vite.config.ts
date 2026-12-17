import { defineConfig, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';
import path from 'path';
import { createRequire } from 'node:module';
import { ensureCompassUiStyles } from './vite-plugin-ensure-compass-ui-styles';

const require = createRequire(import.meta.url);

function resolvePackageDist(packageName: string): string {
  const entryPath = require.resolve(packageName);
  return path.dirname(entryPath);
}

const compassUiDist = resolvePackageDist('@mattermost/compass-ui');
const compassProtoDist = resolvePackageDist('@mattermost/compass-proto');
const compassUiPackageRoot = path.resolve(
  __dirname,
  'node_modules/@mattermost/compass-ui',
);

/** Prefer npm compass-ui over sibling workspace when resolving from file:-linked proto. */
function resolveCompassUiFromNpm(): Plugin {
  return {
    name: 'resolve-compass-ui-from-npm',
    enforce: 'pre',
    async resolveId(source) {
      if (
        source === '@mattermost/compass-ui' ||
        source.startsWith('@mattermost/compass-ui/')
      ) {
        const resolved = await this.resolve(
          source,
          path.join(compassUiPackageRoot, 'package.json'),
          {
            skipSelf: true,
          },
        );
        if (!resolved) {
          throw new Error(
            `Could not resolve "${source}" from installed @mattermost/compass-ui in node_modules. ` +
              'Bump @mattermost/compass-ui in package.json to match ../compass-design.',
          );
        }
        return resolved;
      }
    },
  };
}

const COMPASS_ICON_COMPONENT =
  /^@mattermost\/compass-icons\/components\/[^/]+$/;
const UNWRAPPED_ICON_PREFIX = '\0compass-icon-unwrapped:';

/**
 * compass-icons components are CommonJS (`exports.default = Icon`). Vite 8
 * resolves a default import of CJS to the whole `module.exports` object, so
 * `<MattermostIcon />` would render an object (React error #130). Re-export
 * the real component from a virtual module so only these imports are affected
 * (no global `legacy.inconsistentCjsInterop` flag, which Vite has deprecated).
 *
 * compass-ui ESM also appends `.js` for webpack fullySpecified; strip it so Vite
 * resolves the bare CJS specifier.
 */
function unwrapCompassIconsDefault(): Plugin {
  return {
    name: 'unwrap-compass-icons-default',
    enforce: 'pre',
    async resolveId(source, importer) {
      if (importer?.startsWith(UNWRAPPED_ICON_PREFIX)) return;
      const bare = source.endsWith('.js') ? source.slice(0, -3) : source;
      if (!COMPASS_ICON_COMPONENT.test(bare)) return;
      const resolved = await this.resolve(bare, importer, { skipSelf: true });
      if (!resolved) return;
      return UNWRAPPED_ICON_PREFIX + resolved.id;
    },
    load(id) {
      if (!id.startsWith(UNWRAPPED_ICON_PREFIX)) return;
      const file = JSON.stringify(id.slice(UNWRAPPED_ICON_PREFIX.length));
      return `import mod from ${file};\nexport default mod && mod.default ? mod.default : mod;\n`;
    },
  };
}

function compassPackageDistReload(): Plugin {
  let reloadTimer: ReturnType<typeof setTimeout> | undefined;

  const scheduleReload = (server: ViteDevServer) => {
    clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => {
      server.ws.send({ type: 'full-reload', path: '*' });
    }, 500);
  };

  return {
    name: 'compass-package-dist-reload',
    configureServer(server) {
      server.watcher.add(compassUiDist);
      server.watcher.add(compassProtoDist);
      server.watcher.on('change', (file) => {
        if (
          (file.startsWith(compassUiDist) &&
            /\/(index\.(js|css)|compass-ui\.css)$/.test(file)) ||
          (file.startsWith(compassProtoDist) && /\/index\.(js|css)$/.test(file))
        ) {
          scheduleReload(server);
        }
      });
    },
  };
}

export default defineConfig({
  // Project Pages live at /mattermost-proto-playground/, not the org root.
  // Keep `/` for local `npm run dev` / `vite preview`. BASE_PATH overrides both,
  // e.g. `/` for Cloudflare PR previews, which are also built in GitHub Actions.
  base:
    process.env.BASE_PATH ??
    (process.env.GITHUB_ACTIONS ? '/mattermost-proto-playground/' : '/'),
  plugins: [
    react(),
    svgr(),
    ensureCompassUiStyles(),
    resolveCompassUiFromNpm(),
    unwrapCompassIconsDefault(),
    compassPackageDistReload(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
    // compass-proto is a file: link, so its real path sits in the compass-design
    // repo, which has its own copy of React. Without this the production build
    // bundles two Reacts and hooks from the second one fail with "Cannot read
    // properties of null (reading 'useRef')".
    dedupe: ['react', 'react-dom'],
  },
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: `@use "@/styles/breakpoints" as *;\n@use "@/styles/mixins" as *;\n`,
      },
    },
  },
  // Prebundle npm compass-ui so nested CJS compass-icons get interop. Proto stays
  // excluded — it is a file: link rebuilt by the ensure script.
  optimizeDeps: {
    include: ['@mattermost/compass-ui/**'],
    exclude: ['@mattermost/compass-proto'],
  },
});
