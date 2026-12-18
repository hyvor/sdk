import { OpenAPIV3 } from 'openapi-types';
import { compareCodePoints } from '../helpers.ts';
import { dtoClassName, isEnumSchema } from '../schema.ts';
import { docLines, goExported, goIdentifierSuffix } from './names.ts';
import { DtoNames, InlineEnums, isInlineEnum, isPointerable, optType, resolveSchemaType, TypeContext, TypeMode } from './types.ts';
import { GoFile, GoGeneratedFile } from './write.ts';

export function buildDtoNames(
    responses: Record<string, OpenAPIV3.SchemaObject>,
    requests: Record<string, OpenAPIV3.SchemaObject>,
): DtoNames {
    const names: DtoNames = {};

    for (const schemaName of [...Object.keys(responses), ...Object.keys(requests)]) {
        names[schemaName] = goExported(dtoClassName(schemaName));
    }

    return names;
}

// two properties with the same Go name (ex: "subscribe_ip" and "subscribeIp")
// get the later one suffixed with "_"
function fieldNames(schema: OpenAPIV3.SchemaObject): Map<string, string> {
    const fields = new Map<string, string>();
    const used = new Set<string>();

    for (const propName of Object.keys(schema.properties ?? {})) {
        let fieldName = goExported(propName);
        while (used.has(fieldName)) {
            fieldName += '_';
        }
        used.add(fieldName);
        fields.set(propName, fieldName);
    }

    return fields;
}

// Go has no inline enum types, so each gets a named type, `{Struct}{Field}` (ex: `CreateModInputRole`)
export function hoistInlineEnums(
    schemas: Record<string, OpenAPIV3.SchemaObject>,
    names: DtoNames,
): InlineEnums {
    const inlineEnums: InlineEnums = new Map();

    for (const [schemaName, schema] of Object.entries(schemas)) {
        const fields = fieldNames(schema);

        for (const [propName, propSchema] of Object.entries(schema.properties ?? {})) {
            if (isInlineEnum(propSchema)) {
                inlineEnums.set(propSchema, `${names[schemaName]}${fields.get(propName)}`);
            }
        }
    }

    return inlineEnums;
}

function renderEnum(typeName: string, schema: OpenAPIV3.SchemaObject): string {
    const lines: string[] = [];

    if (schema.description) {
        lines.push(...docLines(`${typeName}: ${schema.description}`));
    }
    lines.push(`type ${typeName} string`, '', 'const (');

    const seen = new Set<string>();
    for (const value of schema.enum as string[]) {
        const constName = `${typeName}${goIdentifierSuffix(value)}`;
        if (seen.has(constName)) {
            throw new Error(`Enum ${typeName}: two values map to the same Go constant "${constName}".`);
        }
        seen.add(constName);
        lines.push(`\t${constName} ${typeName} = ${JSON.stringify(value)}`);
    }
    lines.push(')');

    return lines.join('\n');
}

function renderStruct(
    typeName: string,
    schema: OpenAPIV3.SchemaObject,
    context: TypeContext,
    file: GoFile,
    mode: TypeMode,
): string {
    const required = new Set(schema.required ?? []);
    const fields = fieldNames(schema);
    const lines: string[] = [];

    if (schema.description) {
        lines.push(...docLines(`${typeName}: ${schema.description}`));
    }
    lines.push(`type ${typeName} struct {`);

    for (const [propName, propSchema] of Object.entries(schema.properties ?? {})) {
        let type = resolveSchemaType(propSchema, file, context, mode);
        let tag = propName;

        if (mode === 'request' && !required.has(propName)) {
            if (isPointerable(type)) {
                type = optType(type, file);
            }
            tag += type === 'any' ? ',omitempty' : ',omitzero';
        }

        const description = !('$ref' in propSchema) ? propSchema.description : undefined;
        if (description) {
            lines.push(...docLines(description, '\t'));
        }
        lines.push(`\t${fields.get(propName)} ${type} \`json:"${tag}"\``);
    }

    lines.push('}');
    return lines.join('\n');
}

export function generateDtoFile(
    responses: Record<string, OpenAPIV3.SchemaObject>,
    requests: Record<string, OpenAPIV3.SchemaObject>,
    context: TypeContext,
    file: GoFile,
): GoGeneratedFile {
    const blocks: { name: string, code: string }[] = [];

    const render = (schemas: Record<string, OpenAPIV3.SchemaObject>, mode: TypeMode) => {
        for (const [schemaName, schema] of Object.entries(schemas)) {
            const typeName = context.names[schemaName];
            blocks.push({
                name: typeName,
                code: isEnumSchema(schema) ? renderEnum(typeName, schema) : renderStruct(typeName, schema, context, file, mode),
            });
        }
    };

    render(responses, 'response');
    render(requests, 'request');

    for (const [schema, typeName] of context.inlineEnums) {
        blocks.push({ name: typeName, code: renderEnum(typeName, schema) });
    }

    blocks.sort((a, b) => compareCodePoints(a.name, b.name));

    return { relativePath: 'dto.go', content: file.render(blocks.map(block => block.code).join('\n\n')) };
}
