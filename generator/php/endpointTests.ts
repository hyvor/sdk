import { pascalCase } from '../helpers.ts';
import { Endpoint, isIdFromApiKey, ProcessedSchema, ProductConfig } from '../schema.ts';
import { requiredQuerySample, Sample, SAMPLE_ID, SAMPLE_PATH_STRING, SAMPLE_STRING, sampledPath, sampleFor, sampleResourceId } from '../testSamples.ts';
import { DtoImportMap } from './types.ts';

const UPLOADED_FILE_FQCN = 'Hyvor\\Sdk\\Http\\UploadedFile';

export function generateEndpointsTestFile(
    product: string,
    processed: ProcessedSchema,
    config: ProductConfig,
    dtoImports: DtoImportMap,
): string {
    const productPascal = pascalCase(product);
    const clientClass = `${productPascal}Client`;
    const registry = { ...processed.requests, ...processed.responses };
    const uses = new Set<string>([
        `Hyvor\\Sdk\\${productPascal}\\${clientClass}`,
        'Closure',
        'Hyvor\\Sdk\\Testing\\DtoFixtures',
        'Hyvor\\Sdk\\Testing\\FakeHttpClient',
        `Hyvor\\Sdk\\Tests\\Support\\${productPascal}TestCase`,
        'PHPUnit\\Framework\\Attributes\\DataProvider',
    ]);
    const short = (fqcn: string) => {
        uses.add(fqcn);
        return fqcn.split('\\').pop()!;
    };

    const resource = isIdFromApiKey(config)
        ? `$c->${processed.selfGroupName}(headers: ['${config.headerName}' => (string) self::ID])`
        : `$c->${processed.selfGroupName}(self::ID)`;
    const rows: Array<{ label: string, target: string, endpoint: Endpoint, org: boolean }> = [
        ...processed.endpoints.resource.flatMap(group => group.endpoints.map(endpoint => {
            const self = group.name === processed.selfGroupName;
            return {
                label: self ? endpoint.methodName : `${group.name}.${endpoint.methodName}`,
                target: self ? resource : `${resource}->${group.name}`,
                endpoint,
                org: false,
            };
        })),
        ...processed.endpoints.org.flatMap(group => group.endpoints.map(endpoint => (
            { label: `org.${group.name}.${endpoint.methodName}`, target: `$c->org->${group.name}`, endpoint, org: true }
        ))),
    ];

    const lines = rows.map(row => {
        const { endpoint } = row;
        const args = [
            ...endpoint.pathParams.map(param => (param.phpType === 'int' ? String(SAMPLE_ID) : `'${SAMPLE_PATH_STRING}'`)),
            ...(endpoint.requestSchemaName ? [renderSample(sampleFor(registry[endpoint.requestSchemaName], registry), short)] : []),
            ...(endpoint.multipartSchema ? [renderSample(sampleFor(endpoint.multipartSchema, registry), short)] : []),
        ];
        const query = requiredQuerySample(endpoint, registry);
        if (query) {
            args.push(renderSample(query, short));
        }

        const body = endpoint.multipartSchema ? 'multipart' : endpoint.requestSchemaName ? 'json' : 'none';
        const response = renderResponse(endpoint, dtoImports, short);
        const call = `fn (${clientClass} $c) => ${row.target}->${endpoint.methodName}(${args.join(', ')})`;
        const path = sampledPath(endpoint, registry);

        return `            '${row.label}' => [${call}, '${endpoint.httpMethod}', '${path}', '${body}', ${response}${row.org ? ', true' : ''}],`;
    });

    const resourcePrefix = config.scope === 'path' ? `'${config.pathPrefix}/' . self::ID` : `''`;
    const headerAssertion = config.scope === 'header'
        ? [`        self::assertSame($org ? '' : (string) self::ID, $request->getHeaderLine('${config.headerName}'));`]
        : [];

    const useLines = [...uses].sort((a, b) => a.localeCompare(b)).map(fqcn => `use ${fqcn};`);

    return [
        '<?php',
        '',
        'declare(strict_types=1);',
        '',
        `namespace Hyvor\\Sdk\\Tests\\${productPascal};`,
        '',
        ...useLines,
        '',
        `final class EndpointsTest extends ${productPascal}TestCase`,
        '{',
        `    private const ID = ${sampleResourceId(config)};`,
        '',
        '    /**',
        `     * @param Closure(${clientClass}): mixed $call`,
        "     * @param 'none'|'json'|'multipart' $body",
        "     * @param class-string|list{class-string}|'raw'|null $response",
        '     */',
        "    #[DataProvider('endpoints')]",
        '    public function testEndpoint(Closure $call, string $method, string $path, string $body, string|array|null $response, bool $org = false): void',
        '    {',
        '        $http = new FakeHttpClient();',
        '        $this->queueJson($http, match (true) {',
        "            $response === null, $response === 'raw' => [],",
        '            is_array($response) => [DtoFixtures::make($response[0])],',
        '            default => DtoFixtures::make($response),',
        '        });',
        '',
        '        $result = $call($this->client($http));',
        '',
        '        if ($response === null) {',
        '            self::assertNull($result);',
        "        } elseif ($response === 'raw') {",
        '            self::assertSame([], $result);',
        '        } elseif (is_array($response)) {',
        '            self::assertIsArray($result);',
        '            self::assertCount(1, $result);',
        '            self::assertInstanceOf($response[0], $result[0]);',
        '        } else {',
        '            self::assertInstanceOf($response, $result);',
        '        }',
        '',
        '        $request = $http->requests[0];',
        '        self::assertSame($method, $request->getMethod());',
        `        self::assertSame('https://${product}.hyvor.com' . ($org ? '' : ${resourcePrefix}) . $path, (string) $request->getUri());`,
        ...headerAssertion,
        '',
        '        $contentType = $request->getHeaderLine(\'Content-Type\');',
        '        match ($body) {',
        "            'json' => self::assertSame('application/json', $contentType),",
        "            'multipart' => self::assertStringStartsWith('multipart/form-data; boundary=', $contentType),",
        "            'none' => self::assertSame('', (string) $request->getBody()),",
        '        };',
        '    }',
        '',
        '    /**',
        `     * @return array<string, array{0: Closure(${clientClass}): mixed, 1: string, 2: string, 3: 'none'|'json'|'multipart', 4: class-string|list{class-string}|'raw'|null, 5?: bool}>`,
        '     */',
        '    public static function endpoints(): array',
        '    {',
        '        return [',
        ...lines,
        '        ];',
        '    }',
        '}',
        '',
    ].join('\n');
}

function renderResponse(endpoint: Endpoint, dtoImports: DtoImportMap, short: (fqcn: string) => string): string {
    const { shape, className } = endpoint.response;

    if (shape === 'object' && className) {
        return `${short(dtoImports[className])}::class`;
    }
    if (shape === 'list' && className) {
        return `[${short(dtoImports[className])}::class]`;
    }
    if (shape === 'raw') {
        return "'raw'";
    }

    return 'null';
}

function renderSample(sample: Sample, short: (fqcn: string) => string): string {
    switch (sample.kind) {
        case 'object':
            return `[${sample.entries.map(([name, value]) => `'${name}' => ${renderSample(value, short)}`).join(', ')}]`;
        case 'string':
            return `'${SAMPLE_STRING}'`;
        case 'number':
            return '1';
        case 'boolean':
            return 'true';
        case 'list':
            return '[]';
        case 'enum':
            return `'${sample.value}'`;
        case 'file':
            return `new ${short(UPLOADED_FILE_FQCN)}('a.txt', '${SAMPLE_STRING}')`;
    }
}
