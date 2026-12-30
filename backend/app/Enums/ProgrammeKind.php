<?php

namespace App\Enums;

enum ProgrammeKind: string
{
    case Trial = 'trial';
    case Group = 'class';

    public function label(): string
    {
        return $this === self::Trial ? 'Free trial' : 'Class';
    }
}
