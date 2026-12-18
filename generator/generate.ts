import { generatePhp } from './php.ts';
import { generateTs } from './ts.ts';
import { generateGo } from './go.ts';
import { GenerateMode } from './outputRoot.ts';
import { Product, PRODUCT_CONFIG } from './schema.ts';

// ex: tsx generate.ts all, or tsx generate.ts php talk,post --tmp
// --tmp writes to generator/tmp instead of the packages, to review the output first
const USAGE = 'Usage: tsx generate.ts <php|ts|go|all> [product,product,...] [--tmp]';

const [, , language, ...rest] = process.argv;

if (language !== 'php' && language !== 'ts' && language !== 'go' && language !== 'all') {
    console.error(USAGE);
    process.exit(1);
}

const mode: GenerateMode = rest.includes('--tmp') ? 'tmp' : 'default';
const productsArg = rest.find(arg => arg !== '--tmp');
const products = productsArg?.split(',') as Product[] | undefined;

const unknown = products?.filter(product => !(product in PRODUCT_CONFIG));
if (unknown?.length) {
    console.error(`Unknown product(s): ${unknown.join(', ')}. Expected: ${Object.keys(PRODUCT_CONFIG).join(', ')}.`);
    process.exit(1);
}

if (language === 'php' || language === 'all') {
    generatePhp(mode, products);
}
if (language === 'ts' || language === 'all') {
    generateTs(mode, products);
}
if (language === 'go' || language === 'all') {
    generateGo(mode, products);
}
