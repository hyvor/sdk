import fs from 'fs';
import path from 'path';
import { pascalCase } from './helpers.ts';
import { GenerateMode, resolveOutDir, resolveTestsDir } from './outputRoot.ts';
import { getSchemas, PRODUCT_CONFIG, Product } from './schema.ts';
import { buildDtoImportMap, generateDtoFiles } from './php/dto.ts';
import { generateOrgFiles, generateResourceFiles } from './php/resources.ts';
import { generateProductClientFile } from './php/clientTemplate.ts';
import { generateEndpointsTestFile } from './php/endpointTests.ts';

export function generatePhp(mode: GenerateMode, products?: Product[]) {
    const schemas = getSchemas();
    const entries = (Object.entries(schemas) as [Product, typeof schemas[Product]][])
        .filter(([product]) => !products || products.includes(product));

    for (const [product, processed] of entries) {
        const productNamespace = pascalCase(product);
        const namespaceBase = `Hyvor\\Sdk\\${productNamespace}`;
        // every product shares the `Hyvor\Sdk\` PSR-4 root, so its classes go in src/{Product}
        const outDir = path.join(resolveOutDir('php', product, mode), productNamespace);
        const config = PRODUCT_CONFIG[product];

        fs.rmSync(outDir, { recursive: true, force: true });
        fs.mkdirSync(outDir, { recursive: true });

        const dtoImports = buildDtoImportMap(processed.responses, namespaceBase);

        const files = [
            ...generateDtoFiles(processed.responses, dtoImports, namespaceBase),
            ...generateOrgFiles(processed, namespaceBase, dtoImports),
            ...generateResourceFiles(processed, namespaceBase, dtoImports, config),
            generateProductClientFile(product, namespaceBase, processed.selfGroupName, processed.endpoints.org[0]?.name ?? null),
        ];

        for (const file of files) {
            const fullPath = path.join(outDir, file.relativePath);
            fs.mkdirSync(path.dirname(fullPath), { recursive: true });
            fs.writeFileSync(fullPath, file.content);
        }

        const testPath = path.join(resolveTestsDir('php', product, mode), productNamespace, 'EndpointsTest.php');
        fs.mkdirSync(path.dirname(testPath), { recursive: true });
        fs.writeFileSync(testPath, generateEndpointsTestFile(product, processed, config, dtoImports));

        console.log(`Generated ${files.length} files for "${product}" -> ${outDir}, and ${testPath}`);
    }
}
