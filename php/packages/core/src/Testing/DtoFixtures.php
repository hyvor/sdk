<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Testing;

use BackedEnum;
use ReflectionClass;
use ReflectionNamedType;
use ReflectionType;

/**
 * Builds a JSON-shaped array for a response DTO. Fields not in $overrides get
 * a default: null if nullable, ''/0/false/[] for scalars, or an enum's first case.
 */
final class DtoFixtures
{
    /**
     * @param class-string $class
     * @param array<string, mixed> $overrides
     * @return array<string, mixed>
     */
    public static function make(string $class, array $overrides = []): array
    {
        $constructor = (new ReflectionClass($class))->getConstructor();

        if ($constructor === null) {
            return $overrides;
        }

        $data = [];

        foreach ($constructor->getParameters() as $parameter) {
            $name = $parameter->getName();

            $data[$name] = array_key_exists($name, $overrides)
                ? $overrides[$name]
                : self::defaultFor($parameter->getType());
        }

        return $data;
    }

    private static function defaultFor(?ReflectionType $type): mixed
    {
        if (!$type instanceof ReflectionNamedType) {
            // a union type is assumed nullable
            return null;
        }

        if ($type->allowsNull()) {
            return null;
        }

        $name = $type->getName();

        if (enum_exists($name)) {
            $first = $name::cases()[0];

            return $first instanceof BackedEnum ? $first->value : $first->name;
        }

        return match ($name) {
            'int' => 0,
            'float' => 0.0,
            'string' => '',
            'bool' => false,
            'array' => [],
            default => class_exists($name) ? self::make($name) : null,
        };
    }
}
