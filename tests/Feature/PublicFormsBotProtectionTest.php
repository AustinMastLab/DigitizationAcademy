<?php

use App\Mail\Contact;
use App\Models\User;
use App\Rules\Turnstile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Spatie\Permission\Models\Role;

beforeEach(function () {
    Role::create(['name' => 'Staff']);
});

/**
 * A registration that passes everything but the Turnstile check, with the given token, and the form's honeypot fields.
 *
 * @return array<string, string>
 */
function botRegistration(?string $token): array
{
    $honeypotFields = getHoneypotFields('/register');
    test()->travel(config('honeypot.amount_of_seconds') + 1)->seconds();

    return array_filter([
        'name' => 'lYJWvcNlJaURGMWlJmshon',
        'email' => 'someone.else@example.org',
        'password' => 'Str0ng-Passw0rd!',
        'password_confirmation' => 'Str0ng-Passw0rd!',
        Turnstile::FIELD => $token,
    ]) + $honeypotFields;
}

/**
 * A contact form message with the given Turnstile token, and the form's honeypot fields.
 *
 * @return array<string, string>
 */
function contactMessage(?string $token): array
{
    $honeypotFields = getHoneypotFields('/contact');
    test()->travel(config('honeypot.amount_of_seconds') + 1)->seconds();

    return array_filter([
        'name' => 'Pat',
        'email' => 'pat@example.org',
        'message' => 'Hello',
        Turnstile::FIELD => $token,
    ]) + $honeypotFields;
}

it('shows the Turnstile check on the registration and contact forms', function (string $url) {
    $this->get($url)
        ->assertOk()
        ->assertSee('class="cf-turnstile"', false)
        ->assertSee('data-sitekey="1x00000000000000000000AA"', false)
        ->assertSee('challenges.cloudflare.com/turnstile/v0/api.js', false);
})->with(['/register', '/contact']);

it('does not register, or send a verification email, without a passing Turnstile check', function (?string $token) {
    Notification::fake();

    $this->post('/register', botRegistration($token))
        ->assertSessionHasErrors(Turnstile::FIELD);

    expect(User::where('email', 'someone.else@example.org')->exists())->toBeFalse();
    Notification::assertNothingSent();
    $this->assertGuest();
})->with(['no token' => null, 'rejected token' => 'forged-token']);

it('registers with a passing Turnstile check', function () {
    Notification::fake();

    $this->post('/register', botRegistration(TURNSTILE_PASSING_TOKEN))
        ->assertSessionHasNoErrors();

    expect(User::where('email', 'someone.else@example.org')->exists())->toBeTrue();
});

it('fails closed when no Turnstile secret key is configured', function () {
    config(['services.turnstile.secret_key' => null]);

    $this->post('/register', botRegistration(TURNSTILE_PASSING_TOKEN))
        ->assertSessionHasErrors(Turnstile::FIELD);

    expect(User::where('email', 'someone.else@example.org')->exists())->toBeFalse();
});

it('sends a contact message only with a passing Turnstile check', function () {
    Mail::fake();

    $this->from('/contact')->post('/contact', contactMessage(null))->assertSessionHasErrors(Turnstile::FIELD);
    $this->from('/contact')->post('/contact', contactMessage('forged-token'))->assertSessionHasErrors(Turnstile::FIELD);
    Mail::assertNothingOutgoing();

    $this->from('/contact')->post('/contact', contactMessage(TURNSTILE_PASSING_TOKEN))->assertSessionHasNoErrors();
    Mail::assertQueued(Contact::class);
});

it('limits registration and contact submissions per visitor, behind Cloudflare', function (string $url) {
    Notification::fake();
    Mail::fake();
    $visitor = ['CF-Connecting-IP' => '203.0.113.7'];

    foreach (range(1, 10) as $attempt) {
        expect($this->post($url, [], $visitor)->getStatusCode())->not->toBe(429);
    }

    $this->post($url, [], $visitor)->assertStatus(429);
    expect($this->post($url, [], ['CF-Connecting-IP' => '203.0.113.8'])->getStatusCode())->not->toBe(429);
})->with(['/register', '/contact']);
