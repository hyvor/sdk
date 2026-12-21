import { OpenAPIV3 } from 'openapi-types';
import { pascalCase } from '../helpers.ts';
import { EndpointsGroup, ProcessedSchema, ProductConfig, resourceIdParam } from '../schema.ts';
import { PhpFile } from './write.ts';
import { DtoImportMap } from './types.ts';
import { CLIENT_CALLER, renderMethod, SELF_CALLER, TRANSPORT_CALLER } from './methodGen.ts';
import { GeneratedFile } from './dto.ts';

const TRANSPORT_FQCN = 'Hyvor\\Sdk\\Http\\Transport';
const REQUEST_OPTIONS_FQCN = 'Hyvor\\Sdk\\RequestOptions';
const HYVOR_API_EXCEPTION_FQCN = 'Hyvor\\Sdk\\Exceptions\\HyvorApiException';
const UPLOADED_FILE_FQCN = 'Hyvor\\Sdk\\Http\\UploadedFile';

const IDENTITY_WRAP = (pathExpr: string) => pathExpr;

export function generateOrgFiles(
    processed: ProcessedSchema,
    namespaceBase: string,
    dtoImports: DtoImportMap,
): GeneratedFile[] {
    const files: GeneratedFile[] = [];
    const groups = processed.endpoints.org;
    const schemaRegistry = { ...processed.requests, ...processed.responses };

    const orgFile = new PhpFile(namespaceBase);
    orgFile.declareClass('Org');
    const transportShort = orgFile.use(TRANSPORT_FQCN);

    const orgProps: string[] = [];
    const orgAssigns: string[] = [];
    for (const group of groups) {
        const classFqcn = `${namespaceBase}\\Org\\${subresourceClassName(group)}`;
        const classShort = orgFile.use(classFqcn);
        orgProps.push(`    public readonly ${classShort} $${group.name};`);
        orgAssigns.push(`        $this->${group.name} = new ${classShort}($transport);`);
    }

    const orgBody = [
        '/**',
        ' * Org-level access to resources, accessible via `$client->org`.',
        ' *',
        ' * Requires org-level auth (a cloud API key or token provider), since it',
        ' * is not scoped to a single resource.',
        ' */',
        'final class Org',
        '{',
        ...orgProps,
        '',
        `    public function __construct(${transportShort} $transport)`,
        '    {',
        ...orgAssigns,
        '    }',
        '}',
    ].join('\n');

    files.push({ relativePath: 'Org.php', content: orgFile.render(orgBody) });

    for (const group of groups) {
        files.push(generateOrgResourceFile(group, namespaceBase, dtoImports, schemaRegistry));
    }

    return files;
}

function generateOrgResourceFile(
    group: EndpointsGroup,
    namespaceBase: string,
    dtoImports: DtoImportMap,
    schemaRegistry: Record<string, OpenAPIV3.SchemaObject>,
): GeneratedFile {
    const className = subresourceClassName(group);
    const namespace = `${namespaceBase}\\Org`;
    const file = new PhpFile(namespace);
    file.declareClass(className);
    const transportShort = file.use(TRANSPORT_FQCN);
    file.use(HYVOR_API_EXCEPTION_FQCN);
    file.use(REQUEST_OPTIONS_FQCN);

    const methods = group.endpoints.map(endpoint =>
        renderMethod(endpoint, endpoint.suffix, IDENTITY_WRAP, TRANSPORT_CALLER, file, dtoImports, schemaRegistry),
    );

    const body = [
        '/**',
        ` * \`$client->org->${group.name}\``,
        ' */',
        `final class ${className}`,
        '{',
        `    public function __construct(private readonly ${transportShort} $transport)`,
        '    {',
        '    }',
        '',
        methods.join('\n\n'),
        '}',
    ].join('\n');

    return { relativePath: `Org/${className}.php`, content: file.render(body) };
}

export function generateResourceFiles(
    processed: ProcessedSchema,
    namespaceBase: string,
    dtoImports: DtoImportMap,
    config: ProductConfig,
): GeneratedFile[] {
    const files: GeneratedFile[] = [];
    const resourceName = processed.selfGroupName;
    const schemaRegistry = { ...processed.requests, ...processed.responses };
    const allGroups = processed.endpoints.resource;
    const selfGroup = allGroups.find(group => group.name === resourceName) ?? null;
    const subGroups = allGroups.filter(group => group.name !== resourceName);
    const hasMultipart = allGroups.some(group => group.endpoints.some(endpoint => endpoint.multipartSchema !== null));

    const clientClassName = pascalCase(resourceName);
    const clientFqcn = `${namespaceBase}\\${clientClassName}`;
    const id = resourceIdParam(config);
    const resourceArg = id?.name ?? 'apiKey';

    const clientFile = new PhpFile(namespaceBase);
    clientFile.declareClass(clientClassName);
    const transportShort = clientFile.use(TRANSPORT_FQCN);
    clientFile.use(REQUEST_OPTIONS_FQCN);
    clientFile.use(HYVOR_API_EXCEPTION_FQCN);

    const subProps: string[] = [];
    const subAssigns: string[] = [];
    for (const group of subGroups) {
        const classFqcn = `${namespaceBase}\\${pascalCase(resourceName)}\\${subresourceClassName(group)}`;
        const classShort = clientFile.use(classFqcn);
        subProps.push(`    public readonly ${classShort} $${group.name};`);
        subAssigns.push(`        $this->${group.name} = new ${classShort}($this);`);
    }

    const selfWrapPath = (pathExpr: string) => `$this->path(${pathExpr})`;
    const selfMethods = (selfGroup?.endpoints ?? []).map(endpoint =>
        renderMethod(endpoint, endpoint.suffix, selfWrapPath, SELF_CALLER, clientFile, dtoImports, schemaRegistry),
    );

    const props: string[] = [...subProps];
    const constructorBody: string[] = [];
    let pathMethodBody: string;
    let requestHeadersExpr: string;

    if (config.scope === 'key') {
        pathMethodBody = '        return $suffix;';
        requestHeadersExpr = '$this->headers';
    } else if (config.scope === 'header') {
        props.push('    /** @var array<string, string> */', '    private readonly array $resourceHeaders;');
        constructorBody.push(`        $this->resourceHeaders = ['${config.headerName}' => (string) $${resourceIdParam(config).name}, ...$headers];`, '');
        pathMethodBody = '        return $suffix;';
        requestHeadersExpr = '$this->resourceHeaders';
    } else {
        const { name, stringOnly } = resourceIdParam(config);
        pathMethodBody = stringOnly
            ? `        return '${config.pathPrefix}/' . rawurlencode($this->${name}) . $suffix;`
            : `        return "${config.pathPrefix}/{$this->${name}}{$suffix}";`;
        requestHeadersExpr = '$this->headers';
    }
    constructorBody.push(...subAssigns);

    const clientBody = [
        '/**',
        ` * Resource-level access to a single ${resourceName}, accessible via`,
        ` * \`$client->${resourceName}($${resourceArg})\`.`,
        ' *',
        ' * Authenticated either with the client\'s org-level auth (a cloud API',
        ` * key or token provider, which must have access to this ${resourceName}), or`,
        ' * with a resource-level API key, passed as `$apiKey`.',
        ' */',
        `final class ${clientClassName}`,
        '{',
        ...props,
        '',
        '    /**',
        '     * @param array<string, string> $headers Default headers merged into',
        '     *  every request made through this client and its sub-resources.',
        '     */',
        '    public function __construct(',
        `        public readonly ${transportShort} $transport,`,
        ...(id ? [`        private readonly ${id.stringOnly ? 'string' : 'int|string'} $${id.name},`] : []),
        '        private readonly ?string $apiKey = null,',
        '        private readonly array $headers = [],',
        '    ) {',
        ...constructorBody,
        '    }',
        '',
        '    public function path(string $suffix = \'\'): string',
        '    {',
        pathMethodBody,
        '    }',
        '',
        '    /**',
        '     * @param array<mixed>|null $jsonBody',
        '     * @return array<mixed>',
        '     *',
        '     * @throws HyvorApiException',
        '     */',
        '    public function request(',
        '        string $method,',
        '        string $path,',
        '        ?array $jsonBody = null,',
        '        ?RequestOptions $options = null,',
        '        bool $idempotent = false,',
        `    ): array {`,
        `        return $this->transport->request($method, $path, $jsonBody, $options, $this->apiKey, ${requestHeadersExpr}, $idempotent);`,
        '    }',
        ...(hasMultipart ? [
            '',
            '    /**',
            '     * @param array<string, scalar|null> $fields',
            `     * @param array<string, ${clientFile.use(UPLOADED_FILE_FQCN)}|null> $files`,
            '     * @return array<mixed>',
            '     *',
            '     * @throws HyvorApiException',
            '     */',
            '    public function requestMultipart(',
            '        string $method,',
            '        string $path,',
            '        array $fields,',
            '        array $files,',
            '        ?RequestOptions $options = null,',
            '        bool $idempotent = false,',
            '    ): array {',
            `        return $this->transport->requestMultipart($method, $path, $fields, $files, $options, $this->apiKey, ${requestHeadersExpr}, $idempotent);`,
            '    }',
        ] : []),
        ...(selfMethods.length ? ['', selfMethods.join('\n\n')] : []),
        '}',
    ].join('\n');

    files.push({ relativePath: `${clientClassName}.php`, content: clientFile.render(clientBody) });

    for (const group of subGroups) {
        files.push(generateSubresourceFile(group, namespaceBase, resourceName, clientFqcn, resourceArg, dtoImports, schemaRegistry));
    }

    return files;
}

function generateSubresourceFile(
    group: EndpointsGroup,
    namespaceBase: string,
    resourceName: string,
    clientFqcn: string,
    idParam: string,
    dtoImports: DtoImportMap,
    schemaRegistry: Record<string, OpenAPIV3.SchemaObject>,
): GeneratedFile {
    const className = subresourceClassName(group);
    const namespace = `${namespaceBase}\\${pascalCase(resourceName)}`;
    const file = new PhpFile(namespace);
    file.declareClass(className);
    const clientShort = file.use(clientFqcn);
    file.use(HYVOR_API_EXCEPTION_FQCN);
    file.use(REQUEST_OPTIONS_FQCN);

    const wrapPath = (pathExpr: string) => `$this->client->path(${pathExpr})`;
    const methods = group.endpoints.map(endpoint =>
        renderMethod(endpoint, endpoint.suffix, wrapPath, CLIENT_CALLER, file, dtoImports, schemaRegistry),
    );

    const body = [
        '/**',
        ` * \`$client->${resourceName}($${idParam})->${group.name}\``,
        ' */',
        `final class ${className}`,
        '{',
        `    public function __construct(private readonly ${clientShort} $client)`,
        '    {',
        '    }',
        '',
        methods.join('\n\n'),
        '}',
    ].join('\n');

    return { relativePath: `${pascalCase(resourceName)}/${className}.php`, content: file.render(body) };
}

function subresourceClassName(group: EndpointsGroup): string {
    return `${pascalCase(group.name)}Resource`;
}
