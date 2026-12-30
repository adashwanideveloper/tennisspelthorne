<?php

namespace App\Enums;

enum Gender: string
{
    case Girl = 'female';
    case Boy = 'male';
    case Other = 'other';
    case NotSaid = 'not_said';
}
