import fs from 'fs';
import path from 'path';
import { GenerateMode, resolveOutDir } from './outputRoot.ts';
import { OpenAPIV3 } from 'openapi-types';
import { getSchemas, ProcessedSchema, PRODUCT_CONFIG, Product, queryParamsSchema } from './schema.ts';
import { buildDtoNames, generateDtoFile, hoistInlineEnums } from './go/dto.ts';
import { generateOrgFiles, generateResourceFiles, reservedTypeNames } from './go/resources.ts';
import { generateProductClientFile } from './go/clientTemplate.ts';
import { generateEndpointsTestFile } from './go/endpointTests.ts';
import { multipartKey, queryKey } from './go/methodGen.ts';
import { goExported } from './go/names.ts';
import { DtoNames, InlineEnums } from './go/types.ts';
import { GENERATED_MARKER, GoFile } from './go/write.ts';

export function generateGo(mode: GenerateMode, products?: Product[]) {
    const schemas = getSchemas();
    const entries = (Object.entries(schemas) as [Product, typeof schemas[Product]][])
        .filter(([product]) => !products || products.includes(product));

    for (const [product, processed] of entries) {
        const productRoot = resolveOutDir('go', product, mode);
        // Under 'tmp', every product in the language shares one scratch root,
        // so each gets its own subdirectory. A real package dir is already
        // product-specific (../go/talk).
        const outDir = mode === 'tmp' ? path.join(productRoot, product) : productRoot;
        const config = PRODUCT_CONFIG[product];

        const inputs = endpointInputSchemas(processed);
        const requests = { ...processed.requests, ...inputs.schemas };
        const names = { ...buildDtoNames(processed.responses, processed.requests), ...inputs.names };
        const inlineEnums = hoistInlineEnums({ ...processed.responses, ...requests }, names);
        assertNoNameCollisions(product, names, inlineEnums, reservedTypeNames(processed));

        const newFile = () => new GoFile(product, product);
        const orgExampleGroup = processed.endpoints.org[0] ?? null;

        const files = [
            generateDtoFile(processed.responses, requests, { names, inlineEnums }, newFile()),
            ...generateOrgFiles(processed, names, newFile),
            ...generateResourceFiles(processed, names, config, newFile),
            generateProductClientFile(
                product,
                processed.selfGroupName,
                config,
                orgExampleGroup ? { group: orgExampleGroup.name, method: orgExampleGroup.endpoints[0].methodName } : null,
                newFile(),
            ),
            { relativePath: 'endpoints_test.go', content: generateEndpointsTestFile(product, processed, config, names) },
        ];

        prepareOutDir(outDir, mode);

        for (const file of files) {
            fs.writeFileSync(path.join(outDir, file.relativePath), file.content);
        }

        console.log(`Generated ${files.length} files for "${product}" -> ${outDir}`);
    }
}

/**
 * An endpoint's query params and multipart body as request structs of their
 * own, named `{Group}{Method}Query` / `{Group}{Method}Input` (ex:
 * `PostsListQuery`, `MediaUploadInput`).
 */
function endpointInputSchemas(processed: ProcessedSchema): { schemas: Record<string, OpenAPIV3.SchemaObject>, names: DtoNames } {
    const schemas: Record<string, OpenAPIV3.SchemaObject> = {};
    const names: DtoNames = {};

    for (const group of [...processed.endpoints.org, ...processed.endpoints.resource]) {
        for (const endpoint of group.endpoints) {
            const base = `${goExported(group.name)}${goExported(endpoint.methodName)}`;

            if (endpoint.queryParams.length > 0) {
                schemas[queryKey(endpoint)] = queryParamsSchema(endpoint.queryParams);
                names[queryKey(endpoint)] = `${base}Query`;
            }
            if (endpoint.multipartSchema) {
                schemas[multipartKey(endpoint)] = endpoint.multipartSchema;
                names[multipartKey(endpoint)] = `${base}Input`;
            }
        }
    }

    return { schemas, names };
}

/**
 * Unlike PHP/TS, a Go package's hand-written tests (`*_test.go`) live in the
 * same directory as the generated code, so a real package dir can't be wiped
 * wholesale: only files carrying the `Code generated ... DO NOT EDIT` marker
 * are removed (this also cleans up files of since-removed groups). A tmp
 * dir is scratch space, and is wiped entirely.
 */
function prepareOutDir(outDir: string, mode: GenerateMode) {
    if (mode === 'tmp') {
        fs.rmSync(outDir, { recursive: true, force: true });
    }
    fs.mkdirSync(outDir, { recursive: true });

    for (const entry of fs.readdirSync(outDir)) {
        const full = path.join(outDir, entry);
        if (entry.endsWith('.go') && fs.readFileSync(full, 'utf-8').startsWith(GENERATED_MARKER)) {
            fs.rmSync(full);
        }
    }
}

function assertNoNameCollisions(product: string, dtoNames: DtoNames, inlineEnums: InlineEnums, reserved: string[]) {
    const seen = new Map<string, string>();
    const hoisted = Array.from(inlineEnums.values()).map(name => [`(inline enum) ${name}`, name]);

    for (const [schema, name] of [...Object.entries(dtoNames), ...hoisted]) {
        const previous = seen.get(name);
        if (previous) {
            throw new Error(`${product}: schemas "${previous}" and "${schema}" both generate the Go type "${name}".`);
        }
        seen.set(name, schema);
    }

    for (const name of reserved) {
        const schema = seen.get(name);
        if (schema) {
            throw new Error(`${product}: schema "${schema}" generates the Go type "${name}", which collides with a generated client type.`);
        }
    }
}
