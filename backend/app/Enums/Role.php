<?php

namespace App\Enums;

enum Role: string
{
    case Admin = 'admin';
    case Parent = 'parent';
    case Player = 'player';
    case Coach = 'coach';
}
