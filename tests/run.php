#!/usr/bin/env php
<?php

declare(strict_types=1);

$root = dirname(__DIR__);

function runIn(string $dir, string $command): void
{
    $full = 'cd ' . escapeshellarg($dir) . ' && ' . $command;
    passthru($full, $code);
    if ($code !== 0) {
        exit($code);
    }
}

runIn(
    $root . '/web_dashboard',
    'npm run test:unit -- --run src/agent/helper-client.spec.ts src/components/agent/AgentHelperNav.spec.ts src/agent/helper-broker.spec.ts'
);
runIn($root . '/web_backend', 'npm test -- --testPathPatterns=agent-helper');
exit(0);