<?php

declare(strict_types=1);
namespace SelfVMHost;

use DateTimeImmutable;
use Psr\Clock\ClockInterface;

final class PSRClock implements ClockInterface
{
    public function now(): DateTimeImmutable
    {
        return new DateTimeImmutable('now');
    }
}

?>