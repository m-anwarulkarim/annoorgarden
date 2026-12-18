import { execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const mobileDir = resolve(__dirname, '..');
const repoRoot = resolve(mobileDir, '..');

function parseArgs(argv) {
	const args = {};
	for (const arg of argv) {
		if (arg.startsWith('--')) {
			const [k, v] = arg.slice(2).split('=');
			args[k] = v ?? 'true';
		}
	}
	return args;
}

function run(cmd, cwd = mobileDir) {
	console.log(`> ${cmd}`);
	execSync(cmd, { cwd, stdio: 'inherit' });
}

const args = parseArgs(process.argv.slice(2));
const variant = args.variant === 'admin' ? 'admin' : 'customer';

const configPath = resolve(mobileDir, 'apps.config.json');
const appsConfig = JSON.parse(readFileSync(configPath, 'utf8'));
const vConfig = appsConfig[variant];

if (!vConfig) {
	throw new Error(`Missing variant "${variant}" in apps.config.json`);
}

const rawBaseUrl = (process.env.SITE_URL || appsConfig.siteUrl || '').trim().replace(/\/+$/, '');
if (!rawBaseUrl) {
	throw new Error('SITE_URL or apps.config.json siteUrl is required.');
}

const appName =
	(variant === 'admin' ? process.env.ADMIN_APP_NAME : process.env.CUSTOMER_APP_NAME)?.trim() ||
	vConfig.appName;

const appId =
	(variant === 'admin' ? process.env.ADMIN_APP_ID : process.env.CUSTOMER_APP_ID)?.trim() ||
	vConfig.appId;

const startPath = vConfig.startPath?.startsWith('/') ? vConfig.startPath : `/${vConfig.startPath || ''}`;
const startUrl = startPath === '/' ? rawBaseUrl : `${rawBaseUrl}${startPath}`;

const capConfig = {
	appId,
	appName,
	webDir: 'www',
	server: {
		url: startUrl,
		cleartext: startUrl.startsWith('http://'),
		androidScheme: 'https',
		errorPath: 'index.html'
	},
	android: {
		allowMixedContent: false,
		backgroundColor: vConfig.backgroundColor || '#ffffff'
	},
	plugins: {
		SplashScreen: {
			launchShowDuration: 1200,
			launchAutoHide: true,
			backgroundColor: vConfig.backgroundColor || '#ffffff',
			showSpinner: true,
			spinnerColor: vConfig.themeColor || '#0f4c3a'
		},
		StatusBar: {
			style: variant === 'admin' ? 'DARK' : 'LIGHT',
			backgroundColor: vConfig.themeColor || '#0f4c3a'
		}
	}
};

writeFileSync(resolve(mobileDir, 'capacitor.config.json'), JSON.stringify(capConfig, null, 2));
console.log(`Prepared capacitor.config.json for [${variant}]: ${appName} (${appId}) -> ${startUrl}`);

// Prepare icon/splash assets for @capacitor/assets
const assetsDir = resolve(mobileDir, 'assets');
mkdirSync(assetsDir, { recursive: true });

const iconCandidates = [
	resolve(assetsDir, variant, 'icon.png'),
	resolve(assetsDir, 'icon.png'),
	resolve(repoRoot, 'static', 'apple-touch-icon.png'),
	resolve(repoRoot, 'static', 'favicon.png')
];

const chosenIcon = iconCandidates.find((p) => existsSync(p));
if (chosenIcon) {
	copyFileSync(chosenIcon, resolve(assetsDir, 'icon.png'));
	copyFileSync(chosenIcon, resolve(assetsDir, 'splash.png'));
	console.log(`Using app icon: ${chosenIcon}`);
}

// Recreate clean android project for the active variant
const androidDir = resolve(mobileDir, 'android');
if (existsSync(androidDir)) {
	rmSync(androidDir, { recursive: true, force: true });
}

run('npx cap add android');

if (existsSync(resolve(assetsDir, 'icon.png'))) {
	try {
		run(`npx capacitor-assets generate --android --iconBackgroundColor "${vConfig.backgroundColor || '#ffffff'}" --splashBackgroundColor "${vConfig.backgroundColor || '#ffffff'}"`);
	} catch (err) {
		console.warn('Warning: capacitor-assets generation failed, using default Capacitor icons.', err.message);
	}
}

run('npx cap sync android');
