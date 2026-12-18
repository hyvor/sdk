import { camelCase, pascalCase } from '../helpers.ts';
import { EndpointsGroup, ProcessedSchema, ProductConfig, resourceIdParam } from '../schema.ts';
import { TsFile } from './write.ts';
import { DtoImportMap } from './types.ts';
import { CLIENT_CALLER, renderMethod, SELF_CALLER, TRANSPORT_CALLER } from './methodGen.ts';
import { GeneratedFile } from './dto.ts';
import { core } from './core.ts';

const IDENTITY_WRAP = (pathExpr: string) => pathExpr;

function subresourceClassName(group: EndpointsGroup): string {
    return `${pascalCase(group.name)}Resource`;
}

// a group named like one of the resource client's own members (ex: Post's
// "api_key" vs `apiKey`) uses its class name instead ("apiKeyResource")
export function subresourcePropName(group: EndpointsGroup, reserved: ReadonlySet<string> = new Set()): string {
    const camel = camelCase(group.name);
    return reserved.has(camel) ? camelCase(subresourceClassName(group)) : camel;
}

export function generateOrgFiles(
    processed: ProcessedSchema,
    dtoImports: DtoImportMap,
): GeneratedFile[] {
    const files: GeneratedFile[] = [];
    const groups = processed.endpoints.org;

    const orgFile = new TsFile('Org');
    orgFile.declareExport('Org');
    const transportType = orgFile.use(core('Transport'), 'type');

    const orgProps: string[] = [];
    const orgAssigns: string[] = [];
    for (const group of groups) {
        const className = subresourceClassName(group);
        const localName = orgFile.use({ modulePath: `Org/${className}`, exportName: className }, 'value');
        const propName = subresourcePropName(group);
        orgProps.push(`    readonly ${propName}: ${localName};`);
        orgAssigns.push(`        this.${propName} = new ${localName}(transport);`);
    }

    const orgBody = [
        '/**',
        ' * Org-level access to resources, accessible via `client.org`.',
        ' *',
        ' * Requires org-level auth (a cloud API key or token provider), since it',
        ' * is not scoped to a single resource.',
        ' */',
        'export class Org {',
        ...orgProps,
        '',
        `    constructor(transport: ${transportType}) {`,
        ...orgAssigns,
        '    }',
        '}',
    ].join('\n');

    files.push({ relativePath: 'Org.ts', content: orgFile.render(orgBody) });

    for (const group of groups) {
        files.push(generateOrgResourceFile(group, dtoImports));
    }

    return files;
}

function generateOrgResourceFile(group: EndpointsGroup, dtoImports: DtoImportMap): GeneratedFile {
    const className = subresourceClassName(group);
    const modulePath = `Org/${className}`;
    const file = new TsFile(modulePath);
    file.declareExport(className);
    const transportType = file.use(core('Transport'), 'type');

    const methods = group.endpoints.map(endpoint =>
        renderMethod(endpoint, endpoint.suffix, IDENTITY_WRAP, TRANSPORT_CALLER, file, dtoImports),
    );

    const body = [
        '/**',
        ` * \`client.org.${subresourcePropName(group)}\``,
        ' */',
        `export class ${className} {`,
        `    constructor(private readonly transport: ${transportType}) {`,
        '    }',
        '',
        methods.join('\n\n'),
        '}',
    ].join('\n');

    return { relativePath: `${modulePath}.ts`, content: file.render(body) };
}

export function resourceReservedMembers(idParam: string | null): ReadonlySet<string> {
    return new Set(['transport', 'apiKey', 'headers', 'path', 'request', ...(idParam ? [idParam] : [])]);
}

export function generateResourceFiles(
    processed: ProcessedSchema,
    dtoImports: DtoImportMap,
    config: ProductConfig,
): GeneratedFile[] {
    const files: GeneratedFile[] = [];
    const resourceName = processed.selfGroupName;
    const allGroups = processed.endpoints.resource;
    const selfGroup = allGroups.find(group => group.name === resourceName) ?? null;
    const subGroups = allGroups.filter(group => group.name !== resourceName);
    const hasMultipart = allGroups.some(group => group.endpoints.some(endpoint => endpoint.multipartSchema !== null));

    const clientClassName = pascalCase(resourceName);
    const id = resourceIdParam(config);
    const resourceArg = id?.name ?? 'apiKey';

    const clientFile = new TsFile(clientClassName);
    clientFile.declareExport(clientClassName);
    const transportType = clientFile.use(core('Transport'), 'type');
    const requestOptionsType = clientFile.use(core('RequestOptions'), 'type');

    const reservedMembers = resourceReservedMembers(id?.name ?? null);
    const subProps: string[] = [];
    const subAssigns: string[] = [];
    const subPropNames = new Map<EndpointsGroup, string>();
    for (const group of subGroups) {
        const subClassName = subresourceClassName(group);
        const localName = clientFile.use({ modulePath: `${clientClassName}/${subClassName}`, exportName: subClassName }, 'value');
        const propName = subresourcePropName(group, reservedMembers);
        subPropNames.set(group, propName);
        subProps.push(`    readonly ${propName}: ${localName};`);
        subAssigns.push(`        this.${propName} = new ${localName}(this);`);
    }

    const selfWrapPath = (pathExpr: string) => `this.path(${pathExpr})`;
    const selfMethods = (selfGroup?.endpoints ?? []).map(endpoint =>
        renderMethod(endpoint, endpoint.suffix, selfWrapPath, SELF_CALLER, clientFile, dtoImports),
    );

    const extraFields: string[] = [];
    const extraCtorLines: string[] = [];
    let pathMethodBody: string;
    let requestHeadersExpr: string;

    if (config.scope === 'key') {
        pathMethodBody = '        return suffix;';
        requestHeadersExpr = 'this.headers';
    } else if (config.scope === 'header') {
        extraFields.push('    private readonly resourceHeaders: Record<string, string>;');
        extraCtorLines.push(`        this.resourceHeaders = { '${config.headerName}': String(${resourceIdParam(config).name}), ...headers };`, '');
        pathMethodBody = '        return suffix;';
        requestHeadersExpr = 'this.resourceHeaders';
    } else {
        const { name, stringOnly } = resourceIdParam(config);
        const idExpr = stringOnly ? `encodeURIComponent(this.${name})` : `this.${name}`;
        pathMethodBody = `        return \`${config.pathPrefix}/\${${idExpr}}\${suffix}\`;`;
        requestHeadersExpr = 'this.headers';
    }

    const clientBody = [
        '/**',
        ` * Resource-level access to a single ${resourceName}, accessible via`,
        ` * \`client.${resourceName}(${resourceArg})\`.`,
        ' *',
        " * Authenticated either with the client's org-level auth (a cloud API",
        ` * key or token provider, which must have access to this ${resourceName}), or`,
        ' * with a resource-level API key, passed as `apiKey`.',
        ' */',
        `export class ${clientClassName} {`,
        ...subProps,
        ...extraFields,
        '',
        '    constructor(',
        `        readonly transport: ${transportType},`,
        ...(id ? [`        private readonly ${id.name}: ${id.stringOnly ? 'string' : 'number | string'},`] : []),
        '        private readonly apiKey: string | null = null,',
        '        private readonly headers: Record<string, string> = {},',
        '    ) {',
        ...extraCtorLines,
        ...subAssigns,
        '    }',
        '',
        `    path(suffix: string = ''): string {`,
        pathMethodBody,
        '    }',
        '',
        `    async request(method: string, path: string, jsonBody: unknown = null, options?: ${requestOptionsType}, idempotent: boolean = false): Promise<unknown> {`,
        `        return this.transport.request(method, path, jsonBody, options, this.apiKey, ${requestHeadersExpr}, idempotent);`,
        '    }',
        ...(hasMultipart ? [
            '',
            '    async requestMultipart(',
            '        method: string,',
            '        path: string,',
            '        fields: Record<string, string | number | boolean | null | undefined>,',
            `        files: Record<string, ${clientFile.use(core('UploadedFile'), 'type')} | null | undefined>,`,
            `        options?: ${requestOptionsType},`,
            '        idempotent: boolean = false,',
            '    ): Promise<unknown> {',
            `        return this.transport.requestMultipart(method, path, fields, files, options, this.apiKey, ${requestHeadersExpr}, idempotent);`,
            '    }',
        ] : []),
        ...(selfMethods.length ? ['', selfMethods.join('\n\n')] : []),
        '}',
    ].join('\n');

    files.push({ relativePath: `${clientClassName}.ts`, content: clientFile.render(clientBody) });

    for (const group of subGroups) {
        files.push(generateSubresourceFile(group, subPropNames.get(group)!, clientClassName, resourceArg, resourceName, dtoImports));
    }

    return files;
}

function generateSubresourceFile(
    group: EndpointsGroup,
    propName: string,
    resourceClassName: string,
    idParam: string,
    resourceName: string,
    dtoImports: DtoImportMap,
): GeneratedFile {
    const className = subresourceClassName(group);
    const modulePath = `${resourceClassName}/${className}`;
    const file = new TsFile(modulePath);
    file.declareExport(className);
    const clientType = file.use({ modulePath: resourceClassName, exportName: resourceClassName }, 'type');

    const wrapPath = (pathExpr: string) => `this.client.path(${pathExpr})`;
    const methods = group.endpoints.map(endpoint =>
        renderMethod(endpoint, endpoint.suffix, wrapPath, CLIENT_CALLER, file, dtoImports),
    );

    const body = [
        '/**',
        ` * \`client.${resourceName}(${idParam}).${propName}\``,
        ' */',
        `export class ${className} {`,
        `    constructor(private readonly client: ${clientType}) {`,
        '    }',
        '',
        methods.join('\n\n'),
        '}',
    ].join('\n');

    return { relativePath: `${modulePath}.ts`, content: file.render(body) };
}
