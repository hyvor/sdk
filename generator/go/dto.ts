import { OpenAPIV3 } from 'openapi-types';
import { dtoClassName } from '../schema.ts';
import { docLines, goExported, goIdentifierSuffix } from './names.ts';
import { DtoNames, InlineEnums, isInlineEnum, isPointerable, resolveSchemaType, TypeContext, TypeMode } from './types.ts';
import { GoFile, GoGeneratedFile } from './write.ts';

/**
 * Maps every response and request Input schema name to its Go type name:
 * the "Object" suffix is dropped from response schemas (`WebsiteObject` =>
 * `Website`), exactly as the PHP and TS generators do, and Go initialism
 * casing is applied (`ApiKeyObject` => `APIKey`).
 */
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

/**
 * Struct field name per property. Two properties mapping to the same Go
 * name (ex: the spec listing both "subscribe_ip" and "subscribeIp") get the
 * later one suffixed with "_".
 */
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

/**
 * Go has no anonymous enum types, so every inline string-enum property (ex:
 * `CreateModInput.role: {enum: ["mod", "admin"]}`) is hoisted to a named
 * type of its own, `{Struct}{Field}` (ex: `CreateModInputRole`), generated
 * like a named enum schema.
 */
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

function isEnumSchema(schema: OpenAPIV3.SchemaObject): boolean {
    return schema.type === 'string' && Array.isArray(schema.enum);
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

        // a response body expresses "may be absent" with nullability, which
        // already made the type a pointer where Go needs one. A request
        // Input property absent from `required` means "omit this field":
        // pointers (so a zero value like false/0 can still be sent) with
        // omitempty, or omitzero for slices/maps/any, so an explicitly empty
        // (non-nil) list still gets sent.
        if (mode === 'request' && !required.has(propName)) {
            if (isPointerable(type)) {
                type = `*${type}`;
                tag += ',omitempty';
            } else if (type.startsWith('*') || type === 'any') {
                tag += ',omitempty';
            } else {
                tag += ',omitzero';
            }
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

/**
 * Generates `dto.go`: every response schema (as a `struct`, or a string type
 * plus constants for a string-enum schema), every request Input schema, and
 * every hoisted inline enum, sorted by name.
 */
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

    // plain code point order (not localeCompare), so the output doesn't
    // depend on the machine's locale
    blocks.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

    return { relativePath: 'dto.go', content: file.render(blocks.map(block => block.code).join('\n\n')) };
}
