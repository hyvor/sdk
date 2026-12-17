import { enumKey, pascalCase } from '../helpers.ts';
import { Endpoint, isIdFromApiKey, ProcessedSchema, ProductConfig, resourceIdParam } from '../schema.ts';
import { requiredQuerySample, Sample, SAMPLE_ID, SAMPLE_PATH_STRING, SAMPLE_STRING, sampledPath, sampleFor, sampleResourceId } from '../testSamples.ts';
import { resourceReservedMembers, subresourcePropName } from './resources.ts';
import { DtoImportMap } from './types.ts';

export function generateEndpointsTestFile(
    product: string,
    processed: ProcessedSchema,
    config: ProductConfig,
    dtoImports: DtoImportMap,
): string {
    const productPascal = pascalCase(product);
    const clientClass = `${productPascal}Client`;
    const resourceName = processed.selfGroupName;
    const registry = { ...processed.requests, ...processed.responses };
    const enumImports = new Set<string>();
    const reserved = resourceReservedMembers(resourceIdParam(config).name);

    const rows: Array<{ label: string, target: string, endpoint: Endpoint, org: boolean }> = [
        ...processed.endpoints.resource.flatMap(group => group.endpoints.map(endpoint => {
            const self = group.name === resourceName;
            const prop = subresourcePropName(group, reserved);
            return {
                label: self ? endpoint.methodName : `${prop}.${endpoint.methodName}`,
                target: self ? `${resourceName}(c)` : `${resourceName}(c).${prop}`,
                endpoint,
                org: false,
            };
        })),
        ...processed.endpoints.org.flatMap(group => group.endpoints.map(endpoint => {
            const prop = subresourcePropName(group);
            return { label: `org.${prop}.${endpoint.methodName}`, target: `c.org.${prop}`, endpoint, org: true };
        })),
    ];

    const render = (sample: Sample) => renderSample(sample, dtoImports, enumImports);
    const lines = rows.map(row => {
        const { endpoint } = row;
        const args = [
            ...endpoint.pathParams.map(param => (param.phpType === 'int' ? String(SAMPLE_ID) : `'${SAMPLE_PATH_STRING}'`)),
            ...(endpoint.requestSchemaName ? [render(sampleFor(registry[endpoint.requestSchemaName], registry))] : []),
            ...(endpoint.multipartSchema ? [render(sampleFor(endpoint.multipartSchema, registry))] : []),
        ];
        const query = requiredQuerySample(endpoint, registry);
        if (query) {
            args.push(render(query));
        }

        const body = endpoint.multipartSchema ? 'multipart' : endpoint.requestSchemaName ? 'json' : 'none';
        const response = endpoint.response.shape === 'void' ? 'null' : `'${endpoint.response.shape}'`;
        const path = sampledPath(endpoint, registry);

        return `    { name: '${row.label}', call: c => ${row.target}.${endpoint.methodName}(${args.join(', ')}), method: '${endpoint.httpMethod}', path: '${path}', body: '${body}', response: ${response}${row.org ? ', org: true' : ''} },`;
    });

    const resourcePrefix = config.scope === 'path' ? `\`${config.pathPrefix}/\${ID}\`` : `''`;
    const headerAssertion = config.scope === 'header'
        ? [`        expect(request.headers['${config.headerName}']).toBe(org ? undefined : String(ID));`]
        : [];

    return [
        "import { FakeHttpClient, jsonResponse } from '@hyvor/sdk-core';",
        "import { describe, expect, it } from 'vitest';",
        `import type { ${clientClass} } from '../src/${clientClass}.js';`,
        ...(enumImports.size ? [`import { ${[...enumImports].sort().join(', ')} } from '../src/Dto.js';`] : []),
        `import { client } from './Support/${productPascal}TestCase.js';`,
        '',
        'interface EndpointCase {',
        '    name: string;',
        `    call: (c: ${clientClass}) => Promise<unknown>;`,
        '    method: string;',
        '    path: string;',
        "    body: 'none' | 'json' | 'multipart';",
        "    response: 'object' | 'list' | 'raw' | null;",
        '    org?: boolean;',
        '}',
        '',
        `const ID = ${sampleResourceId(config)};`,
        `const ${resourceName} = (c: ${clientClass}) => c.${resourceName}(${isIdFromApiKey(config) ? `null, { '${config.headerName}': String(ID) }` : 'ID'});`,
        '',
        'const cases: EndpointCase[] = [',
        ...lines,
        '];',
        '',
        "describe('every endpoint', () => {",
        "    it.each(cases)('$name', async ({ call, method, path, body, response, org }) => {",
        "        const mock = response === 'object' ? { id: 1 } : response === 'list' ? [{ id: 1 }] : [];",
        '        const http = new FakeHttpClient();',
        '        http.queueResponse(jsonResponse(200, mock));',
        '',
        '        const result = await call(client(http));',
        '',
        '        expect(result).toEqual(response === null ? undefined : mock);',
        '',
        '        const request = http.requests[0];',
        '        expect(request.method).toBe(method);',
        `        expect(request.url).toBe('https://${product}.hyvor.com' + (org ? '' : ${resourcePrefix}) + path);`,
        ...headerAssertion,
        "        expect(request.body !== undefined).toBe(body === 'json');",
        "        expect(request.formData !== undefined).toBe(body === 'multipart');",
        '    });',
        '});',
        '',
    ].join('\n');
}

function renderSample(sample: Sample, dtoImports: DtoImportMap, enumImports: Set<string>): string {
    switch (sample.kind) {
        case 'object':
            return sample.entries.length === 0
                ? '{}'
                : `{ ${sample.entries.map(([name, value]) => `${name}: ${renderSample(value, dtoImports, enumImports)}`).join(', ')} }`;
        case 'string':
            return `'${SAMPLE_STRING}'`;
        case 'number':
            return '1';
        case 'boolean':
            return 'true';
        case 'list':
            return '[]';
        case 'enum': {
            if (!sample.schemaName) {
                return `'${sample.value}'`;
            }
            const enumName = dtoImports[sample.schemaName].exportName;
            enumImports.add(enumName);
            return `${enumName}.${enumKey(sample.value)}`;
        }
        case 'file':
            return `{ filename: 'a.txt', contents: '${SAMPLE_STRING}' }`;
    }
}
