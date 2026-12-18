import path from 'path';
import { Product } from './schema.ts';

export type GenerateMode = 'default' | 'tmp';
export type GeneratorLanguage = 'php' | 'ts' | 'go';

const LANGUAGE_PACKAGE_DIRS: Record<GeneratorLanguage, string> = {
    php: '../php',
    ts: '../js',
    go: '../go',
};

const TMP_DIRS: Record<GeneratorLanguage, string> = {
    php: 'tmp/php',
    ts: 'tmp/js',
    go: 'tmp/go',
};

export function resolveOutDir(language: GeneratorLanguage, product: Product, mode: GenerateMode): string {
    if (mode === 'tmp') {
        return TMP_DIRS[language];
    }

    if (language === 'go') {
        return path.join(LANGUAGE_PACKAGE_DIRS.go, product);
    }

    return path.join(LANGUAGE_PACKAGE_DIRS[language], 'packages', product, 'src');
}

export function resolveTestsDir(language: GeneratorLanguage, product: Product, mode: GenerateMode): string {
    if (mode === 'tmp') {
        return path.join(TMP_DIRS[language], 'tests', product);
    }

    return path.join(LANGUAGE_PACKAGE_DIRS[language], 'packages', product, 'tests');
}
