<?php

use Laravel\Fortify\Features;
use Spatie\Permission\Models\Role;

it('registration screen can be rendered', function () {
    $response = $this->get('/register');

    $response->assertStatus(200);
})->skip(function () {
    return ! Features::enabled(Features::registration());
}, 'Registration support is not enabled.');

it('cannot rendered registration screen if support is disabled', function () {
    $response = $this->get('/register');

    $response->assertStatus(404);
})->skip(function () {
    return Features::enabled(Features::registration());
}, 'Registration support is enabled.');

it('can register new users', function () {
    Role::create(['name' => 'Staff']);

    $honeypotFields = getHoneypotFields('/register');

    $this->travel(config('honeypot.amount_of_seconds') + 1)->seconds();

    $response = $this->post('/register', array_merge([
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
        'cf-turnstile-response' => TURNSTILE_PASSING_TOKEN,
    ], $honeypotFields));

    $this->assertAuthenticated();
    $response->assertRedirect('/admin');
})->skip(function () {
    return ! Features::enabled(Features::registration());
}, 'Registration support is not enabled.');

it('cannot register users if honeypot is tripped', function () {
    $honeypotFields = getHoneypotFields('/register');
    $randomFieldName = array_key_first($honeypotFields);
    $honeypotFields[$randomFieldName] = 'spam';

    $this->travel(config('honeypot.amount_of_seconds') + 1)->seconds();

    $response = $this->post('/register', array_merge([
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ], $honeypotFields));

    $this->assertGuest();
    $response->assertSessionHasErrors(['contact']);
})->skip(function () {
    return ! Features::enabled(Features::registration());
}, 'Registration support is not enabled.');

it('cannot register users if submitted too fast', function () {
    $honeypotFields = getHoneypotFields('/register');

    $response = $this->post('/register', array_merge([
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ], $honeypotFields));

    $this->assertGuest();
    $response->assertSessionHasErrors(['contact']);
})->skip(function () {
    return ! Features::enabled(Features::registration());
}, 'Registration support is not enabled.');
