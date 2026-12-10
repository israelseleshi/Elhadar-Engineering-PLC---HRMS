<?php

declare(strict_types=1);

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('app:set-temporary-passwords')]
#[Description('Command description')]
class SetTemporaryPasswords extends Command
{
    /**
     * Execute the console command.
     */
    public function handle()
    {
        //
    }
}
