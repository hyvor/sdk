import fs from 'fs';
import path from 'path';
import { camelCase, pascalCase } from './helpers.ts';
import { GenerateMode, resolveOutDir, resolveTestsDir } from './outputRoot.ts';
import { generateEndpointsTestFile } from './ts/endpointTests.ts';
import { getSchemas, PRODUCT_CONFIG, Product } from './schema.ts';
import { buildDtoImportMap, generateDtoFile } from './ts/dto.ts';
import { generateOrgFiles, generateResourceFiles } from './ts/resources.ts';
import { generateProductClientFile } from './ts/clientTemplate.ts';

export function generateTs(mode: GenerateMode, products?: Product[]) {
    const schemas = getSchemas();
    const entries = (Object.entries(schemas) as [Product, typeof schemas[Product]][])
        .filter(([product]) => !products || products.includes(product));

    for (const [product, processed] of entries) {
        const productPascal = pascalCase(product);
        const productRoot = resolveOutDir('ts', product, mode);
        const outDir = mode === 'tmp' ? path.join(productRoot, productPascal) : productRoot;
        const config = PRODUCT_CONFIG[product];

        fs.rmSync(outDir, { recursive: true, force: true });
        fs.mkdirSync(outDir, { recursive: true });

        const dtoImports = buildDtoImportMap(processed.responses, processed.requests);
        const orgExampleGroup = processed.endpoints.org[0]?.name ?? null;

        const clientClassName = `${productPascal}Client`;
        const resourceClassName = pascalCase(processed.selfGroupName);

        const files = [
            generateDtoFile(processed.responses, processed.requests, dtoImports),
            ...generateOrgFiles(processed, dtoImports),
            ...generateResourceFiles(processed, dtoImports, config),
            generateProductClientFile(product, processed.selfGroupName, orgExampleGroup ? camelCase(orgExampleGroup) : null),
            generateIndexFile(clientClassName, resourceClassName),
        ];

        for (const file of files) {
            const fullPath = path.join(outDir, file.relativePath);
            fs.mkdirSync(path.dirname(fullPath), { recursive: true });
            fs.writeFileSync(fullPath, file.content);
        }

        const testPath = path.join(resolveTestsDir('ts', product, mode), 'Endpoints.test.ts');
        fs.mkdirSync(path.dirname(testPath), { recursive: true });
        fs.writeFileSync(testPath, generateEndpointsTestFile(product, processed, config, dtoImports));

        console.log(`Generated ${files.length} files for "${product}" -> ${outDir}, and ${testPath}`);
    }
}

// DTOs are exported under `Dto`, so a DTO can share a name with a resource client
// (Post's `Dto.Newsletter` and `Newsletter`)
function generateIndexFile(
    clientClassName: string,
    resourceClassName: string,
): { relativePath: string, content: string } {
    const lines = [
        `export * as Dto from './Dto.js';`,
        `export * from './${clientClassName}.js';`,
        `export * from './Org.js';`,
        `export * from './${resourceClassName}.js';`,
        '',
    ];

    return { relativePath: 'index.ts', content: lines.join('\n') };
}
