<?php

namespace Tests;

use Illuminate\Testing\TestResponse;
use Stripe\ApiRequestor;
use Stripe\HttpClient\ClientInterface;

/** Stripe without the internet: answers for each address, and a list of the calls. */
trait FakesStripe
{
    /** Part of the address => the answer */
    private array $stripe = [];

    private array $stripeCalls = [];

    protected function fakeStripe(array $answers = []): void
    {
        $this->stripe = $answers;
        config(['services.stripe' => ['secret' => 'sk_test_1', 'webhook_secret' => 'whsec_test', 'demo' => false]]);

        ApiRequestor::setHttpClient(new class($this->stripe, $this->stripeCalls) implements ClientInterface
        {
            public function __construct(private array &$answers, private array &$calls) {}

            public function request($method, $absUrl, $headers, $params, $hasFile, $apiMode = 'v1', $maxNetworkRetries = null): array
            {
                $path = str_replace('https://api.stripe.com/v1/', '', $absUrl);
                $this->calls[] = [strtoupper($method)." {$path}", $params];
                foreach ($this->answers as $start => $answer) {
                    if (str_starts_with($path, $start)) {
                        return isset($answer['error']) ? [json_encode($answer), 400, []] : [json_encode($answer), 200, []];
                    }
                }

                return ['{"id":"x","object":"thing"}', 200, []];
            }
        });
        $this->beforeApplicationDestroyed(fn () => ApiRequestor::setHttpClient(null));
    }

    protected function webhook(string $type, array $object): TestResponse
    {
        $body = json_encode(['id' => 'evt_1', 'object' => 'event', 'type' => $type, 'data' => ['object' => $object]]);
        $time = time();

        return $this->call('POST', '/stripe/webhook', server: ['HTTP_STRIPE_SIGNATURE' => "t={$time},v1=".hash_hmac('sha256', "{$time}.{$body}", 'whsec_test')], content: $body);
    }
}
