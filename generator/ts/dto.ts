import { OpenAPIV3 } from 'openapi-types';
import { dtoClassName, isEnumSchema } from '../schema.ts';
import { compareCodePoints, enumKey } from '../helpers.ts';
import { TsFile } from './write.ts';
import { DtoImportMap, resolveSchemaType } from './types.ts';

export interface GeneratedFile {
    relativePath: string;
    content: string;
}

const DTO_MODULE_PATH = 'Dto';

export function buildDtoImportMap(
    responses: Record<string, OpenAPIV3.SchemaObject>,
    requests: Record<string, OpenAPIV3.SchemaObject>,
): DtoImportMap {
    const map: DtoImportMap = {};

    for (const schemaName of Object.keys(responses)) {
        map[schemaName] = { modulePath: DTO_MODULE_PATH, exportName: dtoClassName(schemaName) };
    }

    for (const schemaName of Object.keys(requests)) {
        map[schemaName] = { modulePath: DTO_MODULE_PATH, exportName: dtoClassName(schemaName) };
    }

    return map;
}

function renderEnum(className: string, schema: OpenAPIV3.SchemaObject): string {
    const cases = (schema.enum as string[]).map(value => `    ${enumKey(value)} = '${value}',`);
    return [`export enum ${className} {`, ...cases, '}'].join('\n');
}

function renderResponseDto(name: string, schema: OpenAPIV3.SchemaObject, dtoImports: DtoImportMap, file: TsFile): string {
    const className = dtoClassName(name);

    if (isEnumSchema(schema)) {
        return renderEnum(className, schema);
    }

    const propLines = Object.entries(schema.properties ?? {}).map(([propName, propSchema]) => {
        const type = resolveSchemaType(propSchema as OpenAPIV3.SchemaObject, file, dtoImports);
        return `    ${propName}: ${type};`;
    });

    return [`export interface ${className} {`, ...propLines, '}'].join('\n');
}

function renderRequestDto(name: string, schema: OpenAPIV3.SchemaObject, dtoImports: DtoImportMap, file: TsFile): string {
    const className = dtoClassName(name);
    const required = new Set(schema.required ?? []);

    const propLines = Object.entries(schema.properties ?? {}).map(([propName, propSchema]) => {
        const type = resolveSchemaType(propSchema as OpenAPIV3.SchemaObject, file, dtoImports);
        const optional = !required.has(propName);
        return `    ${propName}${optional ? '?' : ''}: ${type};`;
    });

    return [`export interface ${className} {`, ...propLines, '}'].join('\n');
}

export function generateDtoFile(
    responses: Record<string, OpenAPIV3.SchemaObject>,
    requests: Record<string, OpenAPIV3.SchemaObject>,
    dtoImports: DtoImportMap,
): GeneratedFile {
    const file = new TsFile(DTO_MODULE_PATH);

    const sortedEntries = <T>(record: Record<string, T>) =>
        Object.entries(record).sort(([a], [b]) => compareCodePoints(a, b));

    const blocks = [
        ...sortedEntries(responses).map(([name, schema]) => renderResponseDto(name, schema, dtoImports, file)),
        ...sortedEntries(requests).map(([name, schema]) => renderRequestDto(name, schema, dtoImports, file)),
    ];

    return { relativePath: `${DTO_MODULE_PATH}.ts`, content: file.render(blocks.join('\n\n')) };
}
