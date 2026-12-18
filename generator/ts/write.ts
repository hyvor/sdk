import path from 'path';
import { compareCodePoints } from '../helpers.ts';

// modulePath is relative to src/, with no extension (ex: "Website/DomainsResource")
export interface InternalTarget {
    modulePath: string;
    exportName: string;
}

export interface ExternalTarget {
    packageName: string;
    exportName: string;
}

export type ImportTarget = InternalTarget | ExternalTarget;

function sourceKey(target: ImportTarget): string {
    return 'modulePath' in target ? `internal:${target.modulePath}` : `external:${target.packageName}`;
}

function fromSpecifier(target: ImportTarget, ownModulePath: string): string {
    if ('packageName' in target) {
        return target.packageName;
    }

    // dir and base are split first, as the file "Website" and the directory
    // "Website/" share a name and would otherwise resolve to ""
    const ownDir = path.posix.dirname(ownModulePath);
    const targetDir = path.posix.dirname(target.modulePath);
    const targetBase = path.posix.basename(target.modulePath);

    const relDir = path.posix.relative(ownDir, targetDir);
    const specifier = relDir === '' ? targetBase : `${relDir}/${targetBase}`;

    return (specifier.startsWith('.') ? specifier : `./${specifier}`) + '.js';
}

export class TsFile {

    private imports = new Map<string, { target: ImportTarget, isType: boolean }>();
    private declaredName: string | null = null;

    constructor(public readonly modulePath: string) {
    }

    declareExport(name: string): void {
        this.declaredName = name;
    }

    // returns the name to use for `target`, aliased if taken. 'type' imports are written as `import type`
    use(target: ImportTarget, kind: 'type' | 'value' = 'type'): string {
        if ('modulePath' in target && target.modulePath === this.modulePath) {
            return target.exportName;
        }

        const key = sourceKey(target);

        for (const [alias, existing] of this.imports) {
            if (sourceKey(existing.target) === key && existing.target.exportName === target.exportName) {
                if (kind === 'value' && existing.isType) {
                    existing.isType = false;
                }
                return alias;
            }
        }

        let alias = target.exportName;
        let suffix = 2;
        while (alias === this.declaredName || this.imports.has(alias)) {
            alias = `${target.exportName}${suffix}`;
            suffix++;
        }

        this.imports.set(alias, { target, isType: kind === 'type' });
        return alias;
    }

    private renderImports(): string {
        const bySource = new Map<string, { target: ImportTarget, items: Array<{ alias: string, exportName: string, isType: boolean }> }>();

        for (const [alias, { target, isType }] of this.imports) {
            const key = sourceKey(target);
            const group = bySource.get(key) ?? { target, items: [] };
            group.items.push({ alias, exportName: target.exportName, isType });
            bySource.set(key, group);
        }

        return Array.from(bySource.values())
            .sort((a, b) => compareCodePoints(fromSpecifier(a.target, this.modulePath), fromSpecifier(b.target, this.modulePath)))
            .map(({ target, items }) => {
                const sorted = items.slice().sort((a, b) => compareCodePoints(a.exportName, b.exportName));
                const allTypes = sorted.every(item => item.isType);
                const specifiers = sorted
                    .map(item => {
                        const named = item.alias === item.exportName ? item.exportName : `${item.exportName} as ${item.alias}`;
                        return !allTypes && item.isType ? `type ${named}` : named;
                    })
                    .join(', ');
                const typePrefix = allTypes ? 'type ' : '';
                return `import ${typePrefix}{ ${specifiers} } from '${fromSpecifier(target, this.modulePath)}';`;
            })
            .join('\n');
    }

    render(body: string): string {
        const imports = this.renderImports();

        return [
            ...(imports ? [imports, ''] : []),
            body.trimEnd(),
            '',
        ].join('\n');
    }

}
