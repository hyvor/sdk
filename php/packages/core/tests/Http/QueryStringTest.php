<?php

declare(strict_types=1);

namespace Hyvor\Sdk\Tests\Http;

use Hyvor\Sdk\Http\QueryString;
use PHPUnit\Framework\TestCase;

final class QueryStringTest extends TestCase
{
    public function testEmpty(): void
    {
        self::assertSame('', QueryString::build([]));
        self::assertSame('', QueryString::build(['search' => null]));
    }

    public function testScalarsListsAndNulls(): void
    {
        self::assertSame(
            '?limit=10&search=hello%20world&extensions%5B%5D=jpg&extensions%5B%5D=png&archived=false',
            QueryString::build([
                'limit' => 10,
                'search' => 'hello world',
                'status' => null,
                'extensions' => ['jpg', 'png'],
                'archived' => false,
            ]),
        );
    }
}
